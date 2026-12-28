import { useEffect, useState } from 'preact/hooks';
import { isTV } from './tv';
import { focusFirst } from './nav';
import { phone } from './remote';
/** تطبيقات العائلة: تنزيلها وتحديثها من داخل التطبيق، وصفحة التثبيت للضيوف، والكتابة من الجوال */
export interface Kin { id: string; name: string; say: string; repo: string; file: string; pkg: string; ver: string; code: string; web: string; ink: string }
const native = () => window.FonoonTV, num = (v: string) => v.split('.').reduce((a, x) => a * 1000 + (Number(x) || 0), 0);
export const newer = (a: string, b: string) => num(a) > num(b);
let kin: Kin[] = [], at = 0; const subs = new Set<() => void>(), say = new Map<string, [string, number]>(), ring = () => subs.forEach(f => f());
/** نقرأ القائمة أول التشغيل، وكل ما رجع للتطبيق، وبالزر */
export async function ask(gap = 0) { if (Date.now() - at < gap) return; const was = at; at = Date.now(); try { const r = await fetch('../apps.json', { cache: 'no-cache' }); if (!r.ok) throw 0; kin = (await r.json()).apps; ring(); } catch (e) { at = was; throw e; } }
function useKin() { const [, turn] = useState(0); useEffect(() => { const f = () => turn(n => n + 1); subs.add(f); ask(60e3).catch(() => {}); return () => { subs.delete(f); }; }, []); return kin; }
const mine = () => kin.find(k => k.id === __APP__.slug);
const has = (k: Kin) => k.id === __APP__.slug ? native()?.version() ?? '' : native()?.installed?.(k.pkg) ?? '';
/** فيه نسخة أحدث من هذا التطبيق نفسه */
const fresh = () => { const k = mine(), v = k && has(k); return k && v && newer(k.ver, v) ? k : null; };
export function startFamily() {
  if (!native()) return; (window as any).fonoonApp = (pkg: string, e: string, n: number) => { say.set(pkg, [e, n]); ring(); };
  const f = () => ask(10 * 60e3).catch(() => {}); f(); setInterval(f, 30 * 60e3); addEventListener('fonoonwake', () => { ring(); f(); });
}
const get = (k: Kin) => { say.set(k.pkg, ['load', 0]); ring(); native()!.install!(k.repo, k.file, k.pkg); };
const news = (k: Kin): string => { const [e, n] = say.get(k.pkg) ?? ['', 0]; return e === 'load' ? `نحمّله ${n}%` : e === 'allow' ? 'الشاشة تطلب السماح مرة وحدة. فعّله لهذا التطبيق، واضغط رجوع.' : e === 'ask' ? 'وافق على التثبيت. وإذا طلع فحص Google، اضغط Scan app ثم Install.' : e === 'no' ? 'ما تثبّت. إذا سمحت توّك، اضغط مرة ثانية.' : e === 'fail' ? 'ما قدرنا نثبّته. تأكد من الإنترنت ومساحة الشاشة، وجرّب مرة ثانية.' : ''; };
const busy = (k: Kin) => /^(load)$/.test(say.get(k.pkg)?.[0] ?? '');
export function UpdateTab() { useKin(); const k = fresh(); return k ? <a class="fresh" href="#/update">فيه تحديث</a> : null; }
function Card({ k, first }: { k: Kin; first?: boolean }) {
  const tv = isTV(), can = !!native()?.install, v = has(k), up = !!v && newer(k.ver, v), own = k.id === __APP__.slug, start = first ? { 'data-start': true } : {};
  return <li><img src={`../family/${k.id}.png`} alt="" /><div><b>{k.name}</b><small>{k.say}</small>{news(k) && <small role="status">{news(k)}</small>}</div>
    {tv && can ? own && !up ? <span class="here">أنت هنا</span> : v && !up ? <button class="btn" {...start} onClick={() => native()!.launch!(k.pkg)}>افتحه</button> : <button class="btn main" {...start} aria-disabled={busy(k)} onClick={() => !busy(k) && get(k)}>{up ? 'حدّثه' : 'ثبّته'}</button>
      : tv ? <span class="here" dir="ltr">{k.code}</span> : own ? <span class="here">أنت هنا</span> : <a class="btn" {...start} href={k.web || `https://github.com/jabaliov/${k.repo}`}>{k.web ? 'افتحه' : 'تفاصيله'}</a>}</li>;
}
export function Apps() {
  const l = useKin(), i = l.findIndex(k => k.id !== __APP__.slug), old = isTV() && !native()?.install;
  // القائمة توصل بعد ما تنفتح الصفحة، فنوقف على أول تطبيق
  useEffect(() => { if (l.length && isTV() && !document.activeElement?.closest('main')) focusFirst(); }, [!!l.length]);
  return <div class="page family"><h1>تطبيقات فنون</h1><p class="about">{old ? 'اكتب رقم التطبيق في Downloader. وإذا حدّثت هذا التطبيق، تثبّتها كلها من هنا بضغطة.' : isTV() ? 'كلها مجانية ومن نفس العائلة. ثبّت اللي يعجبك من هنا على طول.' : 'كلها مجانية ومن نفس العائلة.'}</p>
    <ul>{l.map((k, n) => <Card key={k.id} k={k} first={n === i} />)}</ul>{!l.length && <p role="status">نجيب القائمة</p>}</div>;
}
/** تحديث التطبيق نفسه */
export function Update() {
  useKin(); const [note, setNote] = useState(''), k = fresh(), v = native()?.version() ?? '', can = !!native()?.install, me = mine();
  const look = () => { setNote('نشيّك…'); ask().then(() => setNote(fresh() ? '' : `عندك آخر نسخة: ${v}`), () => setNote('ما قدرنا نوصل لصفحة التحديثات. تأكد من الإنترنت.')); }; useEffect(look, []);
  return <div class="page family"><h1>{k ? `النسخة ${k.ver} جاهزة` : 'تحديث التطبيق'}</h1><p class="about" role="status">{(k && news(k)) || note || `عندك النسخة ${v}. حساباتك ومفضلتك تبقى مثل ما هي.`}</p>
    {k && !can && <p class="about">هذي المرة بس من Downloader: اكتب الرقم <bdi>{me?.code}</bdi> واضغط Go. وبعدها يتحدث من هنا.</p>}
    <div class="row" data-row>{k && can ? <button class="btn main" data-start aria-disabled={busy(k)} onClick={() => !busy(k) && get(k)}>حدّث الآن</button> : <button class="btn main" data-start onClick={look}>شيّك على التحديث</button>}<a class="btn" href="#/me">مكتبتي</a></div></div>;
}
export function QR({ text, name }: { text: string; name: string }) {
  const [svg, set] = useState(''); useEffect(() => { let on = true; import('qrcode-generator').then(({ default: qr }) => { const q = qr(0, 'M'); q.addData(text); q.make(); if (on) set(q.createSvgTag({ cellSize: 6, margin: 16, scalable: true })); }); return () => { on = false; }; }, [text]);
  return <div class="qr" role="img" aria-label={name} dangerouslySetInnerHTML={{ __html: svg }} />;
}
/** يوريها لضيفه: كيف ينزّل التطبيق على شاشته */
export function Install() {
  useKin(); const k = mine(); if (!k) return <div class="page"><p role="status">نجيب الخطوات</p></div>; const short = k.web.replace('https://', '') + 'app/';
  return <div class="page family two"><div><h1>نزّل {k.name} على شاشتك</h1><p class="about">لشاشات Android TV و Google TV، مجانًا وبدون تسجيل.</p><ol><li>من متجر Google Play في شاشتك، نزّل <bdi>Downloader by AFTVnews</bdi></li>
    <li>افتحه، واكتب {k.code ? 'هذا الرقم' : 'هذا العنوان'}، واضغط Go<strong dir="ltr" class={k.code ? '' : 'long'}>{k.code || short}</strong></li><li>بعد التحميل اضغط Install. وإذا طلبت الشاشة إذنًا، اسمح لـ Downloader وارجع اضغط Install</li><li>إذا طلع فحص Google، اضغط Scan app ثم Install</li></ol></div>
    <div class="side"><QR text={`https://github.com/jabaliov/${k.repo}#install`} name="رمز صفحة التعليمات" /><p>أو امسحه بجوالك، وتبقى الخطوات معك</p><button class="btn" data-start onClick={() => history.back()}>رجوع</button></div></div>;
}
/** رمز الكتابة من الجوال، ويطلع كمان جنب لوحة الحروف في البحث */
export function PhoneBox({ small, secret }: { small?: boolean; secret?: boolean }) {
  const [u] = useState(() => native()?.phone ? phone() : null); if (u === null) return null;
  return u ? <div class={`phone ${small ? 'small' : ''}`}><QR text={u} name="رمز الكتابة من الجوال" /><p>{small && <b>{secret ? 'اكتبه من جوالك وما أحد يشوفه' : 'اكتب من جوالك'}</b>}امسح الرمز مرة وحدة، وخل الصفحة مفتوحة في جوالك. لازم الجوال على نفس شبكة الشاشة.</p></div> : small ? null : <p class="about">الشاشة مو على شبكة البيت، فما يقدر الجوال يوصل لها.</p>;
}
export function Typing() {
  const [n, again] = useState(0);
  return <div class="page family"><h1>اكتب من جوالك</h1><PhoneBox key={n} /><p class="about">أي شيء ترسله نبحث عنه، من أي صفحة. وإذا كنت واقف على خانة كتابة، ينكتب فيها.</p><div class="row" data-row><button class="btn" data-start onClick={() => history.back()}>رجوع</button><button class="btn" onClick={() => { phone(true); again(n + 1); }}>غيّر الرمز وافصل الجوالات</button></div></div>;
}
/** قسم في «مكتبتي» للكبار */
export function FamilyBox() {
  const tv = isTV(), n = native(); useKin(); const k = fresh();
  return <section class="latest"><h2>{tv ? 'التطبيق وتطبيقات فنون' : 'تطبيقات فنون'}</h2><p class="about">{tv ? `عندك النسخة ${n?.version() ?? ''}.` : 'مسرح، وأفلام، ومسلسلات، ومسابقات، وطرب، وكرتون.'}</p><div class="row" data-row><a class="btn" href="#/apps">{tv ? 'ثبّت باقي تطبيقات فنون' : 'شوفها كلها'}</a>
    {tv && <><a class="btn" href="#/update">{k ? 'فيه تحديث' : 'شيّك على التحديث'}</a>{n?.phone && <a class="btn" href="#/type">اكتب من الجوال</a>}</>}<a class="btn" href="#/install">{tv ? 'نزّله على شاشة ثانية' : 'نزّله على التلفاز'}</a></div></section>;
}
export const EXTRA: Record<string, () => any> = { apps: Apps, update: Update, install: Install, type: Typing };
