/** مسار الرجوع: المشغّل يرجع لصفحة كرتونه، وكل صفحة ترجع للي قبلها، والرئيسية نهاية الطريق */
export class Trail {
  private list: string[] = [];
  visit(h: string) {
    const page = h.split('?')[0];
    if (!h || page === '#/') { this.list = []; return; }
    if (/^#\/(watch|add|unlock|import)\b/.test(h)) return;
    const i = this.list.findIndex(x => x.split('?')[0] === page);
    if (i >= 0) this.list.length = i;
    this.list.push(h);
  }
  /** الصفحة السابقة، أو null إذا كنا في الرئيسية */
  back(now: string): string | null {
    if (!now || now.split('?')[0] === '#/') return null;
    const show = now.match(/^#\/watch\/([^/?]+)/);
    if (show) return `#/show/${show[1]}`;
    if (this.list[this.list.length - 1] === now) this.list.pop();
    return this.list[this.list.length - 1] ?? '#/';
  }
}
