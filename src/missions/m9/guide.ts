/** Normal: one sentence at a time, for the way below. It reads levers, gas and men, so it also fits when the player does it in another order. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { BURN } from './gas';
import { A, B, C, D, H, K, S, U, type Room } from './plan';
import type { Rules } from './rules';

/** On the machine deck: the way to the pump and to the tank, from the room he stands in. */
const mudWay = (room: Room | null, x: number) => 'Second charge: on the mud pump' + (room === 'pump' ? ', the one nearer to the corridor door, on its south side.' : room === 'cora' ? (x > 28 ? '. West along the corridor, the first door on the north side.' : x > 18 ? '. East along the corridor, the next door on the north side.' : '. East along the corridor, third door on the north side.') : room === 'moon' ? '. South into the corridor, then east: the next door on the north side.' : room === 'gen' ? ', in the room next door, to the west.' : room === 'shake' ? '. East through the mud pits, then south.' : room === 'pits' ? ', through the door in the south wall.' : '. From the fan room west through the mud pits, then south.');
const tankWay = (room: Room | null) => 'Third charge: on the fuel tank' + (room === 'gen' ? ', at the east wall of this room.' : room === 'pump' ? ' in the generator room, through the south-east door of the pump room.' : room === 'cora' ? ' in the generator room. East along the corridor, last door on the north side.' : room === 'moon' ? ' in the generator room. South into the corridor, then east to the last door on the north side.' : ' in the generator room. Through the mud pits and the pump room, and out by its south-east door.');

export function guide(g: Game, r: Rules) {
  const s = r.gas.s, p = g.player.pos, v = g.vars, at = (id: string) => { const n = g.get(id); return n?.alive ? r.gas.room(n.pos) : null; };
  g.guide(() => {
    if (r.ways.ride >= 0) return null; const live = (id: string) => s.live[id], room = r.gas.room(p), here = r.gas.at(p);
    if (r.done) return 'Everything is done. The lifeboat lies on the east side of the weather deck.';
    if (p.y < S - 0.4) return 'Up the ladder on the leg of the landing.';
    // the alarm is on and the man is at the box: below decks nobody looks into the air duct, and the open deck is death
    if (r.armed && !v.leads && g.get('maddern')?.alive) {
      if (room === 'supply' || (p.y > U - 0.3 && p.y < C - 0.4 && p.x > 27)) return 'Along the duct to the grille in the floor of the control room. Maddern is standing at the box.';
      if (p.y < B - 0.6) return 'Not over the open deck, they are all awake. Fan room, the shaft behind the low grille in the south wall, then the duct: it ends in the floor under the box.';
      if (p.y > K - 1) return 'The escape line at the south-east corner, down to the helideck. From there the terrace door is close to the box.';
      if (p.y > D - 0.5 && p.x < 25) return p.y > D + 2 ? 'On the ladder everybody can see you.' : 'They are all coming up to the drill floor. Out of their sight first.'; /* no way from here to the box has been proven: so none is named */
      return p.y > C - 0.4 && p.y < H - 0.5 ? 'The box, on the desk by the window. Now.' : 'The control room: up the stair in the quarters, or by the terrace door. Maddern is going to the box.';
    }
    if (p.y < A - 0.5) { if (live('bop')) return at('petrak') === 'moon' && g.get('petrak')!.pos.distanceTo(p) < 11 ? 'First charge: on the blowout preventer, the red and yellow tower in the middle. The guard Petrak walks the gallery above; go when he warms his hands in the north-east corner.' : 'First charge: on the blowout preventer, the red and yellow tower in the middle of the spider deck.'; return p.x > 20 ? 'The air trunk goes up into the fan room. Open the grille.' : 'East along the walkway to the air trunk.'; }
    // on the monkeyboard and the way down from it
    if (p.y > K - 1) return live('top') ? 'The charge hangs at the north edge of the board, over the hole.' : 'The escape line of the derrickman hangs at the south-east corner. It ends on the helideck.';
    if (p.y > D + 3 && p.x < 20) return 'Keep climbing. The wind pulls, but it does not throw you off.';
    if (room === 'supply' || (p.y > U - 0.3 && p.y < C - 0.4 && p.x > 27)) {
      if (!v.leads) { if (s.intake !== 'pits' || s.extract) return 'The duct is clean. Back down to the fan room: extract fan off, air intake from the mud pits.'; if (s.damper !== 'control') return 'The damper is in the duct, west of the shaft. Turn the air to the control room.'; return s.c.ctrl < BURN || at('maddern') === 'ctrl' || at('rask') === 'ctrl' ? 'Wait under the grille of the control room until the gas has driven them out.' : 'They are out. Up through the grille; the detonator is on the desk by the window.'; }
      if (!v.crew) { if (s.damper !== 'quarters') return 'Turn the damper back: now the air goes to the quarters.'; return at('dunne') === 'cine' ? 'East to the cinema grille. Wait until the gas has driven the guard out.' : 'The guard is out. Down into the cinema; take the chain off the steel door.'; } return 'Down out of the duct, the crew is on its way.';
    }
    if ((room === 'radio' || room === 'ctrl' || p.y > C - 0.4 && p.y < H - 0.5) && g.get('sorley')?.alive && g.door('d_terr').target > 0.5 && g.npcs.some((n) => n.dead && r.gas.room(n.pos) === 'radio')) return 'Shut the terrace door. The guard Sorley passes it on his round and sees whoever lies behind it.';
    if (room === 'ctrl') return v.leads ? 'Back down through the floor grille into the duct.' : 'Pull the leads off the detonator on the desk.';
    if (room === 'cine' && g.get('sorley')?.alive) { const d = g.npcs.find((n) => n.dead && !n.hidden && r.gas.room(n.pos) === 'cine'); if (d && [[31.4, 3.6], [31.5, 4.2]].some(([x, z]) => g.level.physics.clear('sight', new THREE.Vector3(x, B + 1.62, z), d.model.chestPos(new THREE.Vector3())))) return 'He lies in sight of the door. Drag him to the wall beside it, or the next man who looks in will shout.'; }
    if (room === 'cine') return v.crew ? 'After them, through the steel door.' : 'Take the chain off the steel door in the east wall.';
    if (p.y < B - 0.6) {
      if (live('mud')) return at('falk') === 'pump' ? 'The guard Falk is in the pump room. Wait until his round takes him on.' : mudWay(room, p.x); if (live('tank')) return at('falk') === 'gen' ? 'The guard Falk is with the generators. Wait.' : tankWay(room);
      if (!v.leads || !v.crew) { if (s.extract) return 'Fan room, west wall: stop the extract fan. The gas will gather in the pits.'; if (s.intake !== 'pits') return 'Now the lever south of it: take the air from the mud pits. The fan will carry the gas upstairs.'; return 'The low grille in the south wall opens into a shaft. Its ladder leads up into the air duct.'; } return 'Up to the weather deck.';
    }
    if (p.y > H - 0.5) return 'Down the stair to the weather deck.';
    if (v.edge && p.y > B - 0.3 && p.y < C - 0.4 && p.z > 20.2 && p.x > 2 && p.x < 27) return 'Boots on the grating overhead: the guard Holm looks down on the pipe deck. Close to the wall or under the pipe slide until he has gone.';
    if (live('top') && v.leads && v.crew && g.get('holm')?.alive && p.x > 20.8 && p.x < 23.5 && p.z > 13.5 && p.z < 21 && p.y > B + 0.6) { const h = g.get('holm')!; return h.pos.x > 21.4 && h.pos.z < 11.5 ? 'Holm warms his hands in the doghouse, the driller\'s cabin. Now, over to the derrick ladder.' : p.y < B + 2.05 ? 'Higher, until you just look over the edge. The lower steps can be seen from the pipe deck, and a guard passes there.' : 'Stay low on the stair and watch the guard Holm over the edge. He warms his hands in the doghouse, the driller\'s cabin, from time to time.'; }
    if (live('top') && v.leads && v.crew) return p.y > D - 0.5 && p.y < D + 2 ? 'The derrick ladder is on the south side. The guard Holm must not be looking.' : 'Last charge: high in the derrick. From the pipe deck up to the drill floor.';
    if (here >= BURN) return 'Your detector rattles. Do not fire here.';
    // from the weather deck and above: which deck, and by which stair
    if (live('bop')) return 'First charge: on the blowout preventer, two decks below the weather deck. The ladder on the west side goes down to the spider deck.';
    if (live('mud') || live('tank')) return (live('mud') ? 'Second charge: on the mud pump' : 'Third charge: on the fuel tank in the generator room') + ', on the machine deck, one below the weather deck. Down the stair in the small house in the west, then east along the corridor: ' + (live('mud') ? 'third' : 'last') + ' door on the north side.';
    return !v.leads ? 'The detonator is in the control room, above the quarters in the east. The quiet way is through the air duct, from the fan room on the machine deck. The other is the stair in the quarters.' : 'The crew is in the cinema, in the north-east of the quarters. Its steel door, on the side of the lifeboat, is chained.';
  });
}
