import type { PropFn } from './kit';
import { stubs } from './stubs';
import * as small from './small';
import * as lights from './lights';
import * as office from './office';
import * as vehicles from './vehicles';
import * as dock from './dock';
import * as castle from './castle';
import * as industrial from './industrial';
import * as perimeter from './perimeter';
import * as outdoor from './outdoor';
import * as embassy from './embassy';
import * as train from './train';
import * as trainworks from './trainworks';
import * as freighter from './freighter';
import * as opera from './opera';
import * as theatre from './theatre';

export type { PropFn } from './kit';
const pick = (m: Record<string, unknown>) => Object.fromEntries(Object.entries(m).filter(([, v]) => typeof v === 'function' && (v as Function).length <= 2 )) as Record<string, PropFn>;
/** Helpers exported beside props in the modules; not props themselves. */
const helpers = new Set(['crt', 'reel', 'shade', 'flame', 'floodHead', 'put', 'coat', 'mirrorX', 'wheel', 'pedestal', 'blade', 'strip', 'railing', 'turned', 'mould', 'snowCap', 'lie', 'legPose']);
/** Name of the function that draws a prop, as the modules know it. */
export const propName = new Map<PropFn, string>();
/** Darkens the reddish desk wood to old mahogany so desks and embassy furniture sit with the wainscot. */
const mahogany = (m: Record<string, PropFn>): Record<string, PropFn> => Object.fromEntries(Object.entries(m).map(([name, fn]) => [(propName.set(fn, name), name), (b, o) => {
  const start = new Map<string, number>(); for (const [k, p] of b.parts) start.set(k, p.tint.length);
  fn(b, o);
  for (const [k, p] of b.parts) if (k.startsWith('desk_wood_b')) for (let i = start.get(k) ?? 0; i < p.tint.length; i++) p.tint[i] *= 0.62;
}]));
/** Every prop by name. Call as `props.desk(builder, { style: 'metal' })`. See CATALOG.md. */
export const props: Record<string, PropFn> = mahogany({ ...stubs, ...pick(small), ...pick(lights), ...pick(office), ...pick(vehicles), ...pick(dock), ...pick(castle), ...pick(industrial), ...pick(perimeter), ...pick(outdoor), ...pick(embassy), ...pick(train), ...pick(trainworks), ...pick(freighter), ...pick(opera), ...pick(theatre) });
for (const h of helpers) delete props[h];
