// for m in m1_checkin …; npx tsx tools/sim.ts $m --plan "$(cat tools/checks/lids.js)"
// Every lid and grille that lies flat: he kneels on it in four directions and opens it. He must still be up there two seconds later, looking at the hole, and go down only when he walks on.
(async () => {
  const { Vector3 } = await import('three'), run = (s) => { for (let i = 0; i < s * 120; i++) g.step(1 / 120); }, out = []; g.hurtPlayer = () => {}; g.fail = () => {}; for (const n of g.npcs) n.frozen = true; run({ m9_flashpoint: 30, m10_thirdact: 60 }[id] ?? 0); /* he comes by rope, or by boat */
  for (const t of g.level.grates) { if (Math.abs(t.d.n[1]) < 0.5) continue; const c = t.d.pos, r = [], pos = t.group.position.clone(), quat = t.group.quaternion.clone();
    for (const yaw of [0, 90, 180, 270]) {
      const shut = () => { t.open = false; t.box.on = true; t.group.position.copy(pos); t.group.quaternion.copy(quat); t.group.updateMatrixWorld(true); }; shut(); const p = g.player, dir = [-Math.sin(yaw * Math.PI / 180), -Math.cos(yaw * Math.PI / 180)];
      input.crouchOn = true; input.script = { f: 0, s: 0 }; p.hang = p.mantle = null; p.place(new Vector3(c[0], c[1] + 0.04, c[2]), yaw * Math.PI / 180); p.crouchT = 1; run(0.4); const y0 = p.pos.y; if (Math.abs(y0 - c[1]) > 0.3) { r.push(`${yaw}: does not lie on it (${y0.toFixed(2)})`); continue; }
      const d = [p.pos.x - c[0], p.pos.z - c[2]]; const off = p.backOff(c, t.d.size[0], t.d.size[1]); t.setOpen(); run(2); const inWall = !g.level.b.isAir([p.pos.x, p.pos.y + 0.45, p.pos.z]), up = y0 - p.pos.y < 0.3, side = (p.pos.x - c[0]) * dir[0] + (p.pos.z - c[2]) * dir[1];
      if (!off || !up) { r.push(`${yaw}: ${off ? 'moved, but ' : 'no floor beside it, '}${up ? 'stays up' : 'falls'}`); continue; }
      const a = Math.atan2(-(c[0] - p.pos.x), -(c[2] - p.pos.z)); p.yaw = a; input.script = { f: 1, s: 0 }; run(1.6); const down = y0 - p.pos.y > 0.3 || !!p.hang; input.script = { f: 0, s: 0 }; run(0.2); r.push(`${yaw}: ${inWall ? 'IN THE WALL, ' : ''}${side < -0.3 ? 'behind' : side > 0.3 ? 'BEYOND' : 'beside'}, ${down ? 'goes down' : 'DOES NOT GO DOWN'}`); }
    out.push(`${t.d.id} (${c.map((x) => x.toFixed(1))}): ${r.join(' · ')}`); }
  return `${id}\n  ` + out.join('\n  ');
})()
