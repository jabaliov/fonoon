import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './paper';
import { pad } from './remote';
/** أشياء تخص التلفاز: لوحة حروف بالريموت، وصوت، وخلفية تتبع اللي واقف عليه */
export const isTV = () => !!document.documentElement.dataset.tv;
const LETTERS = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهويةىأء'], DIGITS = [...'1234567890'];
function Keys({ value, on, max, digits, done }: { value: string; on: (v: string) => void; max: number; digits?: boolean; done?: () => void }) {
  const [num, setNum] = useState(!!digits), now = useRef(value); now.current = value;
  const add = (c: string) => { if (now.current.length < max) on(now.current + c); }, cut = () => on(now.current.slice(0, -1));
  // لوحة مفاتيح موصولة بالتلفاز أو تطبيق ريموت على الجوال
  useEffect(() => { const f = (k: KeyboardEvent) => { if (k.ctrlKey || k.metaKey || k.key === ' ' && k.target instanceof HTMLButtonElement) return; if (k.key.length === 1 && (!digits || /\d/.test(k.key))) { k.preventDefault(); add(k.key); } else if (k.key === 'Backspace' && now.current) { k.preventDefault(); k.stopPropagation(); cut(); } }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true); }, []);
  useEffect(() => { const f = (t: string) => on((digits ? t.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '') : t).slice(0, max)); pad.on = f; return () => { if (pad.on === f) pad.on = null; }; });
  const heard = () => { (window as any).fonoonHeard = (t: string) => on(t.slice(0, max)); window.FonoonTV?.listen?.(); };
  return <div class={`keys ${num ? 'num' : ''}`}>{(num ? DIGITS : LETTERS).map((c, i) => <button type="button" key={c} {...(i ? {} : { 'data-start': true })} onClick={() => add(c)}>{c}</button>)}
    <div class="wides">{!digits && <button type="button" onClick={() => add(' ')}>مسافة</button>}<button type="button" onClick={cut}>امسح</button>{!digits && <button type="button" onClick={() => setNum(!num)}>{num ? 'حروف' : '123'}</button>}
      {!digits && window.FonoonTV?.canListen?.() && <button type="button" onClick={heard} aria-label="تكلّم"><Icon i="mic" /></button>}{done && <button type="button" class="ok" onClick={done}>تم</button>}</div></div>;
}
export function Field({ value, on, max = 40, hint, digits, done, secret }: { value: string; on: (v: string) => void; max?: number; hint: string; digits?: boolean; done?: () => void; secret?: boolean }) {
  return <div class={`field ${secret ? 'secret' : ''}`}><p class={`read ${value ? '' : 'none'}`} role="status">{value ? secret ? '•'.repeat(value.length) : value : hint}<i /></p><Keys value={value} on={on} max={max} digits={digits} done={done} /></div>;
}
/** إضاءة خافتة من صورة البطاقة اللي عليها التحديد */
export function Mood() {
  const [pic, setPic] = useState('');
  useEffect(() => { let t = 0; const f = (e: FocusEvent) => { clearTimeout(t); const i = (e.target as HTMLElement).querySelector?.<HTMLImageElement>('.pic img,.door img, :scope > img'); t = window.setTimeout(() => setPic(i?.currentSrc ?? ''), 380); }; addEventListener('focusin', f); return () => { clearTimeout(t); removeEventListener('focusin', f); }; }, []);
  return <div class="mood" aria-hidden="true">{pic && <img key={pic} src={pic} alt="" />}</div>;
}
