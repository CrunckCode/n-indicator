package app.nindicator;
import static org.junit.Assert.*; import android.app.*; import android.content.*; import android.os.*; import org.junit.*; import org.junit.runner.RunWith; import org.robolectric.*; import org.robolectric.annotation.Config; import org.robolectric.shadows.*; import static org.robolectric.Shadows.shadowOf;
@RunWith(RobolectricTestRunner.class) @Config(sdk={24,26}, manifest=Config.NONE)
public class BellTest {
  Context c=RuntimeEnvironment.application; ShadowAlarmManager am(){return shadowOf(c.getSystemService(AlarmManager.class));} ShadowNotificationManager nm(){return shadowOf(c.getSystemService(NotificationManager.class));}
  @Test public void setMoveRingCancel() throws Exception {
    long t=System.currentTimeMillis()+600000; Bell.set(c,7,t,"Get off soon: World Trade Center","Due at 5:46 pm."); assertEquals(1,am().getScheduledAlarms().size()); assertEquals(t,am().getScheduledAlarms().get(0).triggerAtTime);
    Bell.set(c,7,t+60000,"A","B"); assertEquals(1,am().getScheduledAlarms().size()); assertEquals(t+60000,am().getScheduledAlarms().get(0).triggerAtTime);
    Bell.set(c,8,t,"C","D"); assertEquals(2,am().getScheduledAlarms().size()); Bell.cancel(c,8); assertEquals(1,am().getScheduledAlarms().size());
    Intent i=shadowOf(am().getScheduledAlarms().get(0).operation).getSavedIntent(); new Bell().onReceive(c,i); Notification n=nm().getNotification(7); assertNotNull(n); assertEquals("A",n.extras.getString("android.title")); assertEquals("B",n.extras.getString("android.text"));
    if(Build.VERSION.SDK_INT>=26) assertEquals(4,c.getSystemService(NotificationManager.class).getNotificationChannel("trips").getImportance());
    assertTrue(c.getSharedPreferences("bells",0).getAll().isEmpty());
  }
  @Test public void restart() { long t=System.currentTimeMillis(); c.getSharedPreferences("bells",0).edit().putString("3",(t+500000)+"\nT\nX").putString("4",(t-3600000)+"\nold\nX").commit(); new Bell().onReceive(c,new Intent(Intent.ACTION_BOOT_COMPLETED)); assertEquals(1,am().getScheduledAlarms().size()); assertEquals(1,c.getSharedPreferences("bells",0).getAll().size()); }
  @Test public void opens() { Main m=Robolectric.buildActivity(Main.class).setup().get(); assertFalse(m.isFinishing()); Main.Phone p=m.new Phone(); p.share("hello"); assertEquals(Intent.ACTION_CHOOSER,shadowOf(m).getNextStartedActivity().getAction()); p.settings(); assertNotNull(shadowOf(m).getNextStartedActivity()); p.alarm(1,String.valueOf(System.currentTimeMillis()+9000),"a","b"); assertEquals(1,am().getScheduledAlarms().size()); p.askNotify(); ShadowLooper.idleMainLooper(); }
}
