package app.nindicator;
import static org.junit.Assert.*; import org.junit.*; import org.junit.runner.*; import org.robolectric.*; import org.robolectric.annotation.*; import android.content.Intent; import android.net.Uri; import android.webkit.*; import java.lang.reflect.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk={24,26}, manifest=Config.NONE)
public class SignInTest {
  static final String C="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNO-_"; // 43 letters, as the server makes them
  static Intent back(String u) { return new Intent(Intent.ACTION_VIEW, Uri.parse(u)); }
  static WebView web(Main m) throws Exception { Field f=Main.class.getDeclaredField("web"); f.setAccessible(true); return (WebView)f.get(m); }
  @Test public void whileOpen() throws Exception { Main m=Robolectric.buildActivity(Main.class).setup().get(); assertEquals("", m.new Phone().signin());
    m.onNewIntent(back("nindicator://signin?code="+C)); assertTrue(Shadows.shadowOf(web(m)).getLastEvaluatedJavascript().contains("fromPhone('signin')")); assertEquals(C, m.new Phone().signin()); assertEquals("given once", "", m.new Phone().signin()); }
  @Test public void afterClosing() { Main m=Robolectric.buildActivity(Main.class, back("nindicator://signin?code=no")).setup().get(); assertEquals("no", m.new Phone().signin()); }
  @Test public void othersAreIgnored() { Main m=Robolectric.buildActivity(Main.class).setup().get();
    for (String u : new String[]{"nindicator://signin?code=x');alert(1)//", "nindicator://signin", "nindicator://other?code="+C, "https://signin?code="+C}) { m.onNewIntent(back(u)); assertEquals(u, "", m.new Phone().signin()); }
    m.onNewIntent(back("nindicator://signin?code="+C).addFlags(Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY)); assertEquals("", m.new Phone().signin()); }
}
