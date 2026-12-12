// INFECTION: survivors (team A) against the infected (team B). When the round goes live the host
// picks the first infected; anyone they kill turns. The infected are faster and tougher, fight with
// claws (the knife) and can still blink; survivors keep their guns and grenades.
// An infected player who is killed is OUT for the rest of the round (no respawn) and spectates.
// Survivors win by wiping out every infected player, or by having anyone still human when the clock
// runs out; the infected win by turning everyone.
// Team changes are host decisions and travel with the roster like any other team change.
import { TEAMS } from './modes.js';
import { sfx } from './audio.js';

// Infected don't respawn, so they are tanky: patient zero (the alpha) most of all.
export const ZOMBIE = { hp: 300, alphaHp: 1500, speed: 1.16, regen: 4 };

export class Infection {
  constructor(game) { this.g = game; this.started = false; this.lastAlert = 0; }

  isZombie(p) { return p.team === 'B'; }
  loadout(p) { return this.isZombie(p) ? { primary: null, secondary: null } : null; }
  noNades(p) { return this.isZombie(p); }
  maxHp(p) { return this.isZombie(p) ? (p.alpha ? ZOMBIE.alphaHp : ZOMBIE.hp) : 0; }
  speedMul(p) { return this.isZombie(p) ? ZOMBIE.speed : 1; }
  regenMul(p) { return this.isZombie(p) ? ZOMBIE.regen : 1; }   // infected heal fast once they break off
  respawnTime(p) { return 0; }   // survivors who turn come back after the normal delay; killed infected never do
  spawnPool() { return this.g.map.spawns; }
  counts() {   // B counts only infected still in the round (not killed)
    const c = { A: 0, B: 0 };
    for (const p of this.g.players.values()) if (p.team && !p.afk && !(p.team === 'B' && p.out)) c[p.team]++;
    return c;
  }
  _resetOut() { for (const p of this.g.players.values()) { p.out = false; p.lastStand = false; p.alpha = false; } }

  // host: every player needs a side; never rebalance (the horde grows on purpose)
  // Before the outbreak everyone is human (bots are created with an A/B split, so fix that up);
  // once it is live, late joiners come in infected.
  balance() {
    const g = this.g;
    const pre = g.match.phase === 'warmup' || (g.match.phase === 'play' && !this.started);
    for (const p of g.players.values()) {
      if (!p.team) g.setTeam(p, pre ? 'A' : 'B');
      else if (pre && p.team === 'B') g.setTeam(p, 'A');
    }
    if (g.net) g._sendRoster(true);
  }

  onPhase(ph) {
    const g = this.g;
    if (ph === 'warmup') this._resetOut();   // not at 'play': the patient-zero message can arrive before a client's phase flips
    if (ph === 'warmup') {
      this.started = false;
      if (g.isHost) { for (const p of g.players.values()) g.setTeam(p, 'A'); if (g.net) g._sendRoster(true); }
    }
    if (ph === 'play' && g.isHost) this._pickPatientZero();
    if (ph === 'end') this.started = false;
  }

  _pickPatientZero() {
    const g = this.g;
    const pool = [...g.players.values()].filter(p => !p.afk);
    if (pool.length < 2) { this.started = true; return; }
    // the rule sets the minimum; bigger lobbies get roughly one patient zero per five players
    const n = Math.min(pool.length - 1, Math.max(1, g.rules.limit || 1, Math.round(pool.length / 5)));
    for (let i = 0; i < n; i++) {
      const j = Math.floor(Math.random() * pool.length);
      const p = pool.splice(j, 1)[0];
      p.alpha = true;
      g.setTeam(p, 'B');
      if (g.net) g.net.send('inf', { id: p.id, z: 1 });
      this._announceZero(p);
    }
    this.started = true;
    if (g.net) g._sendRoster(true);
  }

  _announceZero(p) {
    const g = this.g;
    if (p.isLocal) { g.hud.announce('YOU ARE PATIENT ZERO', `${ZOMBIE.alphaHp} HP · claw the survivors · die and you are out`); sfx.streak(); }
    else g.hud.feedText(`${p.name} is patient zero!`, TEAMS.B.color);
  }

  onNet(d) {   // clients: patient zero announcement
    const p = this.g.players.get(d.id);
    if (!p) return;
    if (d.z) { this.started = true; p.alpha = true; this._announceZero(p); }
    if (d.last) this._lastSurvivor(p);
  }

  onDeath(v, k, msg) {
    const g = this.g;
    if (g.match.phase !== 'play') return;
    if (v.team === 'B') {
      // a killed infected player is out until the next round
      v.out = true; v.respawnAt = Infinity;
      if (v.isLocal) g.hud.announce('ELIMINATED', 'You are out until the next round');
      else g.hud.feedText(`${v.name} is out`, TEAMS.A.color);
      if (g.isHost) this._checkWipe();
      return;
    }
    if (v.team === 'A') {
      // a survivor fell: they turn
      if (k && k.team === 'B') k.score += 50;   // infection bonus on top of the kill
      v.infected = (v.infected || 0) + 1;
      if (v.isLocal) g.hud.announce('INFECTED', k ? `${k.name} got you · now hunt the rest` : 'You turned · now hunt the rest');
      else g.hud.feedText(`${v.name} was infected`, TEAMS.B.color);
      if (g.isHost) {
        g.setTeam(v, 'B');
        if (g.net) g._sendRoster(true);
        const c = this.counts();
        if (c.A === 0) { g._endRound({ winnerTeam: 'B' }); return; }
        if (c.A === 1) {
          const last = [...g.players.values()].find(p => p.team === 'A' && !p.afk);
          if (last) { if (g.net) g.net.send('inf', { id: last.id, last: 1 }); this._lastSurvivor(last); }
        }
      }
    }
  }

  // host: every infected player is out and someone is still human -> survivors win
  _checkWipe() {
    const g = this.g;
    if (!this.started || g.match.phase !== 'play') return;
    const c = this.counts();
    const anyInfected = [...g.players.values()].some(p => p.team === 'B' && !p.afk);
    if (anyInfected && c.B === 0 && c.A > 0) g._endRound({ winnerTeam: 'A' });
  }

  _lastSurvivor(p) {
    const g = this.g;
    p.lastStand = true;
    if (p.isLocal) { g.hud.announce('LAST SURVIVOR', 'Hold out until the buzzer'); sfx.streak(); }
    else g.hud.feedText(`${p.name} is the last survivor!`, TEAMS.A.color);
  }

  hostUpdate() {
    // a late round with nobody infected (patient zero left): pick again
    const g = this.g;
    if (g.match.phase === 'play' && this.started) {
      const c = this.counts();
      const anyInfected = [...g.players.values()].some(p => p.team === 'B' && !p.afk);
      if (!anyInfected && c.A > 1) this._pickPatientZero();
      else this._checkWipe();
    }
  }

  winner() {
    const c = this.counts();
    return { winnerTeam: c.A > 0 ? 'A' : 'B' };
  }

  hudMatch(L) {
    const c = this.counts();
    return { scoreA: c.A, scoreB: c.B, killLimit: 0, teamsLabel: 'REMAINING' };
  }

  // bots: the infected always know roughly where the nearest survivor is
  botObjective(bot) {
    const g = this.g, p = bot.p;
    if (!this.isZombie(p)) return null;
    let best = null, bd = Infinity;
    for (const o of g.players.values()) {
      if (o.team !== 'A' || !o.alive || o.afk) continue;
      const op = g.posOf(o), d = Math.hypot(op[0] - p.ms.pos[0], op[2] - p.ms.pos[2]);
      if (d < bd) { bd = d; best = op; }
    }
    return best ? { pos: [...best], urgent: true } : null;
  }
}
