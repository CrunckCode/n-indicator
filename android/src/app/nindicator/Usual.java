package app.nindicator;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TimeZone;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The usual trip. Before the rider leaves, this reads the MTA's and PATH's notices and warns when one touches the trip.
 * The page writes the plan (docs/app.js, tellUsual). The rules are the ones in docs/watch.js: change both together.
 */
public class Usual extends BroadcastReceiver {
  static final int NOTE = 900001;
  private static final int LAST_LOOK = 10;               // minutes before leaving for the second look
  private static final long MINUTE = 60000L, AFTER = 30; // notices that start up to half an hour after leaving count too
  private static final String CHECK = "usual.check", ALERTS = "alerts", LIRR = "lirralerts", MNR = "mnralerts", NEWS = "news", PATH = "path";
  private static final TimeZone NY = TimeZone.getTimeZone("America/New_York");

  private static SharedPreferences store(Context c) { return c.getSharedPreferences("usual", Context.MODE_PRIVATE); }

  /** Keeps the plan and sets the next look. Empty text turns it off. */
  static void set(Context c, String plan) {
    if (plan == null || plan.isEmpty()) {
      store(c).edit().clear().apply();
      c.getSystemService(AlarmManager.class).cancel(wake(c, 0, 0, false));
      c.getSystemService(android.app.NotificationManager.class).cancel(NOTE);
      return;
    }
    store(c).edit().putString("plan", plan).apply();
    schedule(c, System.currentTimeMillis());
  }

  private static PendingIntent wake(Context c, int which, long leave, boolean last) {
    Intent i = new Intent(c, Usual.class).setAction(CHECK).putExtra("which", which).putExtra("leave", leave).putExtra("last", last);
    return PendingIntent.getBroadcast(c, NOTE, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  /** The soonest look after a moment: { when, which trip, when it leaves, 1 for the last look }, or null. */
  static long[] next(JSONObject plan, long now) throws JSONException {
    JSONArray ev = plan.getJSONArray("ev");
    int lead = plan.getInt("lead");
    long[] best = null;
    for (int i = 0; i < ev.length(); i++) {
      JSONObject e = ev.getJSONObject(i);
      for (int week = 0; week < 2; week++) {
        Calendar k = Calendar.getInstance(NY);
        k.setTimeInMillis(now);
        k.add(Calendar.DATE, (e.getInt("d") - (k.get(Calendar.DAY_OF_WEEK) - 1) + 7) % 7 + 7 * week);
        k.set(Calendar.HOUR_OF_DAY, e.getInt("m") / 60);
        k.set(Calendar.MINUTE, e.getInt("m") % 60);
        k.set(Calendar.SECOND, 0);
        k.set(Calendar.MILLISECOND, 0);
        long leave = k.getTimeInMillis();
        for (int before : lead > LAST_LOOK + 5 ? new int[] { lead, LAST_LOOK } : new int[] { lead }) {
          long at = leave - before * MINUTE;
          if (at > now && (best == null || at < best[0])) best = new long[] { at, i, leave, before == lead && lead > LAST_LOOK + 5 ? 0 : 1 };
        }
      }
    }
    return best;
  }

  private static void schedule(Context c, long now) {
    long[] n;
    try { n = next(new JSONObject(store(c).getString("plan", "")), now); } catch (JSONException e) { return; }
    if (n == null) return;
    AlarmManager m = c.getSystemService(AlarmManager.class);
    PendingIntent p = wake(c, (int) n[1], n[2], n[3] == 1);
    try {
      m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n[0], p);
    } catch (SecurityException e) { // exact alarms switched off by the owner
      m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n[0], p);
    }
  }

  @Override public void onReceive(final Context c, final Intent i) {
    final long now = System.currentTimeMillis();
    schedule(c, now);
    // After a restart, an update or a change of clock only the next look is set again
    if (!CHECK.equals(i.getAction()) || now > i.getLongExtra("leave", 0) + AFTER * MINUTE) return;
    final PendingResult done = goAsync();
    new Thread() {
      @Override public void run() {
        try { check(c, i.getIntExtra("which", 0), i.getLongExtra("leave", 0), i.getBooleanExtra("last", true), now); } finally { if (done != null) done.finish(); }
      }
    }.start();
  }

  private static void check(Context c, int which, long leave, boolean last, long now) {
    try {
      JSONObject plan = new JSONObject(store(c).getString("plan", "")), ev = plan.getJSONArray("ev").getJSONObject(which);
      Set<String> need = feeds(ev.getJSONArray("g"));
      if (need.isEmpty()) return; // only trains without notices that can be read
      tell(c, plan, ev, leave, last, now, fetch(need));
    } catch (JSONException e) { /* the plan was changed or turned off just now */ }
  }

  /** Decides what to say. Without a word from every feed it never says that all is well. */
  static void tell(Context c, JSONObject plan, JSONObject ev, long leave, boolean last, long now, Map<String, String> feeds) throws JSONException {
    JSONArray legs = ev.getJSONArray("g");
    JSONObject say = plan.getJSONObject("say");
    boolean all = true;
    Set<String> found = new LinkedHashSet<>();
    for (String f : feeds(legs)) {
      try {
        String text = feeds.get(f);
        if (text == null) throw new JSONException("no answer");
        if (f.equals(PATH)) { if (late(new JSONObject(text), legs)) found.add(say.getString("late")); }
        else found.addAll(f.equals(NEWS) ? news(new JSONObject(text), legs) : find(new JSONObject(text), f, legs, now / 1000, (leave - now) / 1000 + AFTER * 60));
      } catch (JSONException e) { all = false; }
    }
    // A problem is told once, and again only when it changes. A trip that recovers is told too.
    String run = String.valueOf(leave), was = store(c).getString("run", "").equals(run) ? store(c).getString("said", "") : "", is, title, text;
    if (!found.isEmpty()) { is = "bad " + found; title = say.getString("bad"); text = ev.getString("n") + "\n" + join(found); }
    else if (all) { is = "ok"; title = say.getString("ok"); text = ev.getString("n") + "\n" + say.getString("good"); }
    else { if (!last || !was.isEmpty()) return; is = "lost"; title = say.getString("lost"); text = ev.getString("n") + "\n" + say.getString("why"); }
    if (is.equals(was)) return;
    boolean speak = !is.equals("ok") || plan.optBoolean("each") || was.startsWith("bad");
    if (is.equals("ok") && !speak) return;
    store(c).edit().putString("run", run).putString("said", is).apply();
    Bell.show(c, NOTE, title, text);
  }

  private static String join(Collection<String> l) {
    StringBuilder b = new StringBuilder();
    int n = 0;
    for (String s : l) { if (n++ == 3) break; b.append(b.length() > 0 ? "\n" : "").append(s.replaceAll("\\[([^\\]]{1,12})\\]", "$1").trim()); }
    return b.toString();
  }

  static Set<String> feeds(JSONArray legs) throws JSONException {
    Set<String> s = new HashSet<>();
    for (int i = 0; i < legs.length(); i++) {
      String r = legs.getJSONObject(i).getString("r");
      if (r.startsWith("lrR")) s.add(LIRR);
      else if (r.startsWith("mnR")) s.add(MNR);
      else if (LINES.containsKey(r)) { s.add(NEWS); s.add(PATH); }
      else if (!r.startsWith("njR") && !r.startsWith("fyR")) s.add(ALERTS);
    }
    return s;
  }

  /** All feeds at the same time: a sleeping phone gives an alarm only about ten seconds of internet. */
  private static Map<String, String> fetch(Set<String> need) {
    final Map<String, String> out = new ConcurrentHashMap<>();
    List<Thread> l = new ArrayList<>();
    for (final String f : need) {
      Thread t = new Thread() {
        @Override public void run() {
          try (InputStream in = Main.open(f, 6000)) {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] k = new byte[16384];
            for (int n; (n = in.read(k)) > 0;) b.write(k, 0, n);
            out.put(f, b.toString("UTF-8"));
          } catch (IOException e) { /* no answer: tell() says so */ }
        }
      };
      t.start();
      l.add(t);
    }
    long end = System.currentTimeMillis() + 20000;
    for (Thread t : l) try { t.join(Math.max(1, end - System.currentTimeMillis())); } catch (InterruptedException e) { break; }
    return new HashMap<>(out);
  }

  // From here on: docs/watch.js and the reading part of docs/live.js

  private static final Pattern QUIET = Pattern.compile("^(station notice|boarding change|extra service|special notice|special event|information|service change ended).*", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
  private static final Pattern SUBWAY = Pattern.compile("MTA ?(SBWY|NYCT)");
  private static final Map<String, Pattern> LINES = new HashMap<>();
  static {
    LINES.put("PRED", line("NWK\\W{0,3}WTC"));
    LINES.put("PGRE", line("HOB\\W{0,3}WTC"));
    LINES.put("PBLU", line("HOB\\W{0,3}33"));
    LINES.put("PYEL", line("JSQ\\W{0,3}33"));
    LINES.put("PATW", line("JSQ\\W{0,3}33"));
  }
  private static Pattern line(String s) { return Pattern.compile(s, Pattern.CASE_INSENSITIVE); }

  /** The notices of one MTA feed that touch these rides between t and t + span, problems of today before planned work. */
  static List<String> find(JSONObject feed, String name, JSONArray legs, long t, long span) throws JSONException {
    String pre = name.equals(LIRR) ? "lr" : name.equals(MNR) ? "mn" : "";
    JSONArray l = feed.getJSONArray("entity");
    List<String> today = new ArrayList<>(), planned = new ArrayList<>();
    for (int i = 0; i < l.length(); i++) {
      JSONObject e = l.getJSONObject(i), a = e.optJSONObject("alert");
      if (a == null) continue;
      JSONObject m = a.optJSONObject("transit_realtime.mercury_alert");
      String kind = m == null ? "" : m.optString("alert_type");
      if (QUIET.matcher(kind).matches() || !on(a.optJSONArray("active_period"), t, span)) continue;
      List<String[]> ents = new ArrayList<>();
      JSONArray in = a.optJSONArray("informed_entity");
      for (int k = 0; in != null && k < in.length(); k++) {
        JSONObject x = in.getJSONObject(k), trip = x.optJSONObject("trip");
        String r = x.optString("route_id"), s = x.optString("stop_id"), who = x.optString("agency_id", "MTASBWY");
        if (r.isEmpty() && trip != null) r = trip.optString("route_id");
        if (r.isEmpty() || pre.isEmpty() && !SUBWAY.matcher(who).matches()) continue;
        ents.add(new String[] { pre.isEmpty() ? r : pre + "R" + r, s.isEmpty() ? "" : pre.isEmpty() ? s.replaceAll("[NS]$", "") : pre + s });
      }
      boolean hit = false;
      for (int k = 0; k < legs.length() && !hit; k++) hit = hits(kind, ents, legs.getJSONObject(k));
      if (hit) (e.optString("id").contains("planned_work") || kind.toLowerCase().startsWith("planned") ? planned : today).add(head(a.optJSONObject("header_text")));
    }
    today.addAll(planned);
    return today;
  }

  private static boolean on(JSONArray l, long t, long span) throws JSONException {
    if (l == null || l.length() == 0) return true;
    for (int i = 0; i < l.length(); i++) {
      long end = l.getJSONObject(i).optLong("end");
      if (t + span >= l.getJSONObject(i).optLong("start") && (end == 0 || t < end)) return true;
    }
    return false;
  }

  private static boolean hits(String kind, List<String[]> ents, JSONObject leg) throws JSONException {
    String r = leg.getString("r"), k = kind.toLowerCase();
    Set<String> all = new HashSet<>();
    boolean mine = false;
    for (String[] x : ents) if (x[0].equals(r) || (x[0] + "X").equals(r)) { mine = true; if (x[1].isEmpty()) return true; all.add(x[1]); }
    if (!mine) return false;
    int on = 0;
    for (String s : list(leg.getJSONArray("s"))) if (all.contains(s)) on++;
    boolean end = false;
    for (String s : list(leg.getJSONArray("e"))) if (all.contains(s)) end = true;
    if (k.contains("skipped")) return end;
    if (k.contains("suspended")) return on > 1 || all.size() == 1 && end;
    return on > 0;
  }

  private static List<String> list(JSONArray a) throws JSONException {
    String[] s = new String[a.length()];
    for (int i = 0; i < s.length; i++) s[i] = a.getString(i);
    return Arrays.asList(s);
  }

  private static String head(JSONObject h) throws JSONException {
    JSONArray l = h == null ? null : h.optJSONArray("translation");
    if (l == null || l.length() == 0) return "";
    for (int i = 0; i < l.length(); i++) if ("en".equals(l.getJSONObject(i).optString("language"))) return l.getJSONObject(i).optString("text");
    return l.getJSONObject(0).optString("text");
  }

  /** PATH's notices are plain text. One that names only other lines, or an elevator, is left out. */
  static List<String> news(JSONObject feed, JSONArray legs) throws JSONException {
    List<String> out = new ArrayList<>();
    JSONArray l = feed.getJSONArray("data");
    for (int i = 0; i < l.length(); i++) {
      JSONObject x = l.optJSONObject(i), m = x == null ? null : x.optJSONObject("incidentMessage");
      String t = m == null ? "" : m.optString("preMessage").replaceAll("<[^>]*>", " ").trim();
      if (t.isEmpty() || line("elevator|escalator").matcher(t).find()) continue;
      boolean any = false, mine = false;
      for (Map.Entry<String, Pattern> p : LINES.entrySet()) if (p.getValue().matcher(t).find()) {
        any = true;
        for (int k = 0; k < legs.length(); k++) if (p.getKey().equals(legs.getJSONObject(k).getString("r"))) mine = true;
      }
      if (!any || mine) out.add(t);
    }
    return out;
  }

  /** Does PATH's own board say "delay" at the station where the rider gets on? */
  static boolean late(JSONObject board, JSONArray legs) throws JSONException {
    JSONArray l = board.getJSONArray("results");
    for (int i = 0; i < l.length(); i++) {
      JSONObject r = l.getJSONObject(i);
      boolean mine = false;
      for (int k = 0; k < legs.length(); k++) if (LINES.containsKey(legs.getJSONObject(k).getString("r")) && legs.getJSONObject(k).getJSONArray("e").getString(0).equals("P" + r.optString("consideredStation"))) mine = true;
      JSONArray d = r.optJSONArray("destinations");
      for (int k = 0; mine && d != null && k < d.length(); k++) {
        JSONArray m = d.getJSONObject(k).optJSONArray("messages");
        for (int n = 0; m != null && n < m.length(); n++) if (m.getJSONObject(n).optString("arrivalTimeMessage").toLowerCase().contains("delay")) return true;
      }
    }
    return false;
  }
}
