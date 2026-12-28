package app.nindicator;
import static org.junit.Assert.*; import android.app.*; import android.content.*; import java.nio.file.*; import java.util.*; import org.json.*; import org.junit.*; import org.junit.runner.RunWith; import org.robolectric.*; import org.robolectric.annotation.Config; import org.robolectric.shadows.*; import static org.robolectric.Shadows.shadowOf;
/** The check of the usual trip while the app is closed. usual.json comes from tools/watchgen.js. */
@RunWith(RobolectricTestRunner.class) @Config(sdk={24,26}, manifest=Config.NONE)
public class UsualTest {
  Context c=RuntimeEnvironment.application; ShadowAlarmManager am(){return shadowOf(c.getSystemService(AlarmManager.class));} Notification note(){return shadowOf(c.getSystemService(NotificationManager.class)).getNotification(Usual.NOTE);} String title(){return note()==null?"":note().extras.getString("android.title");} String text(){return note().extras.getString("android.text");} void clear(){c.getSystemService(NotificationManager.class).cancelAll();}
  static final String SAY="\"say\":{\"bad\":\"BAD\",\"ok\":\"OK\",\"good\":\"GOOD\",\"lost\":\"LOST\",\"why\":\"WHY\",\"late\":\"LATE\"}";
  static JSONObject plan(int lead,boolean each,String r,int... dm) throws Exception { StringBuilder b=new StringBuilder(); for(int i=0;i<dm.length;i+=2) b.append(i>0?",":"").append("{\"d\":"+dm[i]+",\"m\":"+dm[i+1]+",\"n\":\"Home to Work\",\"g\":[{\"r\":\""+r+"\",\"s\":[\"PHAR\",\"PJSQ\"],\"e\":[\"PHAR\",\"PJSQ\"]}]}"); return new JSONObject("{\"lead\":"+lead+",\"each\":"+each+",\"ev\":["+b+"],"+SAY+"}"); }
  static long at(int y,int mo,int d,int h,int m){Calendar k=Calendar.getInstance(TimeZone.getTimeZone("America/New_York"));k.clear();k.set(y,mo-1,d,h,m);return k.getTimeInMillis();}
  static List<String> list(JSONArray a) throws Exception {List<String> l=new ArrayList<>();for(int i=0;i<a.length();i++)l.add(a.getString(i));return l;}
  @Test public void sameAsThePage() throws Exception {
    JSONObject f=new JSONObject(new String(Files.readAllBytes(Paths.get("../../tools/usual.json")),"UTF-8")); JSONArray l=f.getJSONArray("cases"); int hits=0;
    for(int i=0;i<l.length();i++){JSONObject x=l.getJSONObject(i),w=x.getJSONObject("want");for(String n:new String[]{"alerts","lirralerts","mnralerts"}){List<String> want=list(w.getJSONArray(n));hits+=want.size();assertEquals("trip "+i+" "+n,want,Usual.find(f.getJSONObject("feeds").getJSONObject(n),n,x.getJSONArray("g"),x.getLong("t"),x.getLong("span")));}}
    assertTrue(hits>200); l=f.getJSONArray("path"); for(int i=0;i<l.length();i++) if(!l.getJSONObject(i).getString("r").equals("A")) assertEquals(list(l.getJSONObject(i).getJSONArray("want")),Usual.news(f.getJSONObject("news"),new JSONArray("[{\"r\":\""+l.getJSONObject(i).getString("r")+"\"}]")));
  }
  @Test public void when() throws Exception {
    JSONObject p=plan(30,false,"PRED",1,495,1,1065,5,495); // Monday 8:15 and 17:45, Friday 8:15
    long[] n=Usual.next(p,at(2027,1,4,6,0)); assertArrayEquals(new long[]{at(2027,1,4,7,45),0,at(2027,1,4,8,15),0},n); n=Usual.next(p,n[0]); assertArrayEquals(new long[]{at(2027,1,4,8,5),0,at(2027,1,4,8,15),1},n); n=Usual.next(p,n[0]); assertEquals(at(2027,1,4,17,15),n[0]);
    n=Usual.next(p,at(2027,1,4,17,40)); assertEquals(at(2027,1,8,7,45),n[0]); assertEquals(at(2027,1,11,7,45),Usual.next(p,at(2027,1,8,9,0))[0]);
    p=plan(15,false,"PRED",1,495); n=Usual.next(p,at(2027,1,4,8,1)); assertArrayEquals(new long[]{at(2027,1,11,8,0),0,at(2027,1,11,8,15),1},n);
    p=plan(60,false,"PRED",0,10); assertEquals(at(2027,1,9,23,10),Usual.next(p,at(2027,1,9,20,0))[0]); // just after midnight: the look is the evening before
    p=plan(30,false,"PRED",0,480,1,480); assertEquals(at(2027,3,14,7,30),Usual.next(p,at(2027,3,13,22,0))[0]); assertEquals(at(2027,11,7,7,30),Usual.next(p,at(2027,11,6,22,0))[0]); // the clocks change
  }
  @Test public void setRestartOff() throws Exception { Usual.set(c,plan(30,false,"PRED",1,495,3,495).toString()); assertEquals(1,am().getScheduledAlarms().size()); Usual.set(c,plan(45,false,"PRED",2,495).toString()); assertEquals(1,am().getScheduledAlarms().size()); am().getScheduledAlarms().clear(); new Usual().onReceive(c,new Intent(Intent.ACTION_BOOT_COMPLETED)); assertEquals(1,am().getScheduledAlarms().size()); Usual.set(c,""); assertEquals(0,am().getScheduledAlarms().size()); new Usual().onReceive(c,new Intent(Intent.ACTION_BOOT_COMPLETED)); assertEquals(0,am().getScheduledAlarms().size()); }
  static Map<String,String> path(String news,String min){Map<String,String> m=new HashMap<>(); if(news!=null)m.put("news","{\"data\":["+(news.isEmpty()?"":"{\"incidentMessage\":{\"preMessage\":\""+news+"\"}}")+"]}"); if(min!=null)m.put("path","{\"results\":[{\"consideredStation\":\"HAR\",\"destinations\":[{\"messages\":[{\"arrivalTimeMessage\":\""+min+"\"}]}]}]}"); return m;}
  void look(JSONObject p,long leave,boolean last,Map<String,String> f) throws Exception {clear();Usual.tell(c,p,p.getJSONArray("ev").getJSONObject(0),leave,last,leave-1800000,f);}
  @Test public void says() throws Exception {
    JSONObject p=plan(30,false,"PRED",1,495); long t=at(2027,1,4,8,15),d=86400000;
    look(p,t,false,path("","5 min")); assertEquals("",title()); look(p,t,true,path("NWK-WTC delayed","5 min")); assertEquals("BAD",title()); assertEquals("Home to Work\nNWK-WTC delayed",text()); look(p,t,true,path("NWK-WTC delayed","5 min")); assertEquals("told once","",title()); look(p,t,true,path("","5 min")); assertEquals("recovered","OK",title());
    look(p,t+d,false,path("HOB-33 delayed","5 min")); assertEquals("another line","",title()); look(p,t+d,true,path("","Delayed")); assertEquals("BAD",title()); assertEquals("Home to Work\nLATE",text());
    look(p,t+2*d,false,path(null,"5 min")); assertEquals("",title()); look(p,t+2*d,true,path(null,"5 min")); assertEquals("LOST",title()); look(p,t+3*d,true,path("<html>\\n","5 min")); assertEquals("",title()); Map<String,String> junk=path("","5 min"); junk.put("news","<html>"); look(p,t+4*d,true,junk); assertEquals("never says all is well without an answer","LOST",title());
    look(p,t+5*d,true,path("NWK-WTC delayed",null)); assertEquals("half an answer still warns","BAD",title());
    p=plan(30,true,"PRED",1,495); look(p,t+7*d,false,path("","5 min")); assertEquals("OK",title()); look(p,t+7*d,true,path("","5 min")); assertEquals("",title());
    p=plan(30,true,"njR1",1,495); assertTrue(Usual.feeds(p.getJSONArray("ev").getJSONObject(0).getJSONArray("g")).isEmpty());
  }
}
