// ARMORY page: pick your primary and sidearm, compare stats. (Attachments arrive with the
// bigger arsenal.)
import { WEAPONS, PRIMARIES, SECONDARIES } from './config.js';
import { ICONS } from './hud.js';
import { profile } from './profile.js';
import { GUN_UNLOCKS } from './cosmetics.js';

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 0..1 stat bars derived from the real numbers
export function gunStats(W) {
  const dmg = (W.damage || 0) * (W.pellets || 1);
  const rpm = 60 / W.interval;
  const range = W.falloffEnd >= 999 ? 1 : Math.min(1, (W.falloffStart + W.falloffEnd) / 110);
  return {
    damage: Math.min(1, dmg / 110),
    rate: Math.min(1, rpm / 900),
    range,
    control: Math.max(0.05, 1 - Math.min(1, (W.recoilPitch * 18 + W.spreadHip * 8 + (W.bloomMax || 0) * 6))),
    mobility: Math.min(1, ((W.speedMul || 1) - 0.85) / 0.25),
  };
}
const bar = (k, v) => `<div class="st"><small>${k}</small><i><i style="width:${Math.round(v * 100)}%"></i></i></div>`;

export function renderArmory(ctx) {
  const lo = ctx.getLoadout();
  const card = (w, slot) => {
    const W = WEAPONS[w], ok = profile.gunUnlocked(w), st = gunStats(W), on = lo[slot] === w;
    return `<div class="ar-card${on ? ' on' : ''}${ok ? '' : ' locked'}">
      <div class="ar-top">${ICONS[w] || ''}<b>${esc(W.name)}</b><small>${esc(W.cls || (slot === 'primary' ? 'PRIMARY' : 'SIDEARM'))}</small></div>
      <div class="ar-stats">${bar('DAMAGE', st.damage)}${bar('FIRE RATE', st.rate)}${bar('RANGE', st.range)}${bar('CONTROL', st.control)}${bar('MOBILITY', st.mobility)}</div>
      <div class="ar-foot">${ok ? (on ? '<span class="eqtag">EQUIPPED</span>' : `<button type="button" class="btn sm" data-arm-equip="${w}" data-slot="${slot}">EQUIP</button>`) : `<span class="lockline">🔒 LEVEL ${GUN_UNLOCKS[w]}</span>`}<span class="mono">${W.mag ? W.mag + ' RDS' : ''}</span></div></div>`;
  };
  return `<div class="ar-wrap"><h3>PRIMARY</h3><div class="ar-grid">${PRIMARIES.map(w => card(w, 'primary')).join('')}</div>
    <h3>SIDEARM</h3><div class="ar-grid">${SECONDARIES.map(w => card(w, 'secondary')).join('')}</div>
    <p class="mono hint">Your loadout is used in Free for All, Team Deathmatch and Capture the Flag. In game press <kbd>B</kbd> to swap. Plant &amp; Defuse uses the buy menu; Gun Game hands out the guns.</p></div>`;
}

export function wireArmory(root, rerender, ctx) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-arm-equip]'); if (!b) return;
    ctx.setLoadout({ [b.dataset.slot]: b.dataset.armEquip });
    rerender();
  });
}
