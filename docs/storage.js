// The Pages edition stores personal materials only in the visitor's browser.
const pdfUrls=new Map()
function libraryStore(record){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('StudyShare-library',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('materials',{keyPath:'id',autoIncrement:true})
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('materials',record?'readwrite':'readonly')
   const store=tx.objectStore('materials')
   const result=record?store.add(record):store.getAll()
   tx.oncomplete=()=>{db.close();resolve(result.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
async function api(path,data){
 if(path==='library'){
  const rows=await libraryStore().catch(()=>[])
  for(const r of rows)if(r.file&&!pdfUrls.has(r.id))pdfUrls.set(r.id,URL.createObjectURL(r.file))
  return rows.reverse()
 }
 if(path==='submit'){
  const entry=JSON.parse(data.get('payload')),file=data.get('file')
  if(file&&(file.size>10485760||file.type!=='application/pdf'||await file.slice(0,5).text()!=='%PDF-'))throw Error('Choose a PDF up to 10 MB.')
  if(entry.type==='Quiz'&&entry.items.some(x=>new Set(x.choices).size!==4||!x.answer||!x.explanation))throw Error('Provide four distinct choices, an answer and an explanation.')
  return libraryStore({entry,file,bytes:file?.size||0,date:new Date().toISOString().slice(0,10)})
 }
 const response=await fetch(path==='directory'?'directory.json':path)
 if(!response.ok)throw Error('Unable to load the directory. Please refresh.')
 return response.json()
}
