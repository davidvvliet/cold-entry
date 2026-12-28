/** Normal: one sentence at a time, for the way with the tape. It reads what is plugged and what is on, so it also fits when the player does it in another order. */
import type { Game } from '../../game';
import type { Rules } from './rules';
import { DS, D_LAND, DT_, K, P, R, S, T } from './plan';

export function guide(g: Game, r: Rules) {
  const tv = r.tv, s = tv.s, v = r.v, p = g.player.pos, inRoom = () => p.y > -0.3 && p.y < 2 && p.x > 6.4 && p.z < 4.6 && p.z > -6.4, archive = () => p.y > -0.3 && p.y < 2 && p.z > 6.4; let seen = false;
  g.guide(() => {
    const e = g.get('kubat')!, out = e.dead || (e.stop === 3 && e.pos.x > 7 && e.pos.z > 4.6) || (e.pos.x < 6.2 && e.d.route[e.stop]?.p === 'k_fuse'), home = !v.goal;
    if (!home) {
      if (p.y < D_LAND + 1) return null; if (p.y < R - 0.4) return p.x < -13.5 ? 'Up the outside stair to the restaurant and on to the platform.' : 'Up the cable riser, the shaft with the ladder: under the floor of the apparatus room, west side, then the ladder to the top.';
      if (p.y < P - 0.5 && p.x < -13.6) { /* from the stair nobody sees which side the sentry is on */ const z = g.get('zima'); if (z?.alive && z.mode === 'routine') { if (z.pos.x > 3 && z.pos.z > -11 && z.pos.z < 7) return 'The sentry is in the east now, where the rope hangs. Wait on the stair until he goes on.'; if (z.stop === 1 && z.pos.x < 8) return 'He has gone on to the south side. Up, and round by the north to the rope.'; if (z.stop === 3 && z.pos.z < -7) return 'He stands in the north with his glasses. Up, and round by the south to the rope.'; } }
      if (p.y < P - 0.5) return p.x < -13.6 ? 'Up the stair to the aerial platform. The sentry goes round; go behind him.' : 'The kitchen of the restaurant. The outside stair is in the west. The man in here walks along the windows.'; return 'The rope hangs from the davit, the small crane at the rail in the east.';
    }
    if (v.shot && !v.text) return p.y > S - 1 && p.y < R - 0.4 && p.x < -6.4 && p.z < 1.6 ? 'The red folder on his desk. His adjutant will come looking for him soon.' : 'The proclamation is on his desk. The door from the outside stair to his balcony is open now.';
    if (v.main && !v.reserve) return 'The main transmitter is tripping. Now the crystal of the reserve, the dark cabinet beside it.'; if (v.reserve && !v.main) return 'Now the cooling valve of the main transmitter, low on its back.';
    if (p.y < D_LAND + 1.5 && p.y < -2) return 'Up the stair at the east end of this landing, then the ladder into the cable floor.';
    if (v.tape) {
      if (s.vtr[2].air) return s.cords.TX !== 'V3' ? 'Patch bay: cord from recorder 3, plug it into the transmitter.' : 'The switch clock beside the patch bay: set recorder 3 to start at six.';
      if (inRoom()) return 'Put the rehearsal tape on recorder 3, the southern one.'; if (archive()) return 'The floor plate in the cage is bolted from this side. It leads back under the apparatus room.'; return out ? 'The engineer is out. Up into the apparatus room.' : (v.wallOff ?? 0) > g.time ? 'The monitors are dark. He will go to the fuses in the plant.' : 'He is back. The breaker of his monitor wall is under the floor, beside the grille in the south-east corner. Switch it off and he has to go to the fuses.';
    }
    if (archive()) return v.cage ? 'The rehearsal tape lies on the table in the cage.' : 'The cage is at the east end. Pick the lock.';
    const play = [0, 1, 2].find((i) => s.vtr[i].mode === 'play' && !(i === 0 && s.cords.D2 === 'V1') && tv.onAir(i).includes(3));
    if (play !== undefined) return 'The guards see an empty south corridor. The clock in that picture stands still, so be quick: out by the west door, then west along the south corridor to the door marked ARCHIV.';
    if (inRoom()) {
      const i = [1, 2, 0].find((k) => s.cords['I' + (k + 1)] === 'C3'); if (i === undefined) return s.hand === 'C3' ? 'Plug it into the input of recorder 2.' : 'Patch bay, the board full of cords on the west wall: take the cord from camera 3, the south corridor.';
      const m = s.vtr[i]; if (m.mode === 'rec') return m.frames.length < 24 ? 'It is recording. Ten seconds at least, and nobody may walk through the picture.' : 'That is enough. Stop recording.';
      if (m.frames.length < 20) return tv.seen[2].who.length ? 'Somebody is in the corridor. Wait until the picture is empty.' : `Press record on recorder ${i + 1} while the corridor is empty.`; if (m.mode === 'stop') return `Press play on recorder ${i + 1}.`; return s.hand === 'V' + (i + 1) ? 'Plug it into guard monitor 3.' : `Cord from recorder ${i + 1}, plug it into guard monitor 3.`;
    }
    if (p.y > K - 0.3 && p.y < T - 0.3) { if (s.cords.D2 === 'V1') seen = true; if (out) return 'He is outside. The grille in the south-east corner of the room opens from below.'; if (p.x > 6.7 && p.x < 8 && p.z > -2.5 && p.z < -0.9 && g.get('kubat')?.alive && !((v.wallOff ?? 0) > g.time)) return 'He looks down through this grille when he walks past. Watch him from the dark beside it.'; { const k = g.get('kubat'), at = k?.alive && k.mode === 'routine' && s.cords.D2 !== 'V1' ? k.d.route[k.stop]?.p : ''; /* first what it is all about, then the warning at the grille, and this one in the dark beside it, where he has time to read: it is shown once only */ if (at === 'k_vtr' && p.z < -2.5) return 'He is at recorder 1, taping the empty corridor. He will carry it to the patch bay in the west: there is a grille beside it too.'; } return (v.wallOff ?? 0) > g.time ? 'His monitors are dark. He will go to the fuses in the plant.' : seen ? 'He has put a tape of the empty corridor on the guards\' monitor. Wait until he is outside, or switch off his monitor wall: the breaker beside the grille in the south-east corner.' : 'East, under the apparatus room. Look up through the grille: the engineer wants to smoke, and there is a camera in his way.'; }
    { const h = g.get('straka'); if (h?.alive && p.y > S - 1.2 && p.x < -13.6) return p.y > R - 0.6 ? 'Down the outside stair, slowly. The general comes to his balcony to smoke.' : 'Wait below the rail, out of the light, until he stands at the balcony.'; if (h?.alive && p.y > R - 0.4 && p.y < P - 0.5) return 'The outside stair is in the west. It leads down past the general\'s balcony, and he comes out to smoke. The man in here walks along the windows.'; }
    if (p.y > DT_ - 0.2 && p.y < S - 0.4) return 'Above the corridor of the transmitters. The west grille leads down to it, the north one looks into the transmitter hall: stay back from it until the man there sits down and turns his back.';
    // one sentence for every floor, by the words on its doors
    const at = g.level.volAt(p.clone().setY(p.y + 0.5))?.o.name ?? '';
    if (at === 'riser') return 'The cable riser. The ladder leads from the cable floor past both floors up to the kitchen of the restaurant.';
    if (at === "general's room" && !v.text) return 'The general\'s room. The proclamation lies in the red folder on his desk.';
    if (v.text && !v.shot) return 'You have the proclamation. Now the general himself: he smokes on his balcony. The outside stair in the west leads down past it, from the restaurant.';
    if (at === 'transmitter hall') return 'The transmitter hall. The main transmitter has a cooling valve, low on its back. The dark cabinet beside it is the reserve, and it runs on a crystal. Both have to go.';
    if (at === 'plant') return 'The plant. The fuses are in here: when his monitors go dark, the engineer comes to look at them.';
    if (at === 'stair') return 'The stair. From below: the transmitters, the studio, the restaurant, and the aerial platform on top.';
    if (p.y > -0.3 && p.y < 2.6) return 'The floor of the transmitters. APARAT in the east is the apparatus room, ARCHIV in the south the archive, VYSILAC in the north the transmitter hall. Cameras watch those three corridors.';
    if (p.y > DS - 0.3 && p.y < R - 0.4) return 'You are above the studio floor. The grille in the west opens into the washroom.';
    if (p.y > S - 0.4 && p.y < DS - 0.3) return 'The studio floor. The general has the room marked REDITEL, in the west. STUDIO 2 is in the south, the guards sit in the north. Cameras watch the lobby and the south and west corridors.';
    if (p.y > P - 0.5) return 'The aerial platform. The rope in the east is the way out, when the work is done.';
    return null;
  });
}
