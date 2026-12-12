// Pure-JS movement test for wall-running, wall jumps and coyote time (no browser needed).
import { World } from '../src/physics.js';
import { stepMovement, makeMoveState, emptyInput } from '../src/movement.js';
const W = new World();
W.add([-50, -1, -50], [50, 0, 50]);           // floor
W.add([-40, 0, 4], [40, 6, 5]);               // long tall wall on +z side (face at z=4)
W.add([-40, 0, -0.5], [40, 6, 0.2]);          // parallel wall on -z side (face at z=0.2)
W.add([10, 0, -20], [11, 0.8, -10]);          // low crate (should not wall-run)
W.add([20, 0, 20], [30, 3, 30]);              // platform for coyote test
W.build();
const DT = 1 / 120;
const run = (s, secs, f) => { const ev = []; for (let i = 0; i < Math.round(secs * 120); i++) { const inp = emptyInput(); f(inp, i * DT); stepMovement(s, inp, DT, W); ev.push(...s.events); } return ev; };
const out = {};
// 1) run along +x near the +z wall, jump, drift into it -> wall-run
// yaw -PI/2 faces +x; the +z wall is on the right. Angle the run-up slightly toward the wall.
let s = makeMoveState([-30, 0, 1.9]);
const toward = -Math.PI / 2 - 0.35;
run(s, 0.8, inp => { inp.fwd = 1; inp.yaw = -Math.PI / 2; });
run(s, 0.3, inp => { inp.fwd = 1; inp.yaw = toward; });
let ev = run(s, 0.7, (inp, t) => { inp.fwd = 1; inp.yaw = toward; inp.jump = t < 0.02; });
out.wallrunStarted = ev.includes('wallrun');
run(s, 0.3, inp => { inp.fwd = 1; inp.yaw = -Math.PI / 2; });
out.during = { wallRun: s.wallRun, y: +s.pos[1].toFixed(2), vy: +s.vel[1].toFixed(2), speed: +Math.hypot(s.vel[0], s.vel[2]).toFixed(2), side: s.wallSide, z: +s.pos[2].toFixed(2) };
// 2) wall jump off it -> pushed toward -z, double jump refreshed
ev = run(s, 0.05, (inp, t) => { inp.fwd = 1; inp.yaw = -Math.PI / 2; inp.jump = t < 0.02; });
out.walljump = ev.includes('walljump'); out.afterKick = { vz: +s.vel[2].toFixed(2), vy: +s.vel[1].toFixed(2), jumpsLeft: s.jumpsLeft };
// 3) fly across to the other wall -> wall-run again (different wall)
ev = run(s, 0.9, inp => { inp.fwd = 1; inp.yaw = -Math.PI / 2; });
out.secondWall = ev.includes('wallrun'); out.side2 = s.wallSide;
// 4) wall-run times out and drops
ev = run(s, 2.5, inp => { inp.fwd = 1; inp.yaw = -Math.PI / 2; });
out.timedOut = ev.includes('wallrunEnd'); out.landed = s.onGround;
// 5) no wall-run beside a low crate
s = makeMoveState([0, 0, -15]); run(s, 1, inp => { inp.fwd = 1; inp.yaw = -Math.PI / 2; });
s.pos[0] = 9.4; s.pos[2] = -15; ev = run(s, 0.6, (inp, t) => { inp.fwd = 1; inp.yaw = 0; inp.jump = t < 0.02; });
out.crateNoRun = !ev.includes('wallrun');
// 6) coyote: run off the platform edge, press jump 0.06 s later
s = makeMoveState([25, 3, 28.5]); run(s, 0.2, () => {});
let leftAt = -1; ev = [];
for (let i = 0; i < 120; i++) { const inp = emptyInput(); inp.fwd = 1; inp.yaw = Math.PI; if (leftAt < 0 && !s.onGround) leftAt = i; inp.jump = leftAt >= 0 && i - leftAt === 7; stepMovement(s, inp, DT, W); ev.push(...s.events); if (inp.jump) break; }
out.coyoteJump = ev.includes('jump') && s.vel[1] > 5;
// 7) without wall, holding jump in air does nothing special; double jump still works
s = makeMoveState([0, 0, 0]); run(s, 0.2, () => {});
ev = run(s, 0.5, (inp, t) => { inp.jump = t < 0.02 || (t > 0.25 && t < 0.27); });
out.djump = ev.includes('djump');
console.log(JSON.stringify(out, null, 1));
const ok = out.wallrunStarted && out.during.wallRun && out.walljump && out.afterKick.vz < -4 && out.afterKick.jumpsLeft === 1 && out.secondWall && out.timedOut && out.crateNoRun && out.coyoteJump && out.djump;
console.log(ok ? 'PASS' : 'FAIL');
