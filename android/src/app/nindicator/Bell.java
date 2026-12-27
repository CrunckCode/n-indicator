package app.nindicator;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.util.Map;

/** Trip alerts. The phone's alarm clock wakes this up, so they ring with the app closed and with no signal. */
public class Bell extends BroadcastReceiver {
  private static final String CHANNEL = "trips";
  private static final long LATE = 10 * 60000L;

  private static SharedPreferences store(Context c) { return c.getSharedPreferences("bells", Context.MODE_PRIVATE); }

  private static PendingIntent wake(Context c, int id, String title, String text) {
    Intent i = new Intent(c, Bell.class).setAction("ring." + id).putExtra("id", id).putExtra("title", title).putExtra("text", text);
    return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  /** Sets an alert, or moves the one with the same number. It is written down so that a restart does not lose it. */
  static void set(Context c, int id, long at, String title, String text) {
    store(c).edit().putString(String.valueOf(id), at + "\n" + title + "\n" + text).apply();
    AlarmManager m = c.getSystemService(AlarmManager.class);
    PendingIntent p = wake(c, id, title, text);
    try {
      m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
    } catch (SecurityException e) { // exact alarms switched off by the owner: the phone may ring a little late
      m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
    }
  }

  static void cancel(Context c, int id) {
    store(c).edit().remove(String.valueOf(id)).apply();
    c.getSystemService(AlarmManager.class).cancel(wake(c, id, "", ""));
    c.getSystemService(NotificationManager.class).cancel(id);
  }

  @Override public void onReceive(Context c, Intent i) {
    if (i.hasExtra("title")) {
      int id = i.getIntExtra("id", 0);
      store(c).edit().remove(String.valueOf(id)).apply();
      show(c, id, i.getStringExtra("title"), i.getStringExtra("text"));
      return;
    }
    // The phone was restarted or the app updated: set the alerts that are still ahead again
    long now = System.currentTimeMillis();
    for (Map.Entry<String, ?> e : store(c).getAll().entrySet()) {
      String[] v = String.valueOf(e.getValue()).split("\n", 3);
      int id = Integer.parseInt(e.getKey());
      if (v.length == 3 && Long.parseLong(v[0]) > now - LATE) set(c, id, Long.parseLong(v[0]), v[1], v[2]);
      else store(c).edit().remove(e.getKey()).apply();
    }
  }

  private static void show(Context c, int id, String title, String text) {
    NotificationManager m = c.getSystemService(NotificationManager.class);
    Notification.Builder b;
    if (Build.VERSION.SDK_INT >= 26) {
      NotificationChannel ch = new NotificationChannel(CHANNEL, "Trip alerts", NotificationManager.IMPORTANCE_HIGH);
      ch.setDescription("When to leave, where to get off, and the last good train");
      ch.enableVibration(true);
      ch.setVibrationPattern(new long[] { 0, 500, 250, 500, 250, 500 });
      m.createNotificationChannel(ch);
      b = new Notification.Builder(c, CHANNEL);
    } else {
      b = new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_SOUND).setVibrate(new long[] { 0, 500, 250, 500, 250, 500 });
    }
    PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, Main.class), PendingIntent.FLAG_IMMUTABLE);
    m.notify(id, b.setSmallIcon(R.drawable.icon_bell).setColor(0xFF12407F).setContentTitle(title).setContentText(text)
        .setStyle(new Notification.BigTextStyle().bigText(text)).setCategory(Notification.CATEGORY_ALARM).setAutoCancel(true).setContentIntent(open).build());
  }
}
