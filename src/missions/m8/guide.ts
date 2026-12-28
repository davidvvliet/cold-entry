/** Normal: one sentence at a time. It reads the water, not a script, so it also fits when things are done in another order. */
import type { Game } from '../../game';
import { LAKE_HIGH, inLake, inWorks, type Mark } from './plan';
import type { Water } from './water';
import type { People } from './people';

export function guide(g: Game, w: Water, pp: People) {
  const v = g.vars, p = g.player.pos, /** Cano's lamp goes away from the gatehouse */ road = () => { const c = g.get('cano')!; return c.dead || c.mode !== 'routine' || c.stop === 2 && c.pos.x < -4; };
  g.guide(() => {
    const goal = v.goal as Mark, y = v.level as number, inside = inWorks(p.x, p.y + 0.3, p.z), shaft = inside && p.x > 8.5 && p.z < -0.5, moving = w.rate !== 0, all = v.open0 && v.open1 && v.open2;
    if (w.under && (v.air as number) < 14) return 'Up. Stand straight and the water lifts you.';
    if (!v.out) {
      if (goal >= 7) return 'The cells are filling. Turn a wheel and bring the water down.';
      if (!inside) return goal === 3 ? 'The hut by the river has a wheel for the drain. Its door is on the north side. The water has to go down from 3 to 0.' : moving || y > 0.35 /* the wheel is turned, and the water only begins to move */ ? 'The gallery is running dry. Wait for the flap on the outfall to rise.' : 'Through the round flap into the drain gallery.';
      if (goal === 0) { if (all) return 'They are on their way out. To the shaft at the east end of the gallery, and wait at the wheel until all five are in the open.'; return p.y < 1.6 && !(p.z > 5 && p.x > -12 && p.x < 10.4) /* the turbine pit lies as deep */ ? 'North, then west along the gallery, and up the stairs to the cells. A man with a torch comes to look at the valve at the corner. The two niches before it are dark; the one after it he passes.' : !(p.x < -12.5 && p.y < 4.6) ? 'The cells lie below the turbine hall. The stairwell at its west end leads down to them.' : g.get('baltar')!.dead ? 'Now the three bolts.' : 'One warder. He warms his hands at the stove, with his back to the door.'; }
      return 'The water keeps the cell doors shut. It has to go down to 0: a drain wheel, at the foot of the shaft or in the hut by the river.';
    }
    if (!g.isDone('kill')) {
      if (inLake(p.x, p.y, p.z) || p.y > 11.5) { if (p.x > 8 && p.z > -3.1 && p.z < 3.1) return v.caught ? 'The lake has him. Through the window: his light, at the wall of the church.' : v.lakeGoal !== LAKE_HIGH ? 'The lake goes down, and he walks to the old church with a light. When the light is inside its walls, close the bottom outlet: the lake comes back.' : road() ? 'The villa is at the west end of the crest. The steps beside the gatehouse lead down into the lake. Swim, and nobody on the road sees me.' : 'A man with a lamp walks the road outside the west door. Wait in here until he goes away to the west.'; if (v.lakeGoal !== LAKE_HIGH) return 'He has gone down to the old church, where the lake was.'; return pp.lujan.dead ? 'He sits in the salon and comes out to the veranda to smoke.' : pp.obando.stop === 1 /* he stands at the rail, or is on his way to it */ ? 'He is out on the veranda, alone, and looks over the lake. Dive on the way there. The broad steps in the west lead from the lake to his chair.' : 'He comes out to the veranda to smoke, alone, behind the cane blinds. Now he is inside: swim over and wait for him in the dark water before the veranda.'; }
      if (goal === 0) return shaft || p.x > 6 && p.y < 1 ? 'The wheel here fills the shaft to 3. Then into the shaft and let the water lift me.' : 'East along the gallery to the foot of the shaft.';
      if (goal === 3) { if (shaft) return moving ? 'Float.' : 'A grille in the south wall, just above the water. It leads into the lower valve room.'; return p.y > 3.6 && p.x > 4 && p.x < 8.2 && p.z < 4.7 ? 'This wheel fills to 7 and drowns the generator. The room fills too: back through the crawlway into the shaft, and up.' : p.y > 2.8 && p.x > 8.2 && p.z < 4.7 /* he lies in it */ ? 'A grille in the south wall, just above the water. It leads into the lower valve room.' : 'Up the shaft to the crawlway at 3 metres.'; }
      if (goal === 7) { if (shaft) return moving ? 'Float.' : 'The grille to the middle gallery is in the south wall, a metre above the water.'; return p.y > 7.5 ? 'The upper valve room: west of the shaft, the first door on the south side. Its wheel fills to 11.' : 'To the shaft, and up with the water.'; }
      return shaft ? (moving ? 'Float.' : 'The grille over my head is the floor of the gatehouse.') : 'Back to the shaft. It lifts me to the gatehouse.';
    }
    if (!v.gates) return p.x > 8 && p.y > 11.5 ? ((v.lake as number) < 9 ? 'Close the bottom outlet first. The gates need a full lake.' : 'The eastern hoist opens the gates.') : 'Back to the gatehouse at the east end of the crest. The levers for the gates are in there.';
    return 'East door, down the stairs, into the launch.';
  });
}
