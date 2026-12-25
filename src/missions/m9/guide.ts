/** Normal: one sentence at a time, for the way below. It reads levers, gas and men, so it also fits when the player does it in another order. */
import type { Game } from '../../game';
import { BURN } from './gas';
import { A, B, C, CHARGES, D, H, K, S, U } from './plan';
import type { Rules } from './rules';

export function guide(g: Game, r: Rules) {
  const s = r.gas.s, p = g.player.pos, v = g.vars, at = (id: string) => { const n = g.get(id); return n?.alive ? r.gas.room(n.pos) : null; };
  g.guide(() => {
    if (r.ways.ride >= 0) return null; const live = (id: string) => s.live[id], left = CHARGES.filter((c) => live(c.id)).length, room = r.gas.room(p), here = r.gas.at(p);
    if (r.done) return 'Everything is done. The lifeboat lies on the east side of the weather deck.';
    if (p.y < S - 0.4) return 'Up the ladder on the leg of the landing.';
    if (p.y < A - 0.5) { if (live('bop')) return at('petrak') === 'moon' && g.get('petrak')!.pos.distanceTo(p) < 11 ? 'First charge: on the blowout preventer in the middle. Petrak walks the gallery above; go when he warms his hands in the north-east corner.' : 'First charge: on the blowout preventer, in the middle of the spider deck.'; return p.x > 20 ? 'The air trunk goes up into the fan room. Open the cover.' : 'East along the walkway to the air trunk.'; }
    // on the monkeyboard and the way down from it
    if (p.y > K - 1) return live('top') ? 'The charge is on the far side of the board.' : 'The escape line of the derrickman hangs at the east corner. It ends on the helideck.';
    if (p.y > D + 3 && p.x < 20) return 'Keep climbing. The wind pulls, but it does not throw you off.';
    if (room === 'supply' || (p.y > U - 0.3 && p.y < C - 0.4 && p.x > 27)) {
      if (!v.leads) { if (s.intake !== 'pits' || s.extract) return 'The duct is clean. Back down to the fan room: extract fan off, air intake from the mud pits.'; if (s.damper !== 'control') return 'The damper is in the duct ahead. Turn the air to the control room.'; return s.c.ctrl < BURN || at('maddern') === 'ctrl' || at('rask') === 'ctrl' ? 'Wait under the grille of the control room until the gas has driven them out.' : 'They are out. Up through the grille; the detonator is on the desk by the window.'; }
      if (!v.crew) { if (s.damper !== 'quarters') return 'Turn the damper back: now the air goes to the quarters.'; return at('dunne') === 'cine' ? 'East to the cinema grille. Wait until the gas has driven the guard out.' : 'The guard is out. Down into the cinema; take the chain off the steel door.'; } return 'Down out of the duct, the crew is on its way.';
    }
    if ((room === 'radio' || room === 'ctrl' || p.y > C - 0.4 && p.y < H - 0.5) && g.get('sorley')?.alive && g.door('d_terr').target > 0.5 && g.npcs.some((n) => n.dead && r.gas.room(n.pos) === 'radio')) return 'Shut the terrace door. Sorley passes it on his round and sees whoever lies behind it.';
    if (room === 'ctrl') return v.leads ? 'Back down through the floor grille into the duct.' : 'Pull the leads off the detonator on the desk.';
    if (room === 'cine') return v.crew ? 'After them, through the steel door.' : 'Take the chain off the steel door in the east wall.';
    if (p.y < B - 0.6) {
      if (live('mud')) return at('falk') === 'pump' ? 'Falk is in the pump room. Wait until his round takes him on.' : 'Second charge: on the mud pump. From the fan room west through the mud pits, then south.'; if (live('tank')) return at('falk') === 'gen' ? 'Falk is with the generators. Wait.' : 'Third charge: on the fuel tank in the generator room, through the south-east door of the pump room.';
      if (!v.leads || !v.crew) { if (s.extract) return 'Fan room, west wall: stop the extract fan. The gas will gather in the pits.'; if (s.intake !== 'pits') return 'Now the lever beside it: take the air from the mud pits. The fan will carry the gas upstairs.'; return 'The grille in the ceiling of the shaft beside the levers leads into the air duct.'; } return 'Up to the weather deck.';
    }
    if (p.y > H - 0.5) return 'Down the stair to the weather deck.';
    if (live('top') && v.leads && v.crew && g.get('holm')?.alive && p.x > 20.8 && p.x < 23.5 && p.z > 13.5 && p.z < 21 && p.y > B + 0.6) { const h = g.get('holm')!; return h.pos.x > 21.4 && h.pos.z < 11.5 ? 'Holm warms his hands in the doghouse. Now, over to the ladder.' : 'Stay low on the stair and watch Holm over the edge. He warms his hands in the doghouse from time to time.'; }
    if (live('top') && v.leads && v.crew) return p.y > D - 0.5 && p.y < D + 2 ? 'The derrick ladder is on the south side. Holm must not be looking.' : 'Last charge: high in the derrick. From the pipe deck up to the drill floor.';
    if (here >= BURN) return 'Your detector rattles. Do not fire here.'; if (left) return 'The charges: ' + CHARGES.filter((c) => live(c.id)).map((c) => c.name).join(', ') + '.'; return !v.leads ? 'The detonator is in the control room.' : 'The crew is in the cinema. The steel door on the east side is chained.';
  });
}
