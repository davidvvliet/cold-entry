import { matInfo } from './mesh';
/** True when a material key lets light and rays through (grilles, glass, foliage). */
export const isAlphaName = (key: string) => key.includes('#blend') || key.includes('#add') || !!matInfo(key).alpha;
