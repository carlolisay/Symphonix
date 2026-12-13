import java.nio.file.*;
import java.util.*;
/** Offline Windows edition. No HTTP listener and no remote web content. */
public final class Studio {
 public static void main(String[] args) throws Exception {
   Path html=Path.of(Studio.class.getProtectionDomain().getCodeSource().getLocation().toURI()).getParent().resolve("Symphonix-Studio.html");
   if(!Files.isRegularFile(html))throw new IllegalStateException("Missing studio HTML");
   if(Arrays.asList(args).contains("--check"))return;
   for(String root:List.of("ProgramFiles(x86)","ProgramFiles","LOCALAPPDATA")){
     String dir=System.getenv(root);
     if(dir==null)continue;
     for(String browser:List.of("Microsoft/Edge/Application/msedge.exe","Google/Chrome/Application/chrome.exe")){
       Path exe=Path.of(dir,browser);
       if(Files.isRegularFile(exe)){
         new ProcessBuilder(exe.toString(),"--app="+html.toUri().toASCIIString()).start();
         return;
       }
     }
   }
   new ProcessBuilder("explorer.exe",html.toString()).start();
 }
}
