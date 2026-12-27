package app.nindicator;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The home screen widget: the next PATH trains from Harrison, from the timetable packed in the app. It needs no signal. */
public class Next extends AppWidgetProvider {
  static final TimeZone NY = TimeZone.getTimeZone("America/New_York");
  private static final String TICK = "app.nindicator.TICK";
  private static final int SHOWN = 3;

  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { draw(c, System.currentTimeMillis()); }

  @Override public void onReceive(Context c, Intent i) {
    String a = i.getAction();
    if (TICK.equals(a) || Intent.ACTION_TIME_CHANGED.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a) || Intent.ACTION_LOCALE_CHANGED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) draw(c, System.currentTimeMillis());
    else super.onReceive(c, i);
  }

  @Override public void onDisabled(Context c) { c.getSystemService(AlarmManager.class).cancel(tick(c)); }

  private static PendingIntent tick(Context c) {
    return PendingIntent.getBroadcast(c, 0, new Intent(c, Next.class).setAction(TICK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  /** Draws every copy of the widget, and asks to be woken when the first train shown has left. */
  static void draw(Context c, long now) {
    AppWidgetManager m = AppWidgetManager.getInstance(c);
    ComponentName me = new ComponentName(c, Next.class);
    int[] ids = m == null ? null : m.getAppWidgetIds(me);
    if (ids == null || ids.length == 0) return;
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.next);
    long wake = now + 30 * 60000L;
    int[][] rows = { { R.id.to_first, R.id.to_rest }, { R.id.back_first, R.id.back_rest } };
    boolean any = false;
    for (int way = 0; way < 2; way++) {
      List<Long> l;
      try { l = coming(read(c), way, now, SHOWN); } catch (IOException | JSONException e) { l = new ArrayList<>(); }
      any |= !l.isEmpty();
      StringBuilder rest = new StringBuilder();
      for (int i = 1; i < l.size(); i++) rest.append(i > 1 ? ", " : "").append(clock(l.get(i)));
      v.setTextViewText(rows[way][0], l.isEmpty() ? "\u2013" : clock(l.get(0)));
      v.setTextViewText(rows[way][1], rest);
      if (!l.isEmpty()) wake = Math.min(wake, l.get(0) + 60000L);
    }
    v.setViewVisibility(R.id.old, any ? View.GONE : View.VISIBLE);
    v.setOnClickPendingIntent(R.id.next, PendingIntent.getActivity(c, 0, new Intent(c, Main.class), PendingIntent.FLAG_IMMUTABLE));
    m.updateAppWidget(me, v);
    AlarmManager a = c.getSystemService(AlarmManager.class);
    // Not a wake-up: with the screen off nobody is looking, and the phone runs it as soon as it is used again
    try { a.setExact(AlarmManager.RTC, wake, tick(c)); } catch (SecurityException e) { a.set(AlarmManager.RTC, wake, tick(c)); }
  }

  /** The next trains one way. 0: to World Trade Center, 1: to Newark. A train stays until its minute is over. */
  static List<Long> coming(JSONObject d, int way, long now, int most) throws JSONException {
    List<Long> out = new ArrayList<>();
    String[] f = d.getString("from").split("-");
    String days = d.getString("days");
    Calendar first = Calendar.getInstance(NY, Locale.US);
    first.clear();
    first.set(Integer.parseInt(f[0]), Integer.parseInt(f[1]) - 1, Integer.parseInt(f[2]), 12, 0);
    Calendar day = Calendar.getInstance(NY, Locale.US);
    day.setTimeInMillis(now);
    day.set(Calendar.HOUR_OF_DAY, 12); day.set(Calendar.MINUTE, 0); day.set(Calendar.SECOND, 0); day.set(Calendar.MILLISECOND, 0);
    for (int k = 0; k < 2 && out.size() < most; k++, day.add(Calendar.DATE, 1)) {
      int n = (int) Math.round((day.getTimeInMillis() - first.getTimeInMillis()) / 86400000.0);
      if (n < 0 || n >= days.length()) continue;
      JSONArray t = d.getJSONObject("sets").getJSONArray(String.valueOf(days.charAt(n))).getJSONArray(way);
      for (int i = 0; i < t.length() && out.size() < most; i++) {
        Calendar x = (Calendar) day.clone();
        x.set(Calendar.HOUR_OF_DAY, t.getInt(i) / 60);
        x.set(Calendar.MINUTE, t.getInt(i) % 60);
        if (x.get(Calendar.HOUR_OF_DAY) != t.getInt(i) / 60) continue; // the hour that is skipped when summer time starts
        if (x.getTimeInMillis() + 60000L > now) out.add(x.getTimeInMillis());
      }
    }
    return out;
  }

  static String clock(long at) {
    Calendar x = Calendar.getInstance(NY, Locale.US);
    x.setTimeInMillis(at);
    int h = x.get(Calendar.HOUR_OF_DAY);
    return String.format(Locale.US, "%d:%02d %s", h % 12 == 0 ? 12 : h % 12, x.get(Calendar.MINUTE), h < 12 ? "am" : "pm");
  }

  private static JSONObject read(Context c) throws IOException, JSONException {
    try (InputStream in = c.getAssets().open("widget.json")) {
      ByteArrayOutputStream b = new ByteArrayOutputStream();
      byte[] p = new byte[8192];
      for (int n; (n = in.read(p)) > 0; ) b.write(p, 0, n);
      return new JSONObject(b.toString("UTF-8"));
    }
  }
}
