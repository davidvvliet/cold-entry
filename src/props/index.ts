import type { PropFn } from './kit';
import { stubs } from './stubs';
import * as small from './small';
import * as lights from './lights';
import * as office from './office';

export type { PropFn } from './kit';
const pick = (m: Record<string, unknown>) => Object.fromEntries(Object.entries(m).filter(([, v]) => typeof v === 'function' && (v as Function).length <= 2 )) as Record<string, PropFn>;
/** Helpers exported beside props in the modules; not props themselves. */
const helpers = new Set(['crt', 'reel', 'shade', 'flame', 'floodHead', 'put', 'coat', 'mirrorX', 'wheel', 'pedestal', 'blade', 'strip']);
/** Every prop by name. Call as `props.desk(builder, { style: 'metal' })`. See CATALOG.md. */
export const props: Record<string, PropFn> = { ...stubs, ...pick(small), ...pick(lights), ...pick(office) };
for (const h of helpers) delete props[h];
