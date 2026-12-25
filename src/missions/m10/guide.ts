/** Normal: one sentence at a time, for the way with the tenor's pistol. */
import type { Game } from '../../game';
import type { Rules } from './rules';
import { CUE, S, clock } from './plan';

export function guide(g: Game, r: Rules) {
  const v = r.v, p = g.player.pos, w = r.rule; g.guide(() => {
    const t = g.time, a = w.area(), on = w.s.on;
    if (r.done) return on === 'domino' && t > CUE.shot && t < CUE.calls ? `The chorus takes its bows in front of the curtain at ${clock(CUE.curtain)}. Go with them, or down to the gondola.` : 'Out: down the back stair to the water gate, and into the gondola. Walk.';
    if (on === 'kit' && p.z < -24.2) return 'The boatmen\'s door beside the water gate is not locked. Inside, stay behind the crates.'; if (on === 'kit') return p.y < S - 0.5 && p.z < -13 ? 'The lockers on the west wall hold overalls. Wait until the guard looks at the canal, then change.' : 'In black you belong nowhere in this house. Find clothes.';
    if (v.live) return t < CUE.shot ? `Nothing more to do until ${clock(CUE.shot)}, when the tenor fires. Take a cloak and mask from the wardrobe, over the water gate, or be near the gondola. On a chair (water gate, wardrobe, band room) time passes quickly.` : 'The shot did not kill him. The trap takes him down under the stage; look there.';
    if (on === 'stagehand') {
      if (!v.score && t < CUE.check) return 'On the stage, west side, stands the stage manager\'s desk. Her book tells you when everything happens. Up the back stair, or through the dock.';
      if (t < CUE.check) return a === 'arms store' ? 'The blanks for the tenor\'s pistol lie on the bench. Put your own rounds among them.' : 'The tenor shoots the guest of honour in the masked ball, with blanks. They are kept under the stage, east side. Down the back stair and through the trap room. Keep away from the foreman with the hat.';
      if (t < CUE.zen) return `Zen is loading the pistol now. At ${clock(CUE.zen)} he goes to smoke; then it lies alone on the prop table, east side of the stage.`;
      if (t < CUE.take) return 'Zen is smoking in the dock. The pistol lies on the prop table, east side of the stage. Load it with your own rounds.'; return 'The tenor has the pistol. Over the throne hangs a gilded sun; its line is made fast in the west gallery, up the back stair.';
    }
    if (on === 'waiter') return v.served !== undefined ? 'He has his glass. Out of the box now, at a walk. It takes three quarters of a minute.' : v.dosed ? (v.tray ? 'Bring him the glass.' : 'Take the tray.') : 'The tray stands in the serving room, up the waiters\' stair. Put the drops in a glass.'; if (on === 'domino' && t < CUE.change) return 'As a guest you may go to foyer, salon and boxes. Backstage you need an overall.'; return null;
  });
}
