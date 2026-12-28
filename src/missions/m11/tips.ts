/** The "Next" line of Normal, by the place he is in: the first line that fits wins. The texts are finished ones (docs/M11-CARGO.md); only what is true in the code stands here. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Air } from './air';
import type { End } from './end';
import { CALL, SPINE, TIRED, WINCH, inWell, phase, section } from './plan';

export function tips(g: Game, air: Air, end: End) {
  const c = air.c, v = g.vars as { callTip?: number; sickTip?: number; lakeTip?: number };
  /** Where he is, in the words of the tips. The crawl on top lies over the bay and counts as one of its halves, so it is asked for by height. */
  const place = () => { const p = g.player.pos, s = section(p); return inWell(p) || s === 'well' ? 'well' : s === 'cl' || s === 'cr' ? 'tunnel' : p.y > SPINE.y - 0.4 && p.x > SPINE.x0 - 0.05 ? 'over' : s === 'lock' ? 'stair' : s === 'top' ? 'deck' : p.y < -0.3 ? 'under' : s; };
  /* beside the call button for the first time: long enough to be read, and never again once it has rung */ const beside = () => { const p = g.player.pos; return p.y < -0.5 && Math.abs(p.z) < 0.6 && Math.abs(p.x - CALL[0]) < 2.2; };
  /* said once, so it keeps the side it had when it was said */ let where = ''; const side = () => { if (!where) { const d = g.cam.getWorldDirection(new THREE.Vector3()); where = (CALL[0] - g.player.pos.x) * d.x + (CALL[2] - g.player.pos.z) * d.z < 0 ? 'behind you' : 'before you'; } return where; };
  g.every(0.5, () => { if (!c.show && !c.out && beside()) v.callTip = (v.callTip ?? 0) + 0.5; });
  /* the hole across from the sick man, or his half of the bay when he comes on foot: said once, for ten seconds, and only while there is something to fear from him */ const sick = g.get('yelin')!, across = () => { const p = g.player.pos; return !sick.dead && !c.crew.asleep.includes('yelin') && ((Math.abs(p.x - 31.6) < 0.7 && Math.abs(p.z - 1.5) < 0.7) || (p.y > -0.2 && p.y < 1.5 && p.x > (c.md ? 23.6 : 22) && p.x < 32)); };
  /* what lies below, when the ramp has opened */ g.every(0.5, () => { if (c.rampDown && c.ramp > 0.7 && !c.out && g.player.pos.x > 33) v.lakeTip = (v.lakeTip ?? 0) + 0.5; });
  g.every(0.5, () => { if (!c.show && !c.out && across()) v.sickTip = (v.sickTip ?? 0) + 0.5; });
  const gone = () => {
    const at = place(), p = g.player.pos, lake = phase(c.fly) === 'lake', soon = c.left <= 0, S = soon ? 'She lands soon. ' : '', outer = p.z < 0 ? c.h.lo : c.h.ro;
    if (c.pack) return lake ? 'Jump while the white of the lake is below: over the end of the ramp.' : 'Forest below. Wait by the ramp until the lake comes round.';
    if (c.sand.at === 'aside') return S + 'Pull the sand back on to the rail, from the side of the yellow handle.';
    if (c.sand.at === 'home') return S + 'Push the sand forward, to where the crate stood. Then nobody sees a gap.';
    if (c.rampDown) return S + 'Ramp up: the yellow lever on the right wall, behind the rear door.';
    if (c.rd) return S + 'Shut the rear door: the yellow handle.';
    if (c.hatch) return S + 'Shut the hatch in the crawl under the rear door.';
    if (c.set.fore > 1 || c.set.aft > 1) return S + 'Pump air in with the green wheels until both halves stand at 2,400 m.';
    if (at !== 'well') return soon ? 'Into the well before she lands, and shut the hatch behind you.' : 'Back through the crawl to the wheel well.';
    return outer ? (soon ? 'Into the well before she lands, and shut the hatch behind you.' : 'Shut the hatch behind you, and wait.') : 'Sit still until the air inside is thick again and everybody is calm.';
  };
  /** The aft half is not up yet: how he gets to a wheel. */
  const up = () => {
    const at = place(), p = g.player.pos, first = c.show === 3, again = 'The engineer has thickened the air again. Open the red valve once more: next time they come sooner.';
    if (at === 'well') return first && p.z < 0 && !c.pack ? 'The low hatch with the red handle, beside your parachute, leads inside. Remember where the parachute hangs.' : 'The low hatch with the red handle leads inside: hold the key on it.';
    if (at === 'tunnel') return 'Thin air on one side, thick on the other. The key on the hatch before you evens it out.';
    /* he has heard the bell at the start: with the middle door up an open valve rings it again, and after a while somebody comes. So the door comes first */ if (!first && c.md && !c.theirs) {
      if (at === 'aft') return 'First the middle door down, or the bell rings again: pull the yellow handle under the lamp beside it. After that the red wheel by the REAR door, two turns.';
      if (at === 'under') return 'First the middle door down, or the bell rings again. RED TARPAULIN comes up just aft of it; the yellow handle under the lamp beside it.';
      if (at === 'fore') return 'Go aft through the middle door and let it down behind you, or the bell rings again: the yellow handle beside it.';
      if (at === 'over' && p.x >= WINCH[0] - 0.6) return 'First crank the middle door down with the drum, or the bell rings again. Then the red hand valve beside it, two turns.';
    }
    if (at === 'under') return first ? 'The red pipe leads aft to the valve. Go round the tank, and look out of the grille at its end.' : c.theirs ? again : 'Yellow plates say what is above each grille. VALVE comes up near the red wheel.';
    if (at === 'aft') return c.theirs ? again : c.md ? 'The red wheel beside the rear door lets the air out: two turns.' : 'The middle door is down, so the bell stays quiet. Now the red wheel beside the rear door: two turns.';
    if (at === 'fore') return c.md ? 'The wheel you need is aft, through the middle door and beside the rear door.' : c.pawl ? 'The catch on the drum holds the middle door. The drum is in the crawl over the bay.' : 'The yellow handle beside the middle door raises it, once both halves have the same air.';
    if (at === 'stair') return 'One door at a time: shut the one behind you, wait for the hiss to end, open the other.';
    if (at === 'deck') return 'The hatch at the aft end of the crew rest leads into the crawl over the bay.';
    if (at === 'over') return p.x < WINCH[0] - 0.6 ? (c.pack ? 'With the parachute on you do not fit over the wing.' : 'Go aft over the wing, flat on your belly. The drum and a red hand valve are behind it.') : 'The red hand valve by the drum lets air out of the aft half: two turns.';
    return 'The wheels stand on this side of the rear door too. The red one lets air out of the bay.';
  };
  /** Somebody has come over the bay: until he is up again nothing else is said. */
  const guest = () => { const o = c.crew.over; if (o && (o.at === 'ring' || o.at === 'crawl' || o.at === 'down')) return `${c.rdT > 0.3 ? 'Shut the rear door. ' : ''}Under a grille with you, and pull it shut: {use}. Or wait beside the rungs: he comes down with his back to the bay.`; if (o && (o.at === 'look' || o.at === 'up')) return g.player.pos.y < -0.3 ? 'He looks round, and then he climbs back up. Keep still until you hear the ladder go up.' : 'He is down here. Keep the crate between him and you, or be behind him.'; return null; };
  /** The aft half is open to the night, the crate still aboard: the work that comes next, said for where he is. */
  const work = () => {
    const at = place(), bay = at === 'fore' || at === 'aft' || at === 'tail', under = at === 'under', by = (b: string, u: string, far: string) => (bay ? b : under ? u : far);
    if (c.load.at === 'tail' && !c.load.to) return end.until() ? `Forest below. The lake comes in ${Math.ceil(end.until() / 10) * 10} seconds; the red lever on the right wall lets the crate go, only then.` : 'The lake. The red lever on the right wall lets the crate go: now.';
    if (c.rampDown && c.ramp < 1 && c.rd) return 'The ramp goes down.';
    if (at === 'over') return c.fuse ? 'The last grille aft has rungs under it, down to the rear door.' : 'The fuse of the ramp lamp hangs opposite the drum. Without it the engineer does not see the ramp.';
    if (c.load.chains) return by('Loosen the chains of the crate, at its end towards the red tarpaulin.', 'The grille marked RED TARPAULIN comes up beside the chains of the crate.', 'The crate waits in the aft half of the bay.');
    if (c.load.at === 'rail' && c.sand.at === 'home') return c.sand.chains ? by('The sand stands in the way of the crate. Pull its two pins: red ribbons, low on the side of the rear door\'s yellow handle.', 'The sand stands in the way. The grille marked VALVE comes up beside it.', 'The sand waits in the aft half of the bay.') : by('Push the sand aside: hold {use} at its side with the yellow handle, until it stands at the red wheel. It rolls on balls.', 'The sand stands in the way. The grille marked VALVE comes up beside it.', 'The sand waits in the aft half of the bay.');
    if (c.load.at === 'rail') return by('Take the crate aft: hold {use} and stay with it. From its front end you push, from its rear end you pull.', 'The crate is free. Climb out when nobody looks your way.', 'The crate waits in the aft half of the bay.');
    if (!c.rd) return c.aft < 7200 ? 'The rear door moves when the air aft is as thin as outside.' : bay ? 'Raise the rear door: the yellow handle.' : 'The rear door is ready. Its yellow handle is up in the bay.';
    if (!c.rampDown) return `The yellow lever on the right wall, behind the rear door, lowers the ramp. ${c.fuse ? 'Its lamp on the engineer\'s panel stays dark.' : 'A lamp tells the engineer, unless its fuse is out.'}`;
    if ((v.lakeTip ?? 0) < 14) return 'Look down over the ramp. Black is forest. The lake is the white plain in the hole in the clouds, and when it is below it grows light in the tail: only then the crate may go.';
    return 'Bring the crate on to the ramp: hold {use} at its rear end and pull, or push from the front.';
  };
  g.guide(() => {
    if (c.fall >= 0) return /* one short line: a long one lay over the foot of the dial, where the red mark is */ c.fall > 800 ? 'At 800 pull: {use}.' : 'Pull!';
    if (c.show === 1) return c.horn ? 'The bell: too little air to breathe. {inspect} shows the height on your wrist.' : 'The valve has stuck, and the air runs out. Watch Hadek.';
    if (c.show === 2) return 'The hose holds him. Stay down until he has gone forward.';
    if (c.out) return gone();
    { const o = guest(); if (o) return o; }
    if (!c.show && !g.vars.rangOnce && beside() && (v.callTip ?? 0) < 14) return `The button CREW CALL, ${side()} on the wall, rings at the forward station. Everybody in the bay goes forward to answer, and turns his back on you.`;
    if (!c.show && across() && (v.sickTip ?? 0) < 10) return 'Yelin sits by the rear door, airsick, his head down. A cough, and he looks up: be out of his sight by then.';
    if (c.set.aft < 2 && c.aft < TIRED) return up();
    if (c.set.aft === 2 && c.aft < 7000) return 'At 4,500 m they are only tired. One more turn of the red wheel, and each man here hangs on four metres of hose. It ends at a socket on the wall, and the tap under the socket shuts off his air.';
    return work();
  }, true);
  /** The last page: one thing to do otherwise. */
  g.advice = () => {
    const r = g.over?.reason ?? '', p = g.player.pos;
    if (/^Shot by/.test(r)) return p.y < -0.3 ? 'Once they have seen you in a hole, crawl on at once and come up somewhere else. They search where they lost you.' : c.crew.rang ? 'Climb out only when nobody looks your way, and be down again before they turn round.' : 'The button CREW CALL under the floor sends everybody in the bay forward for a while. Ring it first, then climb out.';
    if (/bottle was empty/.test(r)) return 'The small dial on your wrist is your air. A wall socket fills the bottle, as long as its half is below 3,500 m.';
    if (/forest under the clouds/.test(r)) return 'Let the crate go only while the white of the lake is below the ramp.';
    if (/left the lake/.test(r)) return 'Loosen the chains and the pins early, while the air is still thick. Then only the doors and the ramp are left.';
    if (/landed at Skarvoy/.test(r)) return 'When the crate is gone, be in the wheel well before she lands, or jump with the parachute over the lake.';
    if (/You pulled at|did not pull/.test(r)) return 'Pull at 800 m on the big dial, no sooner and no later.';
    if (/no ice under you/.test(r)) return 'Jump while the white of the lake is below the ramp.';
    if (/who fly her/.test(r)) return 'The three on the flight deck keep her in the air. Leave them alone.';
    return null;
  };
}
