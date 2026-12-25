declare module "*/slot.mjs" { export function slot(kind: string, n: number, o?: { first?: boolean; key?: string }): Promise<() => void> }
