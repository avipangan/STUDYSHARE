package study;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

final class LoginLimit extends OncePerRequestFilter {
 private final Map<String,Deque<Instant>> attempts=new HashMap<>();
 private synchronized boolean allowed(String address){
  Instant now=Instant.now(),cutoff=now.minusSeconds(300);
  attempts.values().removeIf(q->q.isEmpty()||q.peekLast().isBefore(cutoff));
  var q=attempts.computeIfAbsent(address,k->new ArrayDeque<>());
  q.removeIf(t->t.isBefore(cutoff));
  if(q.size()>=10)return false;
  q.add(now);
  return true;
 }
 @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)throws IOException,ServletException{
  if("POST".equals(req.getMethod())&&"/login".equals(req.getServletPath())&&!allowed(req.getRemoteAddr())){
   res.sendError(429,"Try again in five minutes");
   return;
  }
  chain.doFilter(req,res);
 }
}
