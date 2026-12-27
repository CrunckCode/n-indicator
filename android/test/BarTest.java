package app.nindicator;
import static org.junit.Assert.*; import org.junit.*; import org.junit.runner.*; import org.robolectric.*; import org.robolectric.annotation.*; import org.robolectric.shadows.*; import android.view.View; import android.webkit.*; import java.lang.reflect.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk={24,26}, manifest=Config.NONE)
public class BarTest {
  @Test public void bars() { Main m=Robolectric.buildActivity(Main.class).setup().get(); boolean o=android.os.Build.VERSION.SDK_INT>=26;
    assertEquals(o?0xFFFFFFFF:0xFF0F2C59, m.getWindow().getNavigationBarColor());
    m.new Phone().look("dark"); ShadowLooper.idleMainLooper(); assertEquals(0xFF151F2F, m.getWindow().getNavigationBarColor()); assertEquals(0xFF0D1C36, m.getWindow().getStatusBarColor());
    m.new Phone().look("light"); ShadowLooper.idleMainLooper(); assertEquals(o?0xFFFFFFFF:0xFF0F2C59, m.getWindow().getNavigationBarColor()); }
  @Test public void back() throws Exception { Main m=Robolectric.buildActivity(Main.class).setup().get(); Field f=Main.class.getDeclaredField("web"); f.setAccessible(true); ShadowWebView w=Shadows.shadowOf((WebView)f.get(m));
    m.onBackPressed(); assertTrue(w.getLastEvaluatedJavascript().contains("closePanel")); assertFalse(m.isFinishing());
    Method l=Main.class.getDeclaredMethod("leave"); l.setAccessible(true); l.invoke(m); assertTrue(m.isFinishing()); }
}
