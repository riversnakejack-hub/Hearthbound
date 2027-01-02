/**
 * Opens every window and tab of the game at several screen sizes, takes a picture of each, and reports what a person would stumble
 * over: buttons under something else, text cut off, text too small to read, and windows reaching past the screen.
 *
 *   node tools/playtest/windows.mjs [port=5287] [preset=act3-entry-adventurer] [sizes=1280x640,1366x768,1920x1080] [only=Camp] [text=larger] [out=folder]
 *
 * Needs a dev server. The hero lives in memory only (?preset=), so no save is touched.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split(/=(.*)/s).slice(0, 2)));
const port = opt.port ?? 5287;
const out = opt.out ?? 'test-results/windows';
const sizes = (opt.sizes ?? '1280x640,1366x768,1920x1080').split(',').map((s) => s.split('x').map(Number));
mkdirSync(out, { recursive: true });

/** Runs in the page. */
function inspect() {
  const panels = [...document.querySelectorAll('.hb-drawer, [role="dialog"], .hb-modal, .hb-sound-panel, dialog[open]')].filter((el) => el.getBoundingClientRect().width > 0);
  const roots = panels.length > 0 ? panels : [document.body];
  const found = new Set();
  const say = (kind, el) => found.add(`${kind}: “${String(el.getAttribute('aria-label') ?? el.innerText ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 60)}”`);
  for (const root of panels) {
    const r = root.getBoundingClientRect();
    if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) say('past the screen', root);
  }
  for (const root of roots) {
    for (const el of root.querySelectorAll('*')) {
      // Words on the map are sized by the drawing, not by the page
      if (el.ownerSVGElement) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.opacity === '0') continue;
      const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
      if (ownText && parseFloat(style.fontSize) < 10.5) say(`tiny text ${parseFloat(style.fontSize).toFixed(1)}px`, el);
      if (ownText && style.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 2) say('cut off', el);
      if (ownText && style.overflowX === 'visible' && style.display !== 'inline' && el.scrollWidth > el.clientWidth + 3) say('runs out of its box', el);
      if (el.tagName !== 'BUTTON' || el.disabled) continue;
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      // Scrolled out of sight is fine
      let box = el.parentElement;
      let hidden = x < 0 || y < 0 || x > innerWidth || y > innerHeight;
      for (; box && !hidden; box = box.parentElement) {
        const b = box.getBoundingClientRect();
        if (/auto|scroll|hidden/.test(getComputedStyle(box).overflowY) && (y < b.top || y > b.bottom)) hidden = true;
      }
      if (hidden) continue;
      const top = document.elementFromPoint(x, y);
      if (top && !el.contains(top) && !top.contains(el)) say(`covered by .${String(top.className).split(' ')[0]}`, el);
    }
  }
  return [...found];
}

// With the graphics card. Without it the big sizes are so slow that clicks time out
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const errors = [];
let total = 0;
for (const [width, height] of sizes) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  if (opt.text) await page.addInitScript((text) => localStorage.setItem('hearthbound.screen.v1', JSON.stringify({ text })), opt.text);
  await page.route(/HearthboundCanvas\.tsx/, async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()).replace(/function enterArea\([^)]*\) \{/, '$& window.__hb ??= { hero: heroState };') });
  });
  await page.goto(`http://localhost:${port}/?preset=${opt.preset ?? 'act3-entry-adventurer'}&hero=${opt.hero ?? 'warden'}`);
  await page.getByRole('button', { name: /Continue/i }).click();
  await page.locator('.hb-action-bar').first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(1200);
  const look = async (name) => {
    await page.waitForTimeout(250);
    const file = `${out}/${width}-${name.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.png`;
    await page.screenshot({ path: file });
    const problems = await page.evaluate(inspect);
    total += problems.length;
    if (problems.length > 0) console.log(`\n${width}x${height} ${name}\n  ${problems.slice(0, 12).join('\n  ')}${problems.length > 12 ? `\n  … and ${problems.length - 12} more` : ''}`);
  };
  if (!opt.only) await look('screen');
  for (const [name, key] of Object.entries({ Gear: 'c', Talents: 'n', Camp: 'b', Forge: 'o', Vault: 'v', Rowan: 'r', Acts: 'm', Travel: 't', Quests: 'j', Map: 'l', Cottage: '', Rush: '', Sound: '', Pause: 'Escape' })) {
    if (opt.only && !opt.only.split(',').includes(name)) continue;
    if (key) await page.keyboard.press(key);
    else await page.getByRole('button', { name: new RegExp(name, 'i') }).first().click();
    // The first time, a window still has to be fetched
    const opened = await page.locator('.hb-drawer, [role="dialog"], .hb-modal, .hb-sound-panel, dialog[open]').first().waitFor({ timeout: 6000 }).then(() => true, () => false);
    if (!opened) { console.log(`\n${width}x${height} ${name}: nothing opened`); continue; }
    await page.waitForTimeout(400);
    await look(name);
    const tabs = page.locator('.hb-drawer [role="tab"], [role="dialog"] [role="tab"], dialog[open] [role="tab"]');
    for (let i = 1; i < (await tabs.count()); i++) {
      const label = (await tabs.nth(i).innerText()).replace(/\s+/g, ' ');
      await tabs.nth(i).click({ timeout: 2000 }).catch(() => console.log(`  cannot press the tab ${label}`));
      await look(`${name} ${label}`);
    }
    if (name === 'Sound') await page.getByRole('button', { name: 'Close Sound Settings' }).click();
    else await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
  // Two windows belong to things that stand at camp: walk up to them and press E, as a person would
  for (const [name, left, up] of opt.only ? [] : [['Vow Shrine', 105, -300], ['Market Stall', 345, 45]]) {
    if (!/^act3/.test(opt.preset ?? 'act3')) break;
    const reached = await page.evaluate(([x, y]) => { const h = window.__hb?.hero; if (h) { h.x = 460 + x; h.y = 1650 + y + 30; } return Boolean(h); }, [left, up]);
    if (!reached) break;
    await page.waitForTimeout(500);
    await page.keyboard.press('e');
    await page.waitForTimeout(700);
    await look(name);
    await page.keyboard.press('Escape');
  }
  await page.close();
}
await browser.close();
console.log(`\n${total} things to look at · pictures in ${out} · errors: ${errors.length > 0 ? [...new Set(errors)].slice(0, 3).join(' | ') : 'none'}`);
