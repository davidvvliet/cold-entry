/** Normal: one sentence at a time, for the way with the tenor's pistol. */
import type { Game } from '../../game';
import type { Rules } from './rules';
import { NEAR, type Foreman } from './foreman';
import { CUE, S, clock } from './plan';

export function guide(g: Game, r: Rules) {
  const v = r.v, p = g.player.pos, w = r.rule; g.guide(() => {
    const t = g.time, a = w.area(), on = w.s.on;
    if (r.done) return on === 'domino' && t > CUE.shot && t < CUE.calls ? `The chorus takes its bows in front of the curtain at ${clock(CUE.curtain)}. Go with them, or down to the gondola.` : 'Out: down the back stair to the water gate, and into the gondola. Hold {walk} and walk.';
    if (on === 'kit' && p.z < -24.2) return 'The boatmen\'s door beside the water gate is not locked. Inside, stay behind the crates.'; if (on === 'kit') return p.y < S - 0.5 && p.z < -13 ? 'Overalls hang beside the lockers on the west wall. Wait until the guard looks at the canal, then change.' : 'In black you belong nowhere in this house. Overalls hang beside the lockers at the water gate, tails in the band room under the stage, cloaks in the wardrobe above the water gate.';
    const f = g.vars.foreman as Foreman | undefined; if (f && (a === 'arms store' || a === 'trap room') && (f.s === 'down' || f.s === 'stop' || f.s === 'here' || (f.s === 'call' && f.said))) return NEAR;
    if (v.live && !v.list && t < CUE.shot - 130) return on === 'waiter' ? (a === 'pantry' ? 'Through the foyer to the cloakroom at its east end. The cloakroom girl steps out for half a minute now and then; his coat hangs at the back.' : 'His overcoat hangs at the back of the cloakroom, at the east end of the foyer. Wait until the cloakroom girl steps out.') : `The tenor fires at ${clock(CUE.shot)}. Wait on the stool in the west gallery, up the back stair. Or first his list: a drain south of the band room leads to the pantry and the waiters\' jackets.`;
    if (v.live && t < CUE.shot && a === 'flies' && p.x < -9.5) return `At ${clock(CUE.shot)} the tenor fires at the throne. ${v.glasses ? 'Hold {ads} with empty hands to look through the glasses.' : 'The flyman\'s opera glasses hang on the rail beside the stool.'} Afterwards: down the back stair to the water gate, and into the gondola.`; if (v.live) return t < CUE.shot ? (on === 'stagehand' ? `At ${clock(CUE.shot)} the tenor fires. Watch it from the west gallery, up the back stair: from the rail one looks down on the throne. Then down the same stair to the gondola.` : `At ${clock(CUE.shot)} the tenor fires. Get back into the overall and watch from the west gallery.`) : 'The shot did not kill him. The trap takes him down under the stage; look there.';
    if (t > CUE.trap && v.served === undefined) return 'He sat on the throne and is still alive. The trap takes him down under the stage, and from there he goes to his boat at the water gate.';
    if (on === 'stagehand') {
      if (!v.score && t < CUE.check) return (a === 'water gate' ? 'The back stair is behind the door in the south-west corner. ' : '') + 'On the west side of the stage stands the stage manager\'s desk. Her book tells you when everything happens.';
      if (t < CUE.check) return a === 'arms store' ? 'The blanks for the tenor\'s pistol lie on the bench. Put your own rounds among them.' : 'The tenor shoots the guest of honour with blanks. They lie under the stage, on the east side: down the back stair, through the trap room. Keep away from the foreman with the hat.';
      if (t < CUE.zen) return `The prop master, Zen, is loading the pistol now. At ${clock(CUE.zen)} he goes to smoke; then it lies alone on the prop table, east side of the stage.`;
      if (t < CUE.take) return 'The prop master is smoking in the dock, north of the stage. The pistol lies on the prop table, east side of the stage. Load it with your own rounds.'; return 'The tenor has the pistol. Over the throne hangs a gilded sun; its line is made fast in the west gallery, up the back stair.';
    }
    if (on === 'waiter') return v.served !== undefined ? 'He has his glass. Out of the box now, at a walk. It takes three quarters of a minute.' : v.dosed ? (v.tray ? 'Bring him the glass.' : 'Take the tray.') : 'The tray stands in the serving room, up the waiters\' stair. Put your drops in a glass.'; if (on === 'domino' && t < CUE.change) return 'As a guest you may go to foyer, salon and boxes. Backstage you need an overall.'; return null;
  });
}
