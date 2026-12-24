// node tools/montage.mjs out.png cols width a.png b.png ...   contact sheet for reviewing screenshots
import sharp from 'sharp';
const [out, cols, width, ...f] = process.argv.slice(2), w = Math.floor(+width / +cols), im = await Promise.all(f.map(async (p) => sharp(p).resize({ width: w }).toBuffer({ resolveWithObject: true })));
const h = im[0].info.height, rows = Math.ceil(f.length / +cols);
await sharp({ create: { width: w * +cols, height: h * rows, channels: 3, background: '#000' } }).composite(im.map((x, i) => ({ input: x.data, left: (i % +cols) * w, top: Math.floor(i / +cols) * h }))).png().toFile(out);
