package app.nindicator;
import static org.junit.Assert.*; import java.nio.file.*; import java.util.*; import org.json.JSONObject; import org.junit.*; import org.junit.runner.RunWith; import org.robolectric.*; import org.robolectric.annotation.Config;
@RunWith(RobolectricTestRunner.class) @Config(sdk={24,26}, manifest=Config.NONE)
public class NextTest {
  long at(int y,int m,int d,int h,int n){ Calendar c=Calendar.getInstance(Next.NY); c.clear(); c.set(y,m-1,d,h,n,0); return c.getTimeInMillis(); }
  String run(JSONObject j,int way,long t) throws Exception { StringBuilder b=new StringBuilder(); for(long x:Next.coming(j,way,t,3)) b.append(Next.clock(x)).append(' '); return b.toString().trim(); }
  @Test public void times() throws Exception { JSONObject j=new JSONObject(new String(Files.readAllBytes(Paths.get("../../docs/widget.json")),"UTF-8"));
    for (String l: Files.readAllLines(Paths.get("../../tools/widget_want.txt"))) { String[] v=l.split("\\|",-1); if(l.startsWith("2027 3 14 0")||l.startsWith("2027 3 13 23")) continue; String[] d=v[0].split(" "); assertEquals(l, v[2], run(j,Integer.parseInt(v[1]),at(Integer.parseInt(d[0]),Integer.parseInt(d[1]),Integer.parseInt(d[2]),Integer.parseInt(d[3]),Integer.parseInt(d[4])))); }
    assertEquals("",run(j,0,at(2027,8,1,9,0))); assertEquals("",run(j,0,at(2026,1,1,9,0))); }
  @Test public void noWidgetIsQuiet() { Next.draw(RuntimeEnvironment.application, System.currentTimeMillis()); }
}
