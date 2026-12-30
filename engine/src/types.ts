export interface Video { id: string; l: string; by: string; d: number; /** يشتغل في يوتيوب فقط */ x?: 1; /** الحلقة قطعة من فيديو أطول: من ثانية إلى ثانية، و d طولها هي */ from?: number; to?: number }
export interface Episode { s: number; n: number; t: Record<string, string>; v: Video[]; /** اسم العمل للمشهد */ of?: string; show?: string; /** المجموعة اللي منها: تترات أو مشاهد أو أغاني */ reel?: string }
export interface Cast { role: string; actor: string }
export interface Credit { job: string; name: string }
export interface Show {
  id: string; ar: string; en: string; /** مقطع صورته تمثل العمل. ومع «@يسار,فوق,عرض» نعرض جزءًا من غلافه */ pic?: string; year?: number; country?: string; studio?: string; dubStudio?: string;
  genres: string[]; age: string; kids?: boolean; /** يناسب العائلة كلها، فيظهر في حساب الطفل ويبقى في قسم الكبار */ family?: boolean; /** فيلم قصير */ short?: boolean; classic?: boolean; about?: string; cast?: Cast[]; ref?: string; /** أهل العمل من غير الممثلين */ crew?: Credit[]; /** ترتيب الشهرة، الأعلى أول */ pop?: number; colors: [string, string, string]; episodes: Episode[]; own?: boolean; theme?: string;
  /** العمل كامل في مقطع واحد (أو جزأين)، جنب حلقاته */ full?: Episode[];
  /** مسلسل طويل: هنا أول حلقاته، وباقيها في eps/<id>.json */ more?: boolean; n?: number; /** عدد أجزائه */ parts?: number;
  /** حالة الحلقات. غائبة إذا ترقيمه ما ينحسب */ gap?: Gap;
}
/** m: الناقص من كل جزء، w: أجزاء ما عندنا منها شي، ok: متأكدين من آخر حلقة في كل الأجزاء */
export interface Gap { m?: [number, number[]][]; w?: number[]; ok?: 1 }
/** شخصية معروفة من عمل، وحلقاتها ومقاطعها */
export interface Who { id: string; name: string; show: string; by?: string; say?: string; /** لقطة تظهر فيها */ pic: string; eps: Clip[]; clips: Clip[] }
export interface Moment { show: string; s: number; n: number; at: number; text: string }
export interface Theme { id: string; t: string; d: number; show?: string; /** نسخ بديلة */ b?: string[] }
/** مشهد قصير مشهور، ممكن يكون من عمل مو موجود عندنا */
export interface Clip extends Theme { of: string }
export interface Catalog { updated: string; themes: Theme[]; /** غائب في الفهارس المحفوظة قبل إضافته */ scenes?: Clip[]; songs?: Clip[]; who?: Who[]; shelves?: Shelf[]; shows: Show[]; moments: Moment[]; /** صور الفنانين الحرة: مسارها في ويكيميديا كومنز */ faces?: Record<string, string> }
/** رف في صفحة الأعمال. كل عمل له رف أساسي واحد، وalso رف ثانٍ يتوقعه الناس فيه */
export interface Shelf { id: string; t: string; side: 'big' | 'small' | 'short'; shows: string[]; also?: string[]; /** العمل اللي صورته على الباب */ face?: string }
export interface AppConfig { name: string; slug: string; tagline: string; developer: string; github: string; repo: string; /** عنوان الموقع المنشور */ url?: string; people: string; works?: string; /** رقم التطبيق في Downloader */ downloader?: string; version: string; words?: Record<string, unknown>; features: Record<string, boolean> }
declare global { const __APP__: AppConfig; interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void; FonoonTV?: { openYouTube(id: string, at: number): void; exit(): void; version(): string; /** من النسخة 1.2 */ awake?(on: boolean): void; canListen?(): boolean; listen?(): void; /** من النسخة 1.3 */ typing?(on: boolean): void; phone?(token: string): string; installed?(pkg: string): string; install?(repo: string, file: string, pkg: string): void; launch?(pkg: string): void; pkg?(): string } } }
