import groovy.json.JsonSlurper
import java.net.URI
plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
// نفس الغلاف لكل التطبيقات: ./gradlew assembleRelease -Papp=cartoon
val app = (findProperty("app") ?: "cartoon").toString()
val root = rootDir.resolve("../..")
fun json(f: String) = JsonSlurper().parse(root.resolve(f)) as Map<*, *>
val cfg = json("apps/$app/app.json")
val v = json("package.json")["version"].toString()
android {
    namespace = "io.github.jabaliov.fonoon"
    compileSdk = 34
    defaultConfig {
        applicationId = "io.github.jabaliov.fonoon.$app"
        minSdk = 23; targetSdk = 34
        versionName = v; versionCode = v.split(".").fold(0) { a, p -> a * 100 + p.toInt() }
        resValue("string", "app_name", cfg["name"].toString())
        val ink = (cfg["ink"] ?: "#0A1F26").toString()
        resValue("color", "night", ink); buildConfigField("String", "INK", "\"$ink\"")
        manifestPlaceholders["clear"] = (findProperty("inspect") != null).toString()
        // للتجربة فقط: يسمح بفحص الواجهة من الكمبيوتر
        buildConfigField("boolean", "INSPECT", (findProperty("inspect") != null).toString())
        val home = (findProperty("home") ?: "https://jabaliov.github.io/fonoon/$app/").toString()
        buildConfigField("String", "HOME", "\"$home\"")
        URI(home).let { manifestPlaceholders["linkHost"] = it.host; manifestPlaceholders["linkPath"] = it.path }
    }
    buildFeatures.buildConfig = true
    sourceSets["main"].res.srcDir(root.resolve("apps/$app/tv-res"))
    val store = System.getenv("FONOON_KEYSTORE")
    if (store != null) signingConfigs.create("release") {
        storeFile = file(store); storeType = "PKCS12"; keyAlias = "fonoon"
        storePassword = System.getenv("FONOON_KEYSTORE_PASSWORD"); keyPassword = storePassword
    }
    buildTypes.getByName("debug") { applicationIdSuffix = ".debug" }
    buildTypes.getByName("release") {
        isMinifyEnabled = true; isShrinkResources = true
        proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "keep.pro")
        signingConfig = signingConfigs.findByName("release")
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions.jvmTarget = "17"
}
