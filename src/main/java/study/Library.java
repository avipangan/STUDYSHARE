package study;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.*;
import org.springframework.web.server.ResponseStatusException;
import jakarta.servlet.http.HttpServletRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.pdfbox.Loader;
import java.nio.file.*;
import java.util.*;
import java.time.*;
import java.io.*;

@RestController
public class Library {
 record Program(String name,List<String> tracks,List<Integer> years,List<String> terms,boolean archived){}
 record Unit(String name,String code,String color,List<Program> programs){}
 record Place(String program,String track,int year,String term){}
 record Subject(String name,List<Place> places){}
 record Directory(List<Unit> units,List<Subject> subjects){}
 record Item(String question,String answer,List<String> choices,String explanation){}
 record Entry(String type,String period,String title,String description,String author,String subject,Place place,List<Item> items,boolean permission){}
 record Resource(long id, Entry entry,String status,String reason,String date,long bytes,boolean deleted,long revision){
  // Keep study progress across folder moves, but reset answers after content edits.
  @com.fasterxml.jackson.annotation.JsonProperty
  public String studyVersion(){return Integer.toHexString(Objects.hashCode(entry.items));}
 }
 record Decision(String status,String reason,long revision){}
 final JdbcTemplate db;
 final ObjectMapper json;
 final Path files=Path.of("data/uploads");
 final Map<String,Deque<Instant>> limits=new HashMap<>();
 Library(JdbcTemplate db,ObjectMapper json)throws IOException{
  this.db=db; this.json=json;
  
  db.execute("create table if not exists directory(id int primary key,doc text)");
  db.execute("create table if not exists resources(id bigint generated always as identity primary key,doc text,status varchar,reason varchar,created date,storage varchar,original varchar,bytes bigint)");
  db.execute("alter table resources add column if not exists pdf_data bytea");
  db.execute("create table if not exists curriculum_history(revision varchar primary key, previous_doc text)");
  if(db.queryForObject("select count(*) from directory",Integer.class)==0)
   db.update("insert into directory values(1,?)",Files.readString(Path.of("directory.json")));
  else try(var original=getClass().getResourceAsStream("/initial-empty.json")){
   // Upgrade only an untouched first-release directory. Preserve every moderator edit.
   if(db.queryForObject("select count(*) from resources",Integer.class)==0 &&
      directory().equals(json.readValue(original,Directory.class)))
    db.update("update directory set doc=? where id=1",Files.readString(Path.of("directory.json")));
  }
  db.execute("alter table resources add column if not exists deleted boolean not null default false");
  db.execute("alter table resources add column if not exists revision bigint not null default 0");
  updateCurriculum();
 }
 // Keep a recoverable snapshot and migrate only once. Never rewrite submitted resources.
 private void updateCurriculum()throws IOException{
  String revision="hau-2026-12";
  if(db.queryForObject("select count(*) from curriculum_history where revision=?",Integer.class,revision)>0)return;
  String before=db.queryForObject("select doc from directory where id=1",String.class);
  var current=json.readValue(before,Directory.class);
  var next=json.readValue(Files.readString(Path.of("directory.json")),Directory.class);
  if(current.equals(next)){
   db.update("insert into curriculum_history values(?,?)",revision,before);
   return;
  }
  try(var input=getClass().getResourceAsStream("/migrations/pre-periods.json")){
   var prior=json.readValue(input,Directory.class);
   if(!current.units.equals(prior.units))return; // do not overwrite a custom program structure
   for(Subject s:current.subjects){
    for(Place p:s.places){
     if(prior.subjects.stream().anyMatch(x->x.name.equals(s.name)&&x.places.contains(p)))continue;
     if(!fits(next,p,true))return;
     Subject target=next.subjects.stream().filter(x->x.name.equals(s.name)).findFirst().orElse(null);
     if(target==null){target=new Subject(s.name,new ArrayList<>());next.subjects.add(target);}
     if(!target.places.contains(p))target.places.add(p);
    }
   }
   String after=json.writeValueAsString(next);
   new org.springframework.transaction.support.TransactionTemplate(
    new org.springframework.jdbc.datasource.DataSourceTransactionManager(db.getDataSource())).executeWithoutResult(tx->{
     db.update("insert into curriculum_history values(?,?)",revision,before);
     db.update("update directory set doc=? where id=1",after);
   });
  }
 }
 @GetMapping("/directory") Directory directory()throws IOException{
  return json.readValue(db.queryForObject("select doc from directory where id=1",String.class),Directory.class);
 }
 void check(boolean valid,String message){
  if(!valid)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,message);
 }
 boolean valid(String s,int max){return s!=null&&!s.isBlank()&&s.length()<=max;}
 boolean fits(Directory d,Place p,boolean archived){
  return p!=null&&d.units.stream().flatMap(u->u.programs.stream()).anyMatch(a->
   a.name.equals(p.program)&&(archived||!a.archived)&&a.years.contains(p.year)&&a.terms.contains(p.term)
    &&(a.tracks.isEmpty()?"".equals(p.track):a.tracks.contains(p.track)));
 }
 @PostMapping("/admin/directory") synchronized void edit(@RequestBody Directory d)throws IOException{
  var names=new HashSet<String>();
  for(var u:d.units){
   check(u.color.matches("#[0-9A-Fa-f]{6}")&&valid(u.name,150)&&valid(u.code,15),"Invalid school");
   for(var p:u.programs)check(valid(p.name,120)&&names.add(p.name)&&!p.years.isEmpty()&&!p.terms.isEmpty()
    &&p.tracks.stream().allMatch(t->valid(t,120))&&p.terms.stream().allMatch(t->valid(t,50)),"Check program names and terms");
  }
  for(var u:directory().units)for(var p:u.programs)check(names.contains(p.name),"Archive existing programs instead of removing them");
  var subjects=new HashSet<String>();
  for(var s:d.subjects)check(valid(s.name,300)&&subjects.add(s.name)&&!s.places.isEmpty()&&s.places.stream().allMatch(p->fits(d,p,true)),"Check subjects and placements");
  var old=directory();
  for(var r:list(true,"")) if(old.subjects.stream().anyMatch(s->s.name.equals(r.entry.subject)&&s.places.contains(r.entry.place))) check(d.subjects.stream().anyMatch(s->s.name.equals(r.entry.subject)&&s.places.contains(r.entry.place)),"Keep all placements with submissions");
  db.update("update directory set doc=? where id=1",json.writeValueAsString(d));
 }
 List<Resource> list(boolean all,String q){
  return db.query("select id,doc,status,reason,created,bytes,deleted,revision from resources where (? or (status='Approved' and not deleted)) and lower(doc) like ? order by id desc",(rs,i)->{
   try{return new Resource(rs.getLong("id"),json.readValue(rs.getString("doc"),Entry.class),rs.getString("status"),all?rs.getString("reason"):null,rs.getString("created"),rs.getLong("bytes"),rs.getBoolean("deleted"),rs.getLong("revision"));}
   catch(IOException e){throw new UncheckedIOException(e);}
  },all,"%"+q.toLowerCase(Locale.ROOT)+"%");
 }
 @GetMapping("/library") List<Resource> library(@RequestParam(defaultValue="") String q){return list(false,q);}
 @GetMapping("/admin/list") List<Resource> queue(){return list(true,"");}
 @PostMapping("/admin/{id}/decision") synchronized void decide(@PathVariable long id,@RequestBody Decision d){
  check(List.of("Approved","Rejected","Changes requested").contains(d.status)&&("Approved".equals(d.status)||valid(d.reason,1000)),"Give a reason for this decision");
  check(db.update("update resources set revision=revision+1,status=?,reason=?,pdf_data=case when ?='Approved' then pdf_data else null end where id=? and not deleted and status='Pending' and revision=?",d.status,d.reason,d.status,id,d.revision)==1,"Already reviewed or edited. Refresh and retry.");
 }
 void validatePdf(MultipartFile f)throws IOException{
  check(f!=null&&f.getSize()<=10485760&&f.getSize()>5&&f.getOriginalFilename().toLowerCase(Locale.ROOT).endsWith(".pdf")
   &&"application/pdf".equals(f.getContentType()),"Choose one PDF up to 10 MB");
  byte[] data=f.getBytes();
  check(Arrays.equals(Arrays.copyOf(data,5),"%PDF-".getBytes()),"Invalid PDF signature");
  try(var pdf=Loader.loadPDF(data)){
   check(!pdf.isEncrypted()&&pdf.getNumberOfPages()>0,"Use an unlocked PDF with pages");
  }catch(IOException ex){check(false,"Cannot read this PDF");}
 }
 @PostMapping("/submit") synchronized void submit(@RequestParam String payload,MultipartHttpServletRequest request)throws IOException{
  Instant start=Instant.now().minusSeconds(600);
  limits.values().removeIf(q->q.isEmpty()||q.peekLast().isBefore(start));
  var times=limits.computeIfAbsent(request.getRemoteAddr(),k->new ArrayDeque<>());
  times.removeIf(t->t.isBefore(start));
  if(times.size()>=15)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Please wait ten minutes");
  times.add(Instant.now());
  writeEntry(payload,request,null);
 }
 @PostMapping("/admin/{id}/edit") synchronized void change(@PathVariable long id,@RequestParam long revision,
    @RequestParam String payload,MultipartHttpServletRequest request)throws IOException{
  var old=existing(id,revision);
  check(!old.deleted,"Restore the resource before editing it");
  writeEntry(payload,request,old);
 }
 private void writeEntry(String payload,MultipartHttpServletRequest request,Resource old)throws IOException{
  check(payload.length()<500000,"Submission too long");
  Entry e=json.readValue(payload,Entry.class);
  Directory d=directory();
  check(e.period==null||List.of("Prelims","Midterms","Finals","Whole semester").contains(e.period),"Choose a valid exam period");
  check(e.permission&&valid(e.author,80)&&valid(e.title,140)&&valid(e.description,1500),"Complete all fields and confirm permission");
  check(fits(d,e.place,false)&&d.subjects.stream().anyMatch(s->s.name.equals(e.subject)&&s.places.contains(e.place)),"Select a listed subject");
  var f=request.getFile("file");
  int count=request.getMultiFileMap().values().stream().mapToInt(List::size).sum();
  String key=null;
  if(List.of("Reviewer","Notes","Study guide").contains(e.type)){
   check(e.items.isEmpty()&&(old==null||old.bytes>0),"Only PDF resources can use this type");
   if(old!=null){
    if(count==0){updateEntry(old,e);return;}
    check(List.of("Approved","Pending").contains(old.status),"This review is closed.");
   }
   check(count==1,"Attach one PDF");
   validatePdf(f);
   key=UUID.randomUUID()+".pdf";
   long used=db.queryForObject("select coalesce(sum(bytes),0) from resources where pdf_data is not null",Long.class);
   if(used-(old==null?0:db.queryForObject("select case when pdf_data is null then 0 else bytes end from resources where id=?",Long.class,old.id))+f.getSize()>400L*1024*1024)throw new ResponseStatusException(HttpStatus.INSUFFICIENT_STORAGE,"PDF space is full. Please contact the moderator.");
  }else{
   check(old==null||old.entry.type.equals(e.type),"Keep the original study format");
   check(count==0&&List.of("Flashcards","Quiz").contains(e.type)&&!e.items.isEmpty()&&e.items.size()<=200,"Add 1–200 items");
   for(var item:e.items){
    check(valid(item.question,1500)&&valid(item.answer,1500),"Complete each item");
    if(e.type.equals("Quiz"))check(item.choices.size()==4&&item.choices.stream().allMatch(c->valid(c,500))
     &&new HashSet<>(item.choices).size()==4&&item.choices.contains(item.answer)&&valid(item.explanation,1500),"Provide four different choices, a correct answer and explanation");
   }
  }
  if(old!=null){
   if(f==null)updateEntry(old,e);
   else check(db.update("update resources set doc=?,storage=?,original=?,bytes=?,pdf_data=?,revision=revision+1 where id=? and revision=? and not deleted",
    json.writeValueAsString(e),key,f.getOriginalFilename(),f.getSize(),f.getBytes(),old.id,old.revision)==1,"Refresh and retry");
   return;
  }
  db.update("insert into resources(doc,status,created,storage,original,bytes,pdf_data) values(?,'Pending',current_date,?,?,?,?)",
   json.writeValueAsString(e),key,f==null?null:f.getOriginalFilename(),f==null?0:f.getSize(),f==null?null:f.getBytes());
 }
 private Resource existing(long id,long revision){
  return list(true,"").stream().filter(r->r.id==id&&r.revision==revision).findFirst()
   .orElseThrow(()->new ResponseStatusException(HttpStatus.CONFLICT,"Resource changed. Refresh and try again."));
 }
 private void updateEntry(Resource old,Entry e)throws IOException{
  check(db.update("update resources set doc=?,revision=revision+1 where id=? and revision=?",
   json.writeValueAsString(e),old.id,old.revision)==1,"Resource changed. Refresh and retry.");
 }
 record Action(String action,long revision){}
 @PostMapping("/admin/{id}/trash") synchronized void trash(@PathVariable long id,@RequestBody Action action)throws IOException{
  var old=existing(id,action.revision);
  switch(action.action){
   case "delete" -> check(!old.deleted&&db.update("update resources set deleted=true,revision=revision+1 where id=? and not deleted",id)==1,"Already deleted");
   case "restore" -> {
    check(directory().subjects.stream().anyMatch(s->s.name.equals(old.entry.subject)&&s.places.contains(old.entry.place)),
     "Recreate the original subject placement before restoring this resource.");
    check(old.deleted&&db.update("update resources set deleted=false,revision=revision+1 where id=? and deleted",id)==1,"Already restored");
   }
   case "purge" -> {
    check(old.deleted,"Move this resource to Trash first");
    String key=db.queryForObject("select storage from resources where id=?",String.class,id);
    check(db.update("delete from resources where id=? and deleted",id)==1,"Resource changed");
    if(key!=null&&key.matches("[a-f0-9-]{36}[.]pdf"))Files.deleteIfExists(files.resolve(key));
   }
   default -> check(false,"Unknown action");
  }
 }
 record SubjectEdit(String name, Place from,String newName,Place destination,boolean remove,int expected){}
 @PostMapping("/admin/subject") synchronized void changeSubject(@RequestBody SubjectEdit edit)throws IOException{
  var d=directory();
  var source=d.subjects.stream().filter(s->s.name.equals(edit.name)&&s.places.contains(edit.from)).findFirst()
    .orElseThrow(()->new ResponseStatusException(HttpStatus.CONFLICT,"Subject changed. Refresh and retry."));
  var affected=list(true,"").stream().filter(r->r.entry.subject.equals(edit.name)&&r.entry.place.equals(edit.from)).toList();
  check(affected.size()==edit.expected,"The resource count changed. Refresh and review the new count.");
  source.places.remove(edit.from);
  if(source.places.isEmpty())d.subjects.remove(source);
  if(edit.remove){
   check(affected.isEmpty(),"Move linked resources first, including items in Trash.");
  }else{
   check(valid(edit.newName,300)&&fits(d,edit.destination,false),"Enter a valid subject and destination.");
   Subject target=d.subjects.stream().filter(s->s.name.equals(edit.newName)).findFirst().orElse(null);
   if(target==null){target=new Subject(edit.newName,new ArrayList<>());d.subjects.add(target);}
   check(!target.places.contains(edit.destination),"This subject is already listed there.");
   target.places.add(edit.destination);
  }
  String doc=json.writeValueAsString(d);
  new org.springframework.transaction.support.TransactionTemplate(
   new org.springframework.jdbc.datasource.DataSourceTransactionManager(db.getDataSource())).executeWithoutResult(tx->{
    db.update("update directory set doc=? where id=1",doc);
    for(Resource r:affected){
     var e=r.entry;
     try{updateEntry(r,new Entry(e.type,e.period,e.title,e.description,e.author,edit.newName,edit.destination,e.items,e.permission));}
     catch(IOException ex){throw new UncheckedIOException(ex);}
    }
  });
 }

 @GetMapping("/pdf/{id}") ResponseEntity<byte[]> pdf(@PathVariable long id,@RequestParam(defaultValue="false") boolean download)throws IOException{return file(id,false,download);}
 @GetMapping("/admin/pdf/{id}") ResponseEntity<byte[]> review(@PathVariable long id)throws IOException{return file(id,true,false);}
 ResponseEntity<byte[]> file(long id,boolean admin,boolean download)throws IOException{
  var keys=db.query("select storage,pdf_data from resources where id=? and storage is not null and not deleted and (? or status='Approved')",(rs,i)->{
   byte[] content=rs.getBytes("pdf_data");
   if(content!=null)return content;
   String key=rs.getString("storage");
   if(!key.matches("[a-f0-9-]{36}[.]pdf"))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
   try{return Files.readAllBytes(files.resolve(key));}
   catch(IOException ex){throw new ResponseStatusException(HttpStatus.NOT_FOUND);}
  },id,admin);
  if(keys.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).header("Content-Disposition",(download?"attachment":"inline")+"; filename=study-"+id+".pdf").body(keys.getFirst());
 }
 @ExceptionHandler({ResponseStatusException.class,MaxUploadSizeExceededException.class,NullPointerException.class,com.fasterxml.jackson.core.JsonProcessingException.class})
 ResponseEntity<String> error(Exception ex){
  if(ex instanceof ResponseStatusException r)return ResponseEntity.status(r.getStatusCode()).body(r.getReason());
  return ResponseEntity.badRequest().body(ex instanceof MaxUploadSizeExceededException?"PDF exceeds 10 MB":"Check your submission fields");
 }
}
