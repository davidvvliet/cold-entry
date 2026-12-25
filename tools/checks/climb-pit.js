// npx tsx tools/sim.ts m10_thirdact --plan "$(cat tools/checks/climb-pit.js)"
// Nobody may be lifted through a ceiling into a closed gap. In the corridor by the pit of The Third Act a jump did that: 20 cm of floor above, and over it the space behind the auditorium wall.
// From every spot there, in every direction, he holds jump for three seconds. Then the air channel: he must get in from the corridor and out into the pantry.
(() => {
  const p = g.player, C = -1.2, U = -3.6, cmd = (o) => ({ f: 0, s: 0, walk: false, crouch: false, jump: false, lean: 0, ads: false, slow: 1, ...o }), out = [], where = () => p.pos.toArray().map((q) => q.toFixed(2)).join(',');
  let tries = 0, bad = 0, inside = 0;
  for (let x = -9.2; x <= -7.7; x += 0.3) for (let z = -0.4; z <= 2.7; z += 0.3) for (let k = 0; k < 8; k++) {
    p.place({ x, y: U, z }, k * Math.PI / 4); tries++; let hit = false;
    for (let t = 0; t < 360; t++) { p.step(1 / 120, cmd({ f: 1, jump: t % 24 === 0 })); if (p.pos.y > C - 0.1) hit = true; }
    if (hit) { bad++; if (bad < 4) out.push(`lifted through the ceiling from ${x.toFixed(1)},${z.toFixed(1)} facing ${k * 45}: ends at ${where()}`); } if (p.pos.z > 3.4 && p.pos.y < -2) inside++;
  }
  out.push(`${tries} tries, ${bad} through the ceiling, ${inside} into the channel`);
  for (const q of g.level.grates) if (q.d.id === 'drain') q.setOpen?.(true); const grate = g.level.grates.find((q) => q.d.id === 'drain'); if (grate.box) grate.box.on = false;
  let up = 0; for (let k = 0; k < 8; k++) { p.place({ x: -11, y: -2.5, z: 22.4 }, k * Math.PI / 4); for (let t = 0; t < 360; t++) p.step(1 / 120, cmd({ f: 1, crouch: t < 60, jump: t > 90 && t % 24 === 0 })); if (p.pos.y > C - 0.1) up++; }
  out.push(`out of the channel into the pantry: ${up} of 8 directions`, bad || !inside || !up ? 'FAILED' : 'ok'); return out.join('\n');
})()
