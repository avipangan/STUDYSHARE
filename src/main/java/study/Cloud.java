package study;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.List;

final class Cloud {
 private static String decode(String s){
  return URLDecoder.decode(s.replace("+","%2B"),StandardCharsets.UTF_8);
 }
 static void configure(){
  try{
   String password=System.getenv("STUDY_PASSWORD");
   if(password==null||password.length()<16||password.getBytes(StandardCharsets.UTF_8).length>72)
    throw new IllegalArgumentException();
   URI uri=URI.create(System.getenv("DATABASE_URL"));
   if(!List.of("postgres","postgresql").contains(uri.getScheme())||uri.getHost()==null||
      !uri.getPath().matches("/[a-zA-Z0-9_-]+"))throw new IllegalArgumentException();
   String[] login=uri.getRawUserInfo().split(":",2);
   String port=uri.getPort()==-1?"":":"+uri.getPort();
   System.setProperty("STUDY_JDBC","jdbc:postgresql://"+uri.getHost()+port+uri.getPath()+"?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory&connectTimeout=15");
   System.setProperty("STUDY_DB_USER",decode(login[0]));
   System.setProperty("STUDY_DB_PASSWORD",decode(login[1]));
  }catch(RuntimeException ex){
   throw new IllegalStateException("Set a valid PostgreSQL DATABASE_URL and a 16–72 byte STUDY_PASSWORD.");
  }
 }
}
