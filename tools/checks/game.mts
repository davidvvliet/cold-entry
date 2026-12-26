// The checks that need the men and the moving doors. Started by run.mts through tools/sim.ts.
import type { Game } from '../../src/game'; import islands from './islands.mts'; import doors from './doors.mts';
export default (g: Game) => 'FINDS ' + JSON.stringify([...islands(g), ...doors(g)]);
