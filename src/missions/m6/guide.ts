/** Normal: one next step at a time, and the tunnels counted down in words while he is outside. */
import type { Game } from '../../game';
import { BORDER, PART, RAMPS, X, clock, where } from './plan';
import type { People } from './people';
import type { Vars } from './rules';
import { World } from './world';

/** what he stands on or in, as the briefing calls it */ const NAME = ['the mail van', 'the mail coach', 'the first sleeping car', 'the second sleeping car', 'the kitchen coach', 'the dining car', 'the guards\' coach', 'Rehm\'s coach'];
/** where men sit under the roof who hear crouched steps on it and come to look: Kolb, Dressler, Fink */ const EARS = [5, 6];
export function guide(g: Game, w: World, pp: People) {
  if (!g.skill.easy) return; const v = g.vars as unknown as Vars, p = g.player.pos, hm = (t: number) => clock(t + w.late);
  const say = (text: string) => { g.lastNote = { text, at: g.time }; };
  g.guide(() => {
    const { i, u, gap } = where(p.x), t = w.time(), out = w.outside(p), high = p.y > 1.8, ramp = RAMPS.find((r) => r.at + r.dur - 8 > t && r.at < BORDER), supper = pp.part === 'supper';
    if (w.loose) {
      if (v.mine) return 'You have it. Out by the bath window or the tail platform, when Kolb\'s torch is on the other side, and step off into the snow.';
      if (w.v > 0.05) return 'The coach is rolling out. Stay in the pocket, lie low, and wait until it stands. Then listen where Kolb goes.';
      return i === 7 && !out ? 'The case is chained to the bed in the middle of the coach. The small key is on the night table. Go while Rehm stands at the open end.' : 'Kolb has climbed down and walks round the coach with his torch. When he is on the far side, go along the footboard and in at the first window.';
    }
    if (v.missed && !v.walked) return v.mine ? 'They search from the tail to the engine. Be in the pocket on the side where the canvas has no flap, or behind a bolted door, until they are past you. Behind them it is empty.' : 'They are searching the train. Stay out of their way until they have passed.';
    if (v.mine) {
      if (!ramp) return null; if (w.v < 9 && !w.bore) return out ? 'She is climbing at walking pace. Look out over the snow and jump.' : 'She is climbing at walking pace. Outside, now, and jump.';
      return `She climbs at ${hm(ramp.at)}, at walking pace. ${i === 7 ? 'Be on the platform at the tail by then, or pull the red brake valve there: she slows down at once, and Kolb comes.' : 'Be in the pocket between two coaches by then, on the outside step.'} In a tunnel stay close in.`;
    }
    if (i === 0 && !gap && !out) {
      const bm = g.get('toller'); if (u < 9.3 && bm?.alive && bm.mode === 'routine' && (bm.stop === 3 || bm.stop === 4)) return 'The baggage master comes through the hold with his torch. Crouch behind the crates by the window and keep still until he has gone back.';
      if (u < 9.3 && t < 45) return 'The baggage master has just sat down. Go crouched through the grey door and past behind his back. Or watch the lantern outside this window first: a tunnel is near.';
      if (v.twin === 'hold' && u < 5) return 'An empty case like Rehm\'s stands on the floor a few steps further along this wall. Take it with you.';
      return u < 9.3 ? 'The baggage master has the office behind the grey door. When he sits at his desk, go past behind his back.' : u < 12.7 ? 'Past behind his back, crouched, and through the next door.' : 'Out of the van by the door with the frosted glass, at the end.';
    }
    if (i < 5 || (i === 5 && !gap)) {
      if (gap && !out) return i === 0 ? 'The mail coach is bolted. Undo the canvas at knee height, on the right, and crawl out. The ladder is beside you.' : i >= 4 && supper ? null : 'Undo the canvas at knee height, crawl out, and climb the ladder beside you.';
      if (out && !high) return 'Up the ladder, and lie low on the bellows between the coaches. There a tunnel passes over you.';
      if (out && gap) return w.bore || w.until(p.x) < 17 ? 'Stay down on the bellows until this tunnel is behind you.' : `The line is clear. Towards the tail, over the roof of ${NAME[i + 1]}, crouched${EARS.includes(i + 1) ? ' and with {walk} held: they hear steps' : ''}. Then down on the bellows behind it.`;
      if (out && high) return `This is the roof of ${NAME[i]}. On towards the tail${EARS.includes(i) ? ' with {walk} held' : ''}, to the bellows behind it.`; if (out) return 'On, to the bellows behind this coach.';
      if (i === 5) return supper ? 'The case stands in the cloakroom at the tail end of this coach. When the waiter leaves their table, Kolb gets up and looks round. Go when he sits again, with his back to it.' : 'Rehm has gone to his own coach, the last one. On over the roofs.';
      return i === 2 ? 'People sleep here, one of them stands smoking. The compartments are open. On towards the tail, or up over the roof.' : i === 3 ? 'The steward sees the whole corridor from his seat. A bell from one of his empty compartments fetches him. Or go over the roof.' : 'On towards the tail.';
    }
    if (i === 5) { // the gap between the dining car and the guards
      if (supper && v.twin === 'mine') return out && high ? 'Down the ladder on the left side, facing the tail. The canvas has a flap there. Behind it is the door of the dining car.' : out ? 'Undo the flap and look in. When the gangway is empty and Dressler is behind his closed door, go in and turn to the dining car.' : 'Into the dining car while Kolb sits. The cloakroom is the sliding door on the left. Leave your case and take his.';
      return out && high ? 'One more roof: the guards\' coach. They hear steps up there. Go when a tunnel has just ended and they are at rest, and stop on the bellows behind it.' : 'Back up to the bellows. Rehm\'s coach is the last one.';
    }
    if (i === 6 && !gap) return out ? (high ? 'This is the roof of the guards\' coach. On with {walk} held, to the bellows behind it. The coach after that is Rehm\'s.' : 'On, to the bellows behind this coach.') : p.y > 1.8 ? 'Dressler and Fink are below you. Crawl with {walk} held, and the tin keeps quiet. The last grille lets you down behind them. Fink turns round just before it: let him go back first.' : 'The guards\' coach. An air duct runs over the corridor, from the grille above this door to the one at the other end. Or outside, over the roof.';
    const corner = i === 7 && !gap && !out && u > 7.4 && u < 8.65 && p.z < 0.3 && p.z > PART, niche = corner && u > 7.95 /* the cloth hangs at 7.97 */;
    if (i === 7 && !gap && !out && pp.part !== 'bed') return !supper ? (niche ? 'Stay behind the curtain, crouched. Kolb goes through the rooms first. Whatever he does, do not move.' : corner ? 'Further in, until the cloth hangs before your face.' : 'They are coming home. Behind the curtain at the foot of the bedroom, now.') : u < 3.7 ? 'Nobody is at home. Go through to the bedroom, the next door towards the tail, and shut the doors behind you.'
      : v.ring ? (niche ? 'They are at supper until ten to two. Or bring them home now: a telephone stands on the desk in the next room, and it rings in the dining car.' : 'The ring will come away later. The telephone on the desk in the next room calls them home. Lift it, then go behind the curtain in the corner of the bedroom.') : 'His case is chained to the bed at night. Loosen the ring under the bed now, while nobody hears it.';
    if (niche && !w.loose) return pp.lying ? 'He is asleep. Wait until Kolb has looked in and gone back to the front end. Then take the case from under the bed.' : 'He is going to bed. Not yet.';
    if (pp.part !== 'bed') {
      if (supper && out && high) return `${gap ? 'The next coach' : 'This coach'} is Rehm's, the last one, and empty: he is at supper. ${gap ? 'Down' : 'Go back to the bellows in front of it and down'} the ladder on the right, facing the tail.`;
      if (supper && out && !gap && u > 13.2) return 'Rehm\'s coach, and nobody is at home. This door is locked. The window at its other end stands open: along the footboard, on the right, facing the tail.';
      if (supper && out && p.z < 0) return 'Rehm\'s coach is empty, he is at supper. The window that stands open is on the other side of it, the right one, facing the tail.';
      return supper ? out || gap ? 'Rehm\'s coach is empty, he is at supper. Along the footboard to its first window, which stands open. Inside: the ring under his bed, then the telephone on his desk.' : 'Rehm is still at supper, and his case with him, in the cloakroom of the dining car.' : 'He is on his way to bed. Wait in the pocket until his lamp is out.';
    }
    if (gap) return high ? 'Down the ladder on the right, facing the tail. Then along the footboard to the first window of the last coach.' : w.bore || w.until(X(7, 1)) < 16 ? 'A tunnel is near. Stay in the pocket, close in, until it is past.' : 'Along the footboard now, to the first window. It stands open: climb in.';
    if (out) return u > 13.4 ? 'The door is locked from inside. A square key opens it, or force, in a tunnel.' : 'The first window is open. Climb in.';
    if (u < 3.8 && p.z > -0.4) return 'The bath. Kolb smokes at the front end and looks in on Rehm now and then. When he has gone back to his place, the bedroom is the next door towards the tail.';
    if (v.ring && v.chain === 'on') return 'The ring is loose. Lift the chain out, it makes no noise now.'; if (!v.chainkey) return 'The case is chained to the bed frame. The small key lies on the night table.'; return v.chain === 'on' ? 'Unlock the chain. In a tunnel nobody hears it fall. Without one, lay it down link by link.' : v.chain === 'open' ? 'Listen to his breath. While he breathes out, lay one link down. When he is still, wait.' : 'Take the case.';
  });
  // counted down, only while it matters: he is out there and not lying safe
  let told = 0; g.every(0.25, () => {
    if (g.over || w.loose || w.bore || !w.outside(p)) { told = 0; return; } const s = w.until(p.x), safe = World.safe(p, 0.92), { gap } = where(p.x), step = s < 6 ? 3 : s < 13 ? 2 : s < 25 ? 1 : 0; if (step <= told) { if (step === 0) told = 0; return; } told = step; if (safe && step < 2) return;
    const n = ['', 'Twenty-five seconds', 'Twelve seconds', 'Five seconds'][step]; say(safe ? (gap && p.y > 1.8 ? `${n} to the tunnel. Lie still.` : `${n} to the tunnel. You are safe here.`) : p.y > 1.8 ? `${n} to the tunnel. Down onto the bellows between two coaches.` : `${n} to the tunnel. Off the footboard, into the pocket.`);
  });
}
