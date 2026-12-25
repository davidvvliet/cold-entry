/** Fields of the pictures tools/outside/paint.py draws, 0..1 from the top left: [x, y, w, h]. */
export type Field = readonly [number, number, number, number];
const f = (x: number, y: number, w: number, h: number): Field => [x / 1024, y / 1024, w / 1024, h / 1024];
export const MARKS = 'wall_marks#blend';
/** `splash` and `moss` run on along x. */
export const MARK = { runs: f(0, 0, 384, 512), rust: f(384, 0, 256, 512), lime: f(640, 0, 192, 512), crack: f(832, 0, 192, 512), splash: f(0, 512, 1024, 192), moss: f(0, 704, 1024, 128), soot: f(0, 832, 192, 192), damp: f(192, 832, 384, 192), mortar: f(576, 832, 224, 192), chips: f(800, 832, 224, 192) };
export type Lang = 'ru' | 'de' | 'en';
/** Lettering per language: the words are in docs/WORDING.md. Shape: width by height. */
export const SIGN = { slogan: f(0, 0, 1024, 128), a: f(0, 128, 768, 112), b: f(0, 240, 768, 112), volt: f(0, 480, 192, 192), danger: f(192, 480, 320, 192), smoke: f(512, 480, 320, 192), post: f(832, 480, 192, 192), house: f(0, 672, 384, 128), fire: f(384, 672, 384, 128), hydrant: f(768, 672, 128, 128), ghost: f(0, 804, 1024, 220) };
export const digit = (d: number): Field => f(d * 102, 352, 102, 128);
