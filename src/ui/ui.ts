/** Immediate-mode interface drawn on a low-resolution canvas, so menus have the same coarse pixels as the game. */
export class Ui {
  c: CanvasRenderingContext2D; w = 640; h = 360; mx = -1; my = -1; down = false; click = false; hot = ''; private last = ''; onHover: () => void = () => {}; onClick: () => void = () => {}; sel = -1; private items: string[] = []; private keyGo = false; keyDir = 0; private drag = ''; wheel = 0;
  constructor(public el: HTMLCanvasElement) {
    this.c = el.getContext('2d')!; const pos = (e: MouseEvent) => { this.mx = e.clientX / innerWidth * this.w; this.my = e.clientY / innerHeight * this.h; };
    el.addEventListener('mousemove', (e) => { if (!this.click) pos(e); this.sel = -1; }); el.addEventListener('mousedown', (e) => { pos(e); this.down = true; }); addEventListener('mouseup', () => { if (this.down) this.click = true; this.down = false; }); el.addEventListener('wheel', (e) => { this.wheel += e.deltaY; });
    addEventListener('keydown', (e) => { if (el.style.display === 'none') return; if (e.key === 'ArrowDown') this.sel = Math.min(this.items.length - 1, this.sel + 1); else if (e.key === 'ArrowUp') this.sel = Math.max(0, this.sel - 1); else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) this.keyGo = true; else if (e.key === 'ArrowLeft') this.keyDir = -1; else if (e.key === 'ArrowRight') this.keyDir = 1; }); this.resize();
  }
  resize() { this.h = 360; this.w = Math.round(360 * innerWidth / Math.max(1, innerHeight)); this.el.width = this.w; this.el.height = this.h; }
  show(v: boolean) { this.el.style.display = v ? 'block' : 'none'; }
  /** Forget what was pressed before, and take nothing for so long: a page that comes by itself is not turned by the key he still holds. */
  hush(ms: number) { this.click = this.down = this.keyGo = false; this.deaf = performance.now() + ms; if (ms) this.mx = this.my = -1; /* nor is the button under the resting mouse chosen */ } private deaf = 0;
  begin(bg = 0) { if (performance.now() < this.deaf) this.click = this.down = this.keyGo = false; this.c.clearRect(0, 0, this.w, this.h); if (bg) { this.c.fillStyle = `rgba(4,5,7,${bg})`; this.c.fillRect(0, 0, this.w, this.h); } this.next = []; this.nhot = ''; }
  private next: string[] = []; private nhot = '';
  end() { this.items = this.next; this.hot = this.nhot; if (this.hot && this.hot !== this.last) this.onHover(); this.last = this.hot; this.click = false; this.keyGo = false; this.keyDir = 0; this.wheel = 0; if (!this.down) this.drag = ''; this.el.style.cursor = this.hot ? 'pointer' : 'default'; }
  font(px: number, b = false) { this.c.font = `${b ? 'bold ' : ''}${px}px "Courier New", Courier, monospace`; }
  text(t: string, x: number, y: number, px = 12, col = '#b9b4a4', o: { b?: boolean; a?: CanvasTextAlign; sp?: number } = {}) { this.font(px, o.b); this.c.fillStyle = col; this.c.textAlign = o.a ?? 'left'; (this.c as unknown as { letterSpacing: string }).letterSpacing = (o.sp ?? 0) + 'px'; const lit = parseInt(col.slice(1, 3), 16) > 0x50; if (lit) { this.c.shadowColor = 'rgba(0,0,0,0.85)'; this.c.shadowBlur = Math.min(6, px * 0.3); this.c.shadowOffsetY = 1; } /* light letters keep a dark edge over paper and bright walls; ink on paper has none */ this.c.fillText(t, Math.round(x), Math.round(y)); if (lit) { this.c.shadowColor = 'transparent'; this.c.shadowBlur = this.c.shadowOffsetY = 0; } const m = this.c.measureText(t).width; (this.c as unknown as { letterSpacing: string }).letterSpacing = '0px'; return m; }
  para(t: string, x: number, y: number, w: number, px = 11, col = '#a8a392', lh = px * 1.4, max = 1e9) { this.font(px); let l = '', n = 0; const out = (s: string) => { if (n < max) this.text(s.slice(0, Math.max(0, max - n)), x, y, px, col); n += s.length; y += lh; }; for (const q of t.split(' ')) { if (this.c.measureText(l + q).width > w) { out(l.trimEnd()); l = ''; } l += q + ' '; } out(l.trimEnd()); return y; }
  /** Number of lines a paragraph takes at this size. */
  lines(t: string, w: number, px: number) { this.font(px); let l = '', n = 1; for (const q of t.split(' ')) { if (this.c.measureText(l + q).width > w) { n++; l = ''; } l += q + ' '; } return n; }
  /** Largest type that shows all paragraphs between two heights; if even the smallest is too long, they are split into pages. */
  fit(ps: string[], w: number, room: number): { px: number; lh: number; gap: number; pages: string[][] } {
    const S = [[11, 15, 7], [10.5, 14, 6], [10, 13, 5]].map(([px, lh, gap]) => ({ px, lh, gap })), tall = (q: { px: number; lh: number; gap: number }, a: string[]) => a.reduce((h, p) => h + this.lines(p, w, q.px) * q.lh + q.gap, -q.gap);
    for (const q of S) if (tall(q, ps) <= room) return { ...q, pages: [ps] };
    const q = S[1], pages: string[][] = [[]]; for (const p of ps) { const last = pages[pages.length - 1]; if (last.length && tall(q, [...last, p]) > room) pages.push([p]); else last.push(p); } return { ...q, pages };
  }
  /** Text button. Returns true on the frame it is activated. */
  btn(id: string, t: string, x: number, y: number, px = 14, o: { a?: CanvasTextAlign; dim?: boolean; col?: string; w?: number } = {}): boolean {
    this.font(px, true); const w = o.w ?? this.c.measureText(t).width + 4, x0 = o.a === 'right' ? x - w : o.a === 'center' ? x - w / 2 : x, i = this.next.push(id) - 1, over = (this.sel < 0 && this.mx > x0 - 8 && this.mx < x0 + w + 8 && this.my > y - px && this.my < y + px * 0.45) || this.sel === i; if (over) this.nhot = id;
    if (over) { this.c.fillStyle = '#b3261e'; this.c.fillRect(Math.round(x0 - 9), Math.round(y - px * 0.72), 3, Math.round(px * 0.8)); } this.text(t, x, y, px, performance.now() < this.deaf ? '#6a665a' : over ? '#f1ecdc' : o.dim ? '#949080' : o.col ?? '#c2bdab', { b: true, a: o.a }); const go = over && (this.click || this.keyGo); if (go) this.onClick(); return go;
  }
  slider(id: string, label: string, v: number, min: number, max: number, x: number, y: number, w: number, fmt: (v: number) => string, /** while dragging, and for one press of an arrow key */ step?: [number, number]): number {
    const i = this.next.push(id) - 1, bx = x + 150, bw = w - 205; const over = (this.sel < 0 && this.my > y - 10 && this.my < y + 4 && this.mx > x && this.mx < x + w) || this.sel === i; if (over) this.nhot = id; if (over && this.down && !this.drag) this.drag = id; if (this.drag === id) { v = min + (max - min) * Math.min(1, Math.max(0, (this.mx - bx) / bw)); if (step) v = Math.max(min, Math.round(v / step[0]) * step[0]); } if (this.sel === i && this.keyDir) v = Math.min(max, Math.max(min, v + this.keyDir * (step ? step[1] : (max - min) / 20)));
    this.text(label, x, y, 11, over ? '#f1ecdc' : '#a8a392'); this.c.fillStyle = '#3a3933'; this.c.fillRect(bx, y - 4, bw, 2); this.c.fillStyle = over ? '#b3261e' : '#8a8574'; this.c.fillRect(Math.round(bx + bw * (v - min) / (max - min)) - 2, y - 8, 4, 10); this.text(fmt(v), x + w, y, 11, '#8a8574', { a: 'right' }); return v;
  }
  line(x: number, y: number, w: number, col = '#3a3933') { this.c.fillStyle = col; this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), 1); }
}
