// node tools/textures/slates.mjs   Draws the two slates of the opera house in chalk: public/tex/opera_slate_tonight.png and opera_slate_box14.png.
// Drawn once on a Mac, where the handwriting face Bradley Hand is installed, and shipped as pictures (no font is shipped). Afterwards reduced to 48 and 40 colours with Pillow (quantize, no dither) to keep them small. Times as in CUE of src/missions/m10/plan.ts.
import { writeFileSync } from 'node:fs'; import { chromium } from 'playwright'; import { slot } from '../slot.mjs'; await slot('browser', 2, { first: !!process.env.CE_FIRST });
const OUT = new URL('../../public/tex/', import.meta.url).pathname, br = await chromium.launch({ headless: true });
try {
  const pg = await br.newPage(); for (const [name, size, wide, high, lines] of [
    ['opera_slate_tonight', 512, 1.3, 0.98, [['STASERA · TONIGHT', 12], ['ATTO III   23:01', 8.5], ['BALLO IN MASCHERA   23:05', 8.5], ['On the throne, as guest of honour:', 7, 1], ['GEN. SARKANY, PALCO 14', 9], ['Moroni shoots him 23:06. BLANKS!', 7.5, 1], ["Times: the book on Livia's desk, on the stage", 7, 1]]],
    ['opera_slate_box14', 256, 0.62, 0.46, [['PALCO 14', 20], ['Gen. Sarkany', 14, 1], ['champagne in the interval', 13, 1], ['and again in act three', 13, 1]]]]) {
    const url = await pg.evaluate(([size, wide, high, lines]) => {
      const W = Math.round(wide * 620), H = Math.round(high * 620), c = document.createElement('canvas'), o = document.createElement('canvas'); c.width = W; c.height = H; o.width = o.height = size; const q = c.getContext('2d'); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, e = Math.round(H * 0.035) + 3;
      q.fillStyle = '#6a4a2c'; q.fillRect(0, 0, W, H); for (let k = 0; k < 60; k++) { q.fillStyle = `rgba(${rnd() > 0.5 ? '30,18,8' : '150,110,70'},${0.05 + rnd() * 0.12})`; if (k % 2) q.fillRect(0, rnd() * H, W, 1.5); else q.fillRect(rnd() * W, 0, 1.5, H); } q.fillStyle = '#1d211f'; q.fillRect(e, e, W - e * 2, H - e * 2);
      q.save(); q.beginPath(); q.rect(e, e, W - e * 2, H - e * 2); q.clip(); for (let k = 0; k < 26; k++) { q.strokeStyle = `rgba(220,220,210,${0.015 + rnd() * 0.03})`; q.lineWidth = 8 + rnd() * 26; q.beginPath(); const a = rnd() * H; q.moveTo(rnd() * W, a); q.lineTo(rnd() * W, a + (rnd() - 0.5) * 60); q.stroke(); }
      const gap = (100 - lines.reduce((n, l) => n + l[1], 0)) / (lines.length + 1); let v = gap; q.fillStyle = '#dcd8c8'; q.textBaseline = 'middle';
      for (const [text, part, small] of lines) {
        const px = part / 100 * H * 1.05, cy = (v + part / 2) / 100 * H, cx = W / 2; q.save(); q.font = `bold ${px}px "Bradley Hand"`; const full = q.measureText(text).width, k = Math.min(1, (W - e * 2 - 30) / full); let u = cx - full * k / 2;
        for (const ch of text) { const w = q.measureText(ch).width * k; q.save(); q.translate(u + w / 2, cy + (rnd() - 0.5) * px * 0.08); q.rotate((rnd() - 0.5) * 0.09); q.scale(k, 0.96 + rnd() * 0.08); q.globalAlpha = (small ? 0.8 : 0.95) - rnd() * 0.14; q.lineWidth = px * (small ? 0.03 : 0.06); q.strokeStyle = q.fillStyle; q.strokeText(ch, -w / k / 2, 0); q.fillText(ch, -w / k / 2, 0); q.restore(); u += w; }
        q.fillStyle = 'rgba(29,33,31,.55)'; for (let n = Math.round(full * k * px / 34); n > 0; n--) q.fillRect(cx + (rnd() - 0.5) * full * k, cy + (rnd() - 0.5) * px, 1 + rnd() * 1.4, 1 + rnd() * 1.4); q.restore(); v += part + gap;
      } q.restore(); const p = o.getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(c, 0, 0, size, size); return [o.toDataURL('image/png'), document.fonts.check('20px "Bradley Hand"')];
    }, [size, wide, high, lines]); const png = Buffer.from(url[0].split(',')[1], 'base64'); writeFileSync(OUT + name + '.png', png); console.log(name, png.length, 'bytes, face there:', url[1]);
  }
} finally { await br.close(); }
