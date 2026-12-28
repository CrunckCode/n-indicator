package app.nindicator;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;

/** Shows the N-Indicator pages packed inside the app, so it works with no signal. */
public class Main extends Activity {
  private static final String HOST = "appassets.androidplatform.net";
  private static final String MTA = "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/";
  private static final int PLACE = 1, BELLS = 2;
  private WebView web;
  private GeolocationPermissions.Callback asked;
  private String askedBy;
  private TextToSpeech voice;
  private boolean ready, wanted;
  private String[] waiting;
  private String code = "";

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    web = new WebView(this);
    web.setBackgroundColor(getColor(R.color.page));
    look("");
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    s.setUserAgentString(s.getUserAgentString() + " NIndicatorApp/1.0");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!HOST.equals(u.getHost())) return null;
        String name = u.getLastPathSegment();
        if (u.getPath() != null && u.getPath().startsWith("/live/")) return live(name);
        try {
          return new WebResourceResponse(type(name), "utf-8", getAssets().open(name == null ? "index.html" : name));
        } catch (IOException e) {
          return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, null);
        }
      }
      public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (HOST.equals(r.getUrl().getHost())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (RuntimeException e) { /* no browser on this phone */ }
        return true;
      }
    });
    // The page asks for a position; this passes the question on to the phone's own permission box
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback answer) {
        if (!HOST.equals(Uri.parse(origin).getHost())) { answer.invoke(origin, false, false); return; }
        if (mayLocate()) { answer.invoke(origin, true, false); return; }
        asked = answer; askedBy = origin;
        requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, PLACE);
      }
    });
    web.addJavascriptInterface(new Phone(), "Phone");
    setContentView(web);
    if (state == null) signin(getIntent());
    if (state == null || web.restoreState(state) == null) web.loadUrl("https://" + HOST + "/index.html");
  }

  /** The browser comes back here after "Continue with Google", with a code that is of use only to this phone. */
  private void signin(Intent i) {
    Uri u = i == null ? null : i.getData();
    if (u == null || !"nindicator".equals(u.getScheme()) || !"signin".equals(u.getHost()) || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
    String c = u.getQueryParameter("code");
    synchronized (this) { code = c != null && c.matches("no|[A-Za-z0-9_-]{43}") ? c : ""; }
  }

  @Override protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    signin(i);
    web.evaluateJavascript("window.fromPhone && fromPhone('signin')", null);
  }

  /** Colors the phone's own bars to match the page: "light", "dark", or "" for the same as the phone. */
  private void look(String want) {
    boolean night = want.isEmpty() ? (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES : want.equals("dark");
    getWindow().setStatusBarColor(night ? 0xFF0D1C36 : 0xFF0F2C59);
    // Before Android 8 the buttons cannot be dark, so the bar stays navy there
    getWindow().setNavigationBarColor(night ? 0xFF151F2F : Build.VERSION.SDK_INT < 26 ? 0xFF0F2C59 : 0xFFFFFFFF);
    if (Build.VERSION.SDK_INT >= 26) web.setSystemUiVisibility(night ? 0 : View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
  }

  private boolean mayLocate() {
    return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
  }

  private boolean mayRing() {
    return (Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
        && getSystemService(NotificationManager.class).areNotificationsEnabled();
  }

  @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
    super.onRequestPermissionsResult(code, names, results);
    if (code == PLACE && asked != null) { asked.invoke(askedBy, mayLocate(), false); asked = null; }
    if (code == BELLS) tell(mayRing());
  }

  private void tell(boolean ok) { web.evaluateJavascript("window.fromPhone && fromPhone('notify', " + ok + ")", null); }

  /** Listens to the phone's compass while the arrow is on the screen, and stops when it is not, to save the battery. */
  private void sense(boolean on) {
    SensorManager m = (SensorManager) getSystemService(SENSOR_SERVICE);
    m.unregisterListener(turned);
    if (!on) return;
    Sensor s = m.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
    if (s == null) s = m.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
    if (s != null) m.registerListener(turned, s, SensorManager.SENSOR_DELAY_UI);
  }

  private final SensorEventListener turned = new SensorEventListener() {
    private long last;
    @Override public void onSensorChanged(SensorEvent e) {
      long now = SystemClock.elapsedRealtime();
      if (now - last < 100) return;
      last = now;
      float[] r = new float[9];
      SensorManager.getRotationMatrixFromVector(r, e.values);
      web.evaluateJavascript("window.phoneFaces && phoneFaces(" + facing(r) + ")", null);
    }
    @Override public void onAccuracyChanged(Sensor s, int a) { }
  };

  /** Degrees from magnetic north: where the top edge points when the phone lies flat, or where its back faces when it is held up. */
  static long facing(float[] r) {
    boolean up = Math.abs(r[8]) < .5f;
    double east = up ? -r[2] : r[1], north = up ? -r[5] : r[4];
    return (Math.round(Math.toDegrees(Math.atan2(east, north))) + 360) % 360;
  }

  @Override protected void onPause() { super.onPause(); if (wanted) sense(false); }

  @Override protected void onResume() { super.onResume(); if (wanted) sense(true); }

  /** Says one line in the phone's own voice. The voice takes a moment to start, so the first line waits for it. */
  private void speak(String text, String lang) {
    waiting = new String[] { text, lang };
    if (voice == null) {
      voice = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() {
        @Override public void onInit(final int status) {
          runOnUiThread(new Runnable() { @Override public void run() { ready = status == TextToSpeech.SUCCESS; if (ready) sayNow(); else noVoice(); } });
        }
      });
    } else if (ready) sayNow();
  }

  private void sayNow() {
    if (waiting == null || voice == null) return;
    String[] w = waiting;
    waiting = null;
    int known = voice.setLanguage(Locale.forLanguageTag(w[1]));
    if (known == TextToSpeech.LANG_MISSING_DATA || known == TextToSpeech.LANG_NOT_SUPPORTED) { noVoice(); return; }
    voice.speak(w[0], TextToSpeech.QUEUE_FLUSH, null, "guide");
  }

  private void noVoice() { web.evaluateJavascript("window.fromPhone && fromPhone('voice', false)", null); }

  @Override protected void onDestroy() { if (voice != null) { voice.shutdown(); voice = null; } super.onDestroy(); }

  /** What the app's own pages may ask of the phone. Other sites open in the browser, so they never reach this. */
  final class Phone {
    @JavascriptInterface public void alarm(int id, String at, String title, String text) { Bell.set(Main.this, id, Long.parseLong(at), title, text); }
    @JavascriptInterface public void cancel(int id) { Bell.cancel(Main.this, id); }
    /** The usual trip to look after with the app closed. Empty text turns it off. */
    @JavascriptInterface public void usual(String plan) { Usual.set(Main.this, plan); }
    /** Gives the sign in code once, then forgets it. */
    @JavascriptInterface public String signin() { synchronized (Main.this) { String c = code; code = ""; return c; } }
    @JavascriptInterface public void look(final String want) {
      runOnUiThread(new Runnable() { @Override public void run() { Main.this.look(want == null ? "" : want); } });
    }
    @JavascriptInterface public boolean samsung() { return "samsung".equalsIgnoreCase(Build.MANUFACTURER); }
    @JavascriptInterface public boolean canNotify() { return mayRing(); }
    @JavascriptInterface public void askNotify() {
      runOnUiThread(new Runnable() { @Override public void run() {
        if (Build.VERSION.SDK_INT >= 33 && !mayRing()) requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, BELLS); else tell(mayRing());
      } });
    }
    @JavascriptInterface public void settings() {
      startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)));
    }
    @JavascriptInterface public void compass(final boolean on) {
      runOnUiThread(new Runnable() { @Override public void run() { wanted = on; sense(on); } });
    }
    @JavascriptInterface public void say(final String text, final String lang) {
      runOnUiThread(new Runnable() { @Override public void run() { speak(text, lang); } });
    }
    @JavascriptInterface public void hush() {
      runOnUiThread(new Runnable() { @Override public void run() { waiting = null; if (voice != null) voice.stop(); } });
    }
    /** Keeps the screen on while the rider follows the arrow. */
    @JavascriptInterface public void awake(final boolean on) {
      runOnUiThread(new Runnable() { @Override public void run() {
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
      } });
    }
    @JavascriptInterface public void share(String text) {
      startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Share this trip"));
    }
  }

  /** Opens one of the official live feeds. */
  static InputStream open(String name, int wait) throws IOException {
    String at = null;
    if ("path".equals(name)) at = "https://www.panynj.gov/bin/portauthority/ridepath.json";
    else if ("news".equals(name)) at = "https://www.panynj.gov/bin/portauthority/everbridge/incidents?status=All&department=Path";
    else if ("ferry".equals(name)) at = "https://nycferry.connexionz.net/rtt/public/utility/gtfsrealtime.aspx/tripupdate";
    else if ("bikes".equals(name)) at = "https://gbfs.lyft.com/gbfs/2.3/bkn/en/station_status.json";
    else if ("alerts".equals(name)) at = MTA + "camsys%2Fsubway-alerts.json";
    else if ("lirr".equals(name) || "mnr".equals(name)) at = MTA + name + "%2Fgtfs-" + name;
    else if ("lifts".equals(name)) at = MTA + "nyct%2Fnyct_ene.json";
    else if ("lirralerts".equals(name) || "mnralerts".equals(name)) at = MTA + "camsys%2F" + name.replace("alerts", "-alerts.json");
    else if (name != null && name.matches("mta(-(ace|bdfm|g|jz|nqrw|l|si))?")) at = MTA + "nyct%2Fgtfs" + name.substring(3);
    if (at == null) throw new IOException("unknown feed");
    HttpURLConnection c = (HttpURLConnection) new URL(at).openConnection();
    c.setConnectTimeout(wait);
    c.setReadTimeout(wait + 2000);
    c.setUseCaches(false);
    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) NIndicatorApp/1.0");
    if (c.getResponseCode() != 200) throw new IOException("status " + c.getResponseCode());
    return c.getInputStream();
  }

  /** Passes a live feed to the page. A web page may not read other sites, so the app does it. */
  private static WebResourceResponse live(String name) {
    try {
      return new WebResourceResponse("application/octet-stream", null, open(name, 8000));
    } catch (IOException e) {
      return new WebResourceResponse("text/plain", "utf-8", 502, "Not available", null, new java.io.ByteArrayInputStream(new byte[0]));
    }
  }

  private static String type(String n) {
    if (n == null || n.endsWith(".html")) return "text/html";
    if (n.endsWith(".js")) return "text/javascript";
    if (n.endsWith(".css")) return "text/css";
    if (n.endsWith(".json")) return "application/json";
    if (n.endsWith(".svg")) return "image/svg+xml";
    if (n.endsWith(".woff2")) return "font/woff2";
    return "image/png";
  }

  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }

  /** Back closes an open panel first, then goes to the screen before, then leaves the app. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(window.closePanel && closePanel())", new ValueCallback<String>() {
      @Override public void onReceiveValue(String closed) { if (!"true".equals(closed)) leave(); }
    });
  }

  private void leave() { if (isFinishing()) return; if (web.canGoBack()) web.goBack(); else finish(); }
}
