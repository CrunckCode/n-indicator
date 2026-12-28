package app.nindicator;
import static org.junit.Assert.*; import org.junit.*; import org.junit.runner.*; import org.robolectric.*; import org.robolectric.annotation.*; import org.robolectric.shadows.*; import org.robolectric.shadow.api.Shadow; import android.view.View; import android.webkit.*; import java.lang.reflect.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk={24,26}, manifest=Config.NONE)
public class BarTest {
  @Test public void bars() { Main m=Robolectric.buildActivity(Main.class).setup().get(); boolean o=android.os.Build.VERSION.SDK_INT>=26;
    assertEquals(o?0xFFFFFFFF:0xFF0F2C59, m.getWindow().getNavigationBarColor());
    m.new Phone().look("dark"); ShadowLooper.idleMainLooper(); assertEquals(0xFF151F2F, m.getWindow().getNavigationBarColor()); assertEquals(0xFF0D1C36, m.getWindow().getStatusBarColor());
    m.new Phone().look("light"); ShadowLooper.idleMainLooper(); assertEquals(o?0xFFFFFFFF:0xFF0F2C59, m.getWindow().getNavigationBarColor()); }
  @Test public void back() throws Exception { Main m=Robolectric.buildActivity(Main.class).setup().get(); Field f=Main.class.getDeclaredField("web"); f.setAccessible(true); ShadowWebView w=Shadows.shadowOf((WebView)f.get(m));
    m.onBackPressed(); assertTrue(w.getLastEvaluatedJavascript().contains("closePanel")); assertFalse(m.isFinishing());
    Method l=Main.class.getDeclaredMethod("leave"); l.setAccessible(true); l.invoke(m); assertTrue(m.isFinishing()); }
  @Test public void compass() { // flat with the top to the north, flat to the east, held up facing north, held up facing east
    assertEquals(0, Main.facing(new float[]{1,0,0, 0,1,0, 0,0,1})); assertEquals(90, Main.facing(new float[]{0,1,0, -1,0,0, 0,0,1}));
    assertEquals(0, Main.facing(new float[]{1,0,0, 0,0,-1, 0,1,0})); assertEquals(90, Main.facing(new float[]{0,0,-1, -1,0,0, 0,1,0})); }
  @Test public void speaks() throws Exception { Main m=Robolectric.buildActivity(Main.class).setup().get(); Main.Phone p=m.new Phone(); p.say("Go north.","en-US"); ShadowLooper.idleMainLooper();
    Field f=Main.class.getDeclaredField("voice"); f.setAccessible(true); android.speech.tts.TextToSpeech v=(android.speech.tts.TextToSpeech)f.get(m); assertNotNull(v); ShadowTextToSpeech s=(ShadowTextToSpeech)Shadow.extract(v);
    s.getOnInitListener().onInit(android.speech.tts.TextToSpeech.SUCCESS); ShadowLooper.idleMainLooper(); // this test phone has no voices, so the page is told
    Field g=Main.class.getDeclaredField("web"); g.setAccessible(true); assertTrue(Shadows.shadowOf((WebView)g.get(m)).getLastEvaluatedJavascript().contains("fromPhone('voice', false)")); assertNull(s.getLastSpokenText()); p.hush(); ShadowLooper.idleMainLooper(); assertTrue(s.isStopped()); }
  @Test public void awake() { Main m=Robolectric.buildActivity(Main.class).setup().get(); int k=android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON; m.new Phone().awake(true); ShadowLooper.idleMainLooper(); assertTrue((m.getWindow().getAttributes().flags&k)!=0); m.new Phone().awake(false); ShadowLooper.idleMainLooper(); assertEquals(0,m.getWindow().getAttributes().flags&k); m.new Phone().compass(true); ShadowLooper.idleMainLooper(); m.new Phone().compass(false); ShadowLooper.idleMainLooper(); }
}
