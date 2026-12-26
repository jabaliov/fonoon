package io.github.jabaliov.fonoon

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONObject

/** غلاف خفيف: يفتح الواجهة من الإنترنت ويحفظ نسخة منها، فالتحديثات توصل بدون إعادة تثبيت */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private val home: Uri = Uri.parse(BuildConfig.HOME)

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        web = WebView(this)
        web.setBackgroundColor(getColor(R.color.night))
        web.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false; setSupportZoom(false); allowFileAccess = false; allowContentAccess = false }
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true)
        web.isVerticalScrollBarEnabled = false; web.isHorizontalScrollBarEnabled = false
        web.addJavascriptInterface(Bridge(), "FonoonTV")
        web.webViewClient = object : WebViewClient() {
            // روابط المواقع الثانية ما تفتح داخل التطبيق
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                if (!r.isForMainFrame || (r.url.host == home.host && r.url.path.orEmpty().startsWith(home.path.orEmpty()))) return false
                open(Intent(Intent.ACTION_VIEW, r.url)); return true
            }
            override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) { if (r.isForMainFrame) offline() }
        }
        setContentView(web)
        @Suppress("DEPRECATION")
        web.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_FULLSCREEN
        web.requestFocus()
        web.loadUrl(link(intent) ?: BuildConfig.HOME)
    }

    /** يقبل روابط التطبيق نفسه فقط، مثل رابط نقل الإضافات */
    private fun link(i: Intent?): String? = i?.data?.takeIf { i.action == Intent.ACTION_VIEW && it.scheme == "https" && it.host == home.host && it.path.orEmpty().startsWith(home.path.orEmpty()) }?.toString()
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); link(i)?.let { web.loadUrl(it) } }

    private fun offline() = web.loadDataWithBaseURL(null, """<html dir="rtl"><body style="background:#0A1F26;color:#F1F4F0;font:32px sans-serif;display:grid;place-content:center;height:95vh;text-align:center">
        <h1>ما فيه اتصال بالإنترنت</h1><p>تأكد من الشبكة ثم اضغط الزر.</p><a autofocus href=${JSONObject.quote(BuildConfig.HOME)} style="background:#E9B44C;color:#0A1F26;padding:20px 40px;border-radius:60px;text-decoration:none">جرّب مرة ثانية</a></body></html>""", "text/html", "utf-8", null)

    private fun open(i: Intent) = try { startActivity(i); true } catch (_: ActivityNotFoundException) { false }

    override fun dispatchKeyEvent(e: KeyEvent): Boolean {
        if (e.keyCode == KeyEvent.KEYCODE_BACK) {
            if (e.action == KeyEvent.ACTION_UP) web.evaluateJavascript("window.fonoonBack?fonoonBack():false") { if (it != "true") finish() }
            return true
        }
        val key = when (e.keyCode) { KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_MEDIA_PLAY, KeyEvent.KEYCODE_MEDIA_PAUSE -> "MediaPlayPause"; else -> null }
        if (key != null) { if (e.action == KeyEvent.ACTION_DOWN) web.evaluateJavascript("dispatchEvent(new KeyboardEvent('keydown',{key:'$key'}))", null); return true }
        return super.dispatchKeyEvent(e)
    }
    override fun onPause() { web.evaluateJavascript("dispatchEvent(new Event('fonoonpause'))", null); web.onPause(); super.onPause() }
    override fun onResume() { super.onResume(); web.onResume(); web.requestFocus() }
    override fun onDestroy() { web.destroy(); super.onDestroy() }

    inner class Bridge {
        @JavascriptInterface fun openYouTube(id: String, at: Int) {
            if (!Regex("[\\w-]{11}").matches(id)) return
            val uri = Uri.parse("https://www.youtube.com/watch?v=$id&t=${at}s")
            runOnUiThread { listOf("com.google.android.youtube.tv", "com.google.android.youtube", null).firstOrNull { open(Intent(Intent.ACTION_VIEW, uri).setPackage(it)) } }
        }
        @JavascriptInterface fun exit() = runOnUiThread { finish() }
        @JavascriptInterface fun version(): String = BuildConfig.VERSION_NAME
    }
}
