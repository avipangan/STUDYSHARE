package study;

import java.util.UUID;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller @SpringBootApplication
public class StudyShare {
 public static void main(String[] args){ if("cloud".equals(System.getenv("SPRING_PROFILES_ACTIVE"))) Cloud.configure(); SpringApplication.run(StudyShare.class,args); }
 @GetMapping("/health") @org.springframework.web.bind.annotation.ResponseBody String health(){return "ok";}
 @GetMapping("/") String home(){return "home";}
 @Bean InMemoryUserDetailsManager users(){
  String pass=System.getenv("STUDY_PASSWORD");
  if(pass==null || pass.isBlank()){
   pass=UUID.randomUUID().toString();
   System.out.println("Moderator password for this run: "+pass);
  }
  return new InMemoryUserDetailsManager(User.withUsername("moderator")
   .password("{bcrypt}"+new BCryptPasswordEncoder().encode(pass)).roles("MOD").build());
 }
 @Bean SecurityFilterChain access(HttpSecurity http)throws Exception{
  return http.addFilterBefore(new LoginLimit(),org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class).authorizeHttpRequests(a->a.requestMatchers("/admin/**").hasRole("MOD").anyRequest().permitAll())
   .formLogin(f->f.defaultSuccessUrl("/#moderate",true))
   .logout(l->l.logoutSuccessUrl("/")).build();
 }
}
