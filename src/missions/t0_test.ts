import type { LevelBuilder } from '../world/builder';
import type { Game, MissionInfo } from '../game';
export const info: MissionInfo = { id: 't0_test', order: 0, title: 'TEST RANGE', place: '', date: '', line: '', brief: ['x'], fog: { color: '#0a0d12', near: 10, far: 70 }, sky: { top: '#0a0f1c', horizon: '#1a2030', stars: 0.8, moon: [0.4, 0.5, -0.6], clouds: 0.5 }, pistol: { mags: [13, 13, 13], chambered: true, suppressor: 'good', jams: 1 }, start: 'start' };
export function build(b: LevelBuilder) {
  b.mats({ wall: 'office_wall', floor: 'carpet_office', ceil: 'ceiling_tile' }); b.ambient = [0.004, 0.005, 0.007]; b.sky = [0.02, 0.026, 0.04];
  b.air(0, 0, 0, 10, 2.8, 8, {}, { space: 'office' }); b.air(10.2, 0, 2, 22, 2.8, 4.4, { floor: 'linoleum' }, { space: 'corridor' }); b.air(12, 0, 4.6, 20, 2.8, 12, { floor: 'concrete_floor', wall: 'concrete_wall', ceil: 'concrete_wall' }, { space: 'smallroom' });
  b.door('d1', 10.1, 0, 3.2, 'z', {}); b.door('d2', 15, 0, 4.5, 'x', { mat: 'door_steel', metal: true });
  b.duct([[9, 1.5, 7.2], [9, 1.5, 9.5], [11, 1.5, 9.5], [12.6, 1.5, 9.5]]); b.grate('g1', [9, 2.0, 8.0], [0, 0, -1]); b.grate('g2', [12, 2.0, 9.5], [1, 0, 0]);
  b.air(22, 0, -10, 48, 14, 20, { wall: 'sky', ceil: 'sky', floor: 'snow' }, { sky: true, space: 'outdoor', density: 2 }); b.solid(22, 0, -10, 22.4, 5, 20, { wall: 'brick', floor: 'concrete_floor' }); b.opening(22.2, 0, 3.2, 'z', 1.2, 2.2, 0.5);
  b.lamp('fluoro', 3, 2.8, 4, { id: 'a' }); b.lamp('fluoro', 7, 2.8, 4, { id: 'b' }); b.lamp('fluoro', 14, 2.8, 3.2, { id: 'c', yaw: 90 }); b.lamp('fluoro', 20, 2.8, 3.2, { id: 'c2', yaw: 90 }); b.lamp('cage', 16, 2.8, 9, { id: 'd' }); b.lamp('flood', 22.4, 4, 3.2, { id: 'e', yaw: 90 });
  b.light({ id: 'moon', type: 'sun', pos: [0, 0, 0], dir: [-0.4, -0.8, 0.5], color: [0.5, 0.62, 0.9], power: 0.11, breakable: false });
  for (let i = 0; i < 3; i++) { b.prop('desk_set', 2 + i * 2.6, 0, 2, 0); b.prop('office_chair', 2 + i * 2.6, 0, 3, 180); } b.prop('filing_cabinet', 0.4, 0, 6, 90); b.prop('sofa', 5, 0, 7.4, 180); b.prop('crate_stack', 18.5, 0, 10.5, 0); b.stairs(13.2, 0, 10.8, 0, 1.2, 0.9, 1.6); b.prop('pine_tree', 30, 0, 0, 0); b.prop('pine_tree', 34, 0, 9, 40); b.prop('jeep', 28, 0, 8, 30);
  b.mark('start', 1.5, 0, 6.5, -60); b.mark('p1', 13, 0, 3.2, 90); b.mark('p2', 21, 0, 3.2, -90); b.mark('p3', 28, 0, 4, 0); b.mark('q1', 5, 0, 4.4, 0); b.mark('q2', 8, 0, 6, 0);
}
export function start(g: Game) {
  g.objective('a', 'Shoot things.'); g.npc({ id: 'w', name: 'Weiss', look: { outfit: 'office_guard', torch: true, weapon: 'p1' }, torch: true, route: [{ p: 'p1', wait: 2 }, { p: 'p2', wait: 2 }, { p: 'p3', wait: 3, pose: 'smoke' }] }); g.npc({ id: 'k', name: 'Kessler', look: { outfit: 'soldier', face: 2, weapon: 'akms' }, route: [{ p: 'q1', wait: 9, pose: 'stand', yaw: 0 }, { p: 'q2', wait: 3 }] }); g.lightSwitch('s1', [9.98, 1.3, 2.2], 'x');
}
export function* bot(g: Game, b: import('../bot').Bot): Generator<unknown, void, unknown> {
  g.objective('z', 'Bot done.'); yield* b.wait(1); yield* b.to([1.2, 0, 7], { mode: 'crouch' }); b.say('light ' + g.playerLight.toFixed(2));
  yield* b.shoot('k'); yield* b.wait(2); yield* b.go([9, 0, 7.2], { mode: 'walk' }); yield* b.use([9, 2, 8], () => g.level.grates[0].open); yield* b.climb([9, 1.5, 8.7]); b.say('in duct ' + g.player.pos.toArray().map((x) => x.toFixed(1))); yield* b.to([9, 1.5, 9.5], { mode: 'crouch' }); yield* b.to([11.4, 1.5, 9.5], { mode: 'crouch' });
  yield* b.use([12, 2, 9.5], () => g.level.grates[1].open); yield* b.to([13.6, 0, 9.4], { mode: 'crouch' }); yield* b.go([14.6, 0, 5.6], { mode: 'walk' }); b.say('at door'); yield* b.wait(() => { const w = g.get('w')!; return w.pos.x > 16 && w.pos.x < 20 && w.state.speed > 0.5 && Math.sin(w.yaw) < -0.8; });
  yield* b.go('p1', { mode: 'walk' }); yield* b.choke('w'); yield* b.drag('w', [14, 0, 7]); g.win('done');
}
