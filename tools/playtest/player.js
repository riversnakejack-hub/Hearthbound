/**
 * The test player. Runs inside the page, sees the game through `window.__hb` and plays with the same keys a person uses.
 * All times are game seconds, so a sped-up game is played with the same reactions.
 */
export const SKILLS = {
  // react: seconds until a danger is noticed. late: share noticed almost a second later. cast: pause between spells. hop: share of hops on time
  relaxed: { react: 0.65, late: 0.35, cast: 0.8, flask: 0.35, hop: 0.55 },
  average: { react: 0.42, late: 0.2, cast: 0.45, flask: 0.45, hop: 0.75 },
  good: { react: 0.3, late: 0.1, cast: 0.28, flask: 0.5, hop: 0.88 },
  expert: { react: 0.2, late: 0.03, cast: 0.16, flask: 0.5, hop: 0.97 },
};

/** Fights one boss to the end. Handed to page.evaluate, so it can use nothing from outside. */
export async function fightBoss({ kind, skill, stand, maxSec }) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const press = (k) => { for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { key: k, code: k === ' ' ? 'Space' : /\d/.test(k) ? `Digit${k}` : `Key${k.toUpperCase()}`, bubbles: true })); };
  const hb = window.__hb;
  const moves = await import('/src/sim/act3Moves.ts').catch(() => null);
  const me = hb.hero;
  const boss = hb.mobs().find((m) => m.kind === kind);
  if (!boss) return { error: `no ${kind} in ${hb.area()}` };
  for (const m of hb.mobs()) if (m !== boss && !m.isDummy) m.alive = false;
  boss.dormant = false; boss.asleep = false; boss.aggroTimer = 20;
  me.x = boss.x - 200; me.y = boss.y + 5;
  await wait(150);
  const room = hb.area(), isMelee = hb.classId() !== 'ember_pyromancer';
  const t0 = hb.time(), real0 = performance.now();
  const out = { bossLow: 1, hurt: {}, low: 1, casts: 0, hops: 0, flasks: 0 };
  hb.onHurt = (why, lost) => { out.hurt[why] = (out.hurt[why] || 0) + lost / hb.maxHp(); };
  const seen = new Map();
  /** A person needs a moment to notice, and now and then notices late. */
  const notices = (key) => {
    if (!seen.has(key)) seen.set(key, hb.time() + skill.react + (Math.random() < skill.late ? 0.9 : 0));
    return hb.time() >= seen.get(key);
  };
  let castAt = 0, flaskAt = -9, hopAt = -9;
  const gap = (x, y, b) => Math.hypot(x - b.x, y - b.y);
  while (boss.alive && hb.time() - t0 < maxSec && hb.area() === room) {
    const now = hb.time(), max = hb.maxHp(), f = hb.act3Fight(kind) || {}, rocks = hb.rocks(), bounds = hb.bounds();
    out.low = Math.min(out.low, me.hp / max);
    out.bossLow = Math.min(out.bossLow, boss.hp / boss.maxHp);
    if (me.hp < max * skill.flask && now - flaskAt > 1.5) { const had = me.flaskCharges; press('q'); flaskAt = now; if (me.flaskCharges < had) out.flasks++; }
    const extras = hb.mobs().filter((m) => m.alive && m !== boss && !m.isDummy && !m.dormant);
    const piece = extras.filter((m) => gap(me.x, me.y, m) < 620 && m.kind !== 'veyra_illusion').sort((a, b) => gap(me.x, me.y, a) - gap(me.x, me.y, b))[0];
    const aim = piece || boss;
    me.selectedMobId = aim.id;
    if (now - castAt > skill.cast) { castAt = now; out.casts++; for (const k of ['6', '5', '4', '3', '2', '1']) press(k); }
    const reach = isMelee ? (aim === boss ? 88 : 62) : 210;
    const tele = hb.telegraphs().filter((t) => notices(t));
    const rushes = hb.mobs().filter((m) => m.alive && m.charge && (m.charge.rush || m.charge.burrow) && notices(m.charge.to));
    const sees = (o, k = o) => o && notices(k);
    const danger = (x, y, sec) => {
      let d = 0;
      for (const { data: t } of tele) if (gap(x, y, t) < t.radius + 14) d += t.duration - t.elapsed < sec + 0.9 ? 40 : 8;
      for (const m of rushes) {
        const a = m.charge.from, b = m.charge.to, len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const along = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / len, off = Math.abs((x - a.x) * (b.y - a.y) - (y - a.y) * (b.x - a.x)) / len;
        if (!m.charge.burrow && along > -40 && along < len + 40 && off < 80) d += 40;
      }
      for (const p of hb.puddles()) if (gap(x, y, p) < p.radius + 10) d += 14;
      for (const s of hb.traps()) if (gap(x, y, s) < s.radius + 10) d += 10;
      if (sees(f.spin) && gap(x, y, boss) < 134) d += 30;
      for (const r of f.rings || []) if (r.ageSec > 0 && sees(r) && gap(x, y, r) > r.innerRadius - 14 && gap(x, y, r) < r.outerRadius + 14) d += r.durationSec - r.ageSec < 1 ? 40 : 12;
      if (sees(f.flash) && !moves.isSheltered(boss, { x, y }, rocks)) d += 60;
      if (sees(f.storms?.[0]) && moves.isCaughtInStorm(f.storms[0], { x, y })) d += 60;
      for (const w of f.walls || []) if (!w.spent && sees(w, `wall${w.gapY}`) && Math.abs(y - w.gapY) > w.gapHalf - 14) d += Math.abs(x - w.x) < 700 ? 35 : 14;
      for (const k of f.ink || []) if (k.waitSec < 0.4 && Math.hypot(x - k.x, (y - k.y) / 0.8) < k.radius + 10) d += 15;
      if (sees(f.light, f.light?.at)) for (const q of moves.getBeamAngles(f.light)) { const g = (((Math.atan2(y - f.light.at.y, x - f.light.at.x) - q) * f.light.dir) % 6.283 + 6.283) % 6.283; if ((g < 0.6 || g > 6.1) && !moves.isSheltered(f.light.at, { x, y }, rocks)) d += 30; }
      for (const r of rocks) if (gap(x, y, r) < r.radius + 24) d += 100;
      if (bounds && (x < bounds.minX + 12 || x > bounds.maxX - 12 || y < bounds.minY + 12 || y > bounds.maxY - 12)) d += 200;
      return d;
    };
    if (stand) me.moveTarget = gap(me.x, me.y, aim) > reach ? { x: aim.x, y: aim.y } : null;
    else {
      let best = null;
      for (const far of [0, 45, 90, 150, 220, 300]) for (let i = 0; i < (far ? 20 : 1); i++) {
        const a = (i / 20) * 6.283, x = me.x + Math.cos(a) * far, y = me.y + Math.sin(a) * far;
        const half = far ? danger(me.x + (x - me.x) / 2, me.y + (y - me.y) / 2, far / 460) * 0.15 : 0;
        const score = danger(x, y, far / 230) + half + Math.abs(gap(x, y, aim) - reach + 12) * 0.06 + far * 0.01;
        if (!best || score < best.score) best = { score, x, y, far };
      }
      me.moveTarget = best.far ? { x: best.x, y: best.y } : null;
      const near = (sec) => sec > 0 && sec < 0.17;
      const ring = hb.waves().some((w) => w.delaySec <= 0 && !w.spent && near((gap(me.x, me.y, w) - w.radius) / w.speed));
      const wall = (f.walls || []).some((w) => !w.spent && w.delaySec <= 0 && Math.abs(me.y - w.gapY) > w.gapHalf && near(((me.x - w.x) * w.dir) / w.speed));
      const beam = f.light && f.light.warnSec <= 0 && moves.getBeamAngles(f.light).some((q) => (((Math.atan2(me.y - f.light.at.y, me.x - f.light.at.x) - q) * f.light.dir) % 6.283 + 6.283) % 6.283 < 0.3);
      if ((ring || wall || beam) && now - hopAt > 0.5) { hopAt = now; if (Math.random() < skill.hop) { press(' '); out.hops++; } }
    }
    await wait(16);
  }
  hb.onHurt = null;
  const sec = hb.time() - t0;
  return { ...out, won: !boss.alive, bossLeft: Math.round((100 * boss.hp) / boss.maxHp), sec: Math.round(sec), pace: Number((sec / ((performance.now() - real0) / 1000)).toFixed(1)), fell: hb.area() !== room, message: me.statusMessage };
}
