package io.github.jabaliov.fonoon

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.speech.RecognizerIntent
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.webkit.RenderProcessGoneDetail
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
        web = WebView(this)
        // شفافة لين تظهر الواجهة، فتبقى شاشة البداية مكانها
        web.setBackgroundColor(0)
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
            override fun onPageCommitVisible(v: WebView, url: String) = v.setBackgroundColor(getColor(R.color.night))
            // ذاكرة التلفاز قليلة: إذا قفل النظام صفحة العرض نفتحها من جديد بدل ما يطيح التطبيق
            override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { v.post { recreate() }; return true }
            override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) { if (r.isForMainFrame) offline() }
        }
        setContentView(web)
        @Suppress("DEPRECATION")
        web.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_FULLSCREEN
        web.requestFocus()
        if (engine() in 1..87) old() else web.loadUrl(link(intent) ?: BuildConfig.HOME)
    }

    /** رقم محرك العرض في الجهاز، والواجهة تحتاج 88 وفوق */
    private fun engine(): Int = Regex("Chrome/(\\d+)").find(web.settings.userAgentString)?.groupValues?.get(1)?.toInt() ?: 0

    /** يقبل روابط التطبيق نفسه فقط، مثل رابط نقل الإضافات */
    private fun link(i: Intent?): String? = i?.data?.takeIf { i.action == Intent.ACTION_VIEW && it.scheme == "https" && it.host == home.host && it.path.orEmpty().startsWith(home.path.orEmpty()) }?.toString()
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); link(i)?.let { web.loadUrl(it) } }

    private fun offline() = say("ما فيه اتصال بالإنترنت", "تأكد من الشبكة ثم اضغط الزر.", BuildConfig.HOME to "جرّب مرة ثانية")
    private fun old() = say("جهازك يحتاج تحديثًا صغيرًا", "افتح المتجر وحدّث Android System WebView، ثم ارجع للتطبيق.", "https://play.google.com/store/apps/details?id=com.google.android.webview" to "افتح المتجر", BuildConfig.HOME to "كمّل بدونه")
    private fun say(title: String, text: String, vararg links: Pair<String, String>) = web.loadDataWithBaseURL(null, """<html dir="rtl"><body style="margin:0;background:#0A1F26;color:#F1F4F0;font:22px sans-serif;display:grid;place-content:center;height:100vh;text-align:center">
        <style>a{display:inline-block;margin:8px;background:#143640;color:#F1F4F0;padding:14px 30px;border-radius:8px;text-decoration:none}a:focus{outline:0;background:#E9B44C;color:#071519}</style>
        <h1>$title</h1><p>$text</p><p>${links.mapIndexed { i, (u, l) -> "<a ${if (i == 0) "autofocus" else ""} href=${JSONObject.quote(u)}>$l</a>" }.joinToString("")}</p></body></html>""", "text/html", "utf-8", null)

    private fun open(i: Intent) = try { startActivity(i); true } catch (_: ActivityNotFoundException) { false }

    override fun dispatchKeyEvent(e: KeyEvent): Boolean {
        if (e.keyCode == KeyEvent.KEYCODE_BACK) {
            if (e.action == KeyEvent.ACTION_UP) web.evaluateJavascript("window.fonoonBack?fonoonBack():false") { if (it != "true") finish() }
            return true
        }
        val key = when (e.keyCode) { KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_MEDIA_PLAY, KeyEvent.KEYCODE_MEDIA_PAUSE -> "MediaPlayPause"
            KeyEvent.KEYCODE_MEDIA_FAST_FORWARD, KeyEvent.KEYCODE_MEDIA_STEP_FORWARD -> "MediaFastForward"; KeyEvent.KEYCODE_MEDIA_REWIND, KeyEvent.KEYCODE_MEDIA_STEP_BACKWARD -> "MediaRewind"
            KeyEvent.KEYCODE_MEDIA_NEXT, KeyEvent.KEYCODE_CHANNEL_UP -> "MediaTrackNext"; KeyEvent.KEYCODE_MEDIA_PREVIOUS, KeyEvent.KEYCODE_CHANNEL_DOWN -> "MediaTrackPrevious"; KeyEvent.KEYCODE_MEDIA_STOP -> "MediaStop"; else -> null }
        if (key != null) { if (e.action == KeyEvent.ACTION_DOWN) web.evaluateJavascript("dispatchEvent(new KeyboardEvent('keydown',{key:'$key'}))", null); return true }
        return super.dispatchKeyEvent(e)
    }
    @Deprecated("واجهة قديمة تكفينا بدون مكتبات")
    override fun onActivityResult(code: Int, result: Int, data: Intent?) {
        super.onActivityResult(code, result, data)
        val text = data?.takeIf { code == LISTEN && result == RESULT_OK }?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull() ?: return
        web.evaluateJavascript("window.fonoonHeard&&fonoonHeard(${JSONObject.quote(text)})", null)
    }
    private fun voice() = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ar-SA").putExtra(RecognizerIntent.EXTRA_PROMPT, "قل اسم الكرتون")

    override fun onPause() { web.evaluateJavascript("dispatchEvent(new Event('fonoonpause'))", null); web.onPause(); super.onPause() }
    override fun onResume() { super.onResume(); web.onResume(); web.requestFocus(); web.evaluateJavascript("window.fonoonWake&&fonoonWake()", null) }
    override fun onDestroy() { web.destroy(); super.onDestroy() }

    inner class Bridge {
        @JavascriptInterface fun openYouTube(id: String, at: Int) {
            if (!Regex("[\\w-]{11}").matches(id)) return
            val uri = Uri.parse("https://www.youtube.com/watch?v=$id&t=${at}s")
            runOnUiThread { listOf("com.google.android.youtube.tv", "com.google.android.youtube", null).firstOrNull { open(Intent(Intent.ACTION_VIEW, uri).setPackage(it)) } }
        }
        @JavascriptInterface fun exit() = runOnUiThread { finish() }
        /** الشاشة ما تنام وقت المشاهدة فقط */
        @JavascriptInterface fun awake(on: Boolean) = runOnUiThread { if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }
        @JavascriptInterface fun canListen(): Boolean = voice().resolveActivity(packageManager) != null
        @Suppress("DEPRECATION")
        @JavascriptInterface fun listen() = runOnUiThread { try { startActivityForResult(voice(), LISTEN) } catch (_: ActivityNotFoundException) { } }
        @JavascriptInterface fun version(): String = BuildConfig.VERSION_NAME
    }
    private companion object { const val LISTEN = 7 }
}
