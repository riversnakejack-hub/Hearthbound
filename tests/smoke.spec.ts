import { expect, test, type Locator, type Page } from '@playwright/test';

/** The bars show a moment before the game listens to keys, so a very early press can go unheard. */
async function openFirstDrawer(page: Page, key: string, drawer: Locator) {
  await expect(async () => {
    await page.keyboard.press(key);
    await expect(drawer).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 10_000 });
}

test('Hearthbound boots cleanly, enters Act 1, and opens core town drawers with zero errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 10_000 });

  // Enter game from Title Screen (Continue if existing save, or pick Hearth Warden)
  const continueBtn = page.getByRole('button', { name: /Continue/i });
  if (await continueBtn.isVisible()) {
    await continueBtn.click();
  } else {
    await page.getByRole('button', { name: /Hearth Warden/i }).first().click();
  }

  // Verify core HUD mounted cleanly
  await expect(page.getByRole('toolbar', { name: /Spell Action Bar/i })).toBeVisible();
  // The tier row joins at level 3; Rowan sets tiers from the start
  await expect(page.getByRole('group', { name: /World Tier Difficulty/i })).toHaveCount(0);

  // Open Character & Gear (C)
  await openFirstDrawer(page, 'c', page.getByRole('complementary', { name: /Character & Gear/i }));

  // Open Campfire Vault Stash (V)
  await page.keyboard.press('v');
  await expect(page.getByRole('complementary', { name: /Campfire Vault Stash/i })).toBeVisible();

  // Open Kettle-Keeper Rowan (R)
  await page.keyboard.press('r');
  await expect(page.getByRole('complementary', { name: /Kettle-Keeper Rowan/i })).toBeVisible();

  // Open Quest Log (J) & Waystone Travel (T)
  await page.keyboard.press('j');
  await expect(page.getByRole('complementary', { name: /Quest Log/i })).toBeVisible();
  await page.keyboard.press('t');
  await expect(page.getByRole('complementary', { name: /Waystone Travel/i })).toBeVisible();

  // Open Campfire Hub (B) and smoke-check Folk, Bestiary (Foes), and Deeds tabs
  await page.keyboard.press('b');
  await expect(page.getByRole('complementary', { name: /Campfire Hub/i })).toBeVisible();
  await page.getByRole('tab', { name: /Folk/i }).click();
  await page.getByRole('tab', { name: /Foes/i }).click();
  await page.getByRole('tab', { name: /Deeds/i }).click();

  // Open Sound Settings
  await page.getByRole('button', { name: /Sound Settings/i }).click();
  await expect(page.getByRole('slider', { name: /Music/i })).toBeVisible();

  await page.keyboard.press('Escape');
  // Esc closed the panel above; a second press pauses, a third resumes
  const pauseMenu = page.getByRole('dialog', { name: /Game Paused/i });
  await expect(pauseMenu).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(pauseMenu).toBeVisible();
  await expect(pauseMenu.getByRole('button', { name: /Download Save/i })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(pauseMenu).toBeHidden();

  expect(errors).toEqual([]);
});

test('Act 2: Sunken Lantern Ruins travel, Tinker-Smith Orin forging & rune socketing work with zero errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  // Seed a Lv 15 save with Act 1 complete, Dust, Sunken Brass, and 2 Runes
  await page.addInitScript(() => {
    const save = {
      version: 2,
      classId: 'hearth_warden',
      worldTier: 'cozy',
      level: 15,
      xp: 0,
      hearthDust: 200,
      sunkenBrass: 20,
      runesOwned: { bellstrike: 1, tideglass: 1 },
      activeAct: 1,
      activeTea: 'pine_classic',
      equipped: {
        weapon: {
          id: 'test-blade',
          name: 'Hearthbound Test Blade',
          slot: 'weapon',
          rarity: 'rare',
          itemLevel: 15,
          icon: '/assets/icons/gear_weapon.png',
          stats: { power: 24, critChance: 0.06 },
        },
        helm: null,
        chest: null,
        boots: null,
        trinket: null,
      },
      bag: [],
      stash: [],
      lockedItemIds: [],
      talents: {},
      talentsByClass: {},
      spellMorphs: {},
      campUpgrades: { hearth_kettle: 0, brass_lanterns: 0, lucky_trinket_shelf: 0, lantern_owl: 0 },
      bounties: [],
      bountyCycleSeq: 1,
      codex: { killsByKind: {}, discoveredEpics: [] },
      totalKills: 60,
      bossKills: 4,
      runsCleared: 1,
      act1Completed: true,
      act1FinaleSeen: true,
      act2Completed: false,
      act2FinaleSeen: false,
    };
    window.localStorage.setItem('hearthbound.save.v2', JSON.stringify(save));
  });

  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: /Continue/i }).click();

  // Open Acts (M) and travel to Act 2: Sunken Lantern Ruins
  await page.keyboard.press('m');
  await expect(page.getByRole('complementary', { name: /Acts & World Codex/i })).toBeVisible();
  await page.getByRole('button', { name: /Travel to Act 2/i }).click();

  // Verify Act 2 HUD & Dry Pier loaded cleanly
  await expect(page.getByText(/Sunken Lantern Ruins/i).first()).toBeVisible();

  // Open Tinker-Smith Orin (O), Forge weapon (+0 -> +1), and Socket Bellstrike Rune
  await page.keyboard.press('o');
  await expect(page.getByRole('complementary', { name: /Tinker-Smith Orin/i })).toBeVisible();
  await page.getByRole('button', { name: /Forge \+1/i }).first().click();
  await expect(page.getByText(/Hearth-Forging \(1 \/ 5\)/i)).toBeVisible();

  await page.getByRole('button', { name: /Bellstrike Rune/i }).first().click();
  await expect(page.getByText(/Socketed/i).first()).toBeVisible();

  // Open Talents (N) and verify Rank IV Spells & Lv 15 Capstone visible
  await page.keyboard.press('n');
  await expect(page.getByText(/Rank IV Spells/i)).toBeVisible();
  await page.keyboard.press('n');

  // Trigger 6th Ultimate Ability (Astral Hearthstorm) and verify active banner appears
  await page.keyboard.press('6');
  await expect(page.getByText(/ASTRAL HEARTHSTORM ACTIVE/i)).toBeVisible();

  // Open Character (C) -> Wardrobe tab and apply a cosmetic transmog
  await page.keyboard.press('c');
  await page.getByRole('tab', { name: /Wardrobe/i }).click();
  await page.getByRole('button', { name: /Cinder-Weaver Robes/i }).click();
  await expect(page.getByRole('button', { name: /✦ Cinder-Weaver Robes/i })).toBeVisible();

  expect(errors).toEqual([]);
});

test('Multi-slot named Level 1 character creation and Pause Save Now work with zero errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 10_000 });

  await page.getByRole('textbox', { name: /New Save Name/i }).fill('Knight E2E');
  await page.getByRole('group', { name: /Starting World Tier/i }).getByRole('button', { name: /Adventurer/i }).click();
  await page.getByRole('button', { name: /Ironbark Knight/i }).click();

  await expect(page.getByText('Knight E2E')).toBeVisible();
  await expect(page.getByRole('toolbar', { name: /Spell Action Bar/i })).toBeVisible();

  // Nightfall waits for level 5, so a new hero does not see it yet
  await expect(page.getByRole('button', { name: /☀️ Day/i })).toHaveCount(0);

  // Open Pause Menu and test Save Now, Save As, and Autosave toggle persistence across reload
  await page.keyboard.press('Escape');
  const pauseMenu = page.getByRole('dialog', { name: /Game Paused/i });
  await expect(pauseMenu).toBeVisible();
  await pauseMenu.getByRole('button', { name: /Save Now/i }).click();
  await expect(pauseMenu.getByText(/Saved “Knight E2E”/i)).toBeVisible();

  await pauseMenu.getByRole('textbox', { name: /Save As Slot Name/i }).fill('Knight Checkpoint');
  await pauseMenu.getByRole('button', { name: /Save As/i }).click();
  await expect(pauseMenu.getByText(/Created named save “Knight Checkpoint”/i)).toBeVisible();

  const autosaveBox = pauseMenu.getByRole('checkbox', { name: /Autosave while playing/i });
  await autosaveBox.uncheck();
  await expect(autosaveBox).not.toBeChecked();

  // Reload the page and verify both named slots + autosave toggle persist cleanly
  await page.reload();
  await expect(page.locator('canvas')).toBeVisible({ timeout: 10_000 });
  const savesSection = page.getByRole('region', { name: /Saved Characters/i });
  await expect(savesSection).toBeVisible();
  await expect(savesSection.getByText('Knight Checkpoint')).toBeVisible();
  await expect(savesSection.getByText('Knight E2E')).toBeVisible();

  // Play Knight E2E, confirm Autosave remained OFF after reload, then switch to Knight Checkpoint
  const knightRow = savesSection.locator('.hb-save-card', { hasText: 'Knight E2E' });
  await knightRow.getByRole('button', { name: /Play/i }).click();
  await expect(page.getByText('Knight E2E')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(pauseMenu).toBeVisible();
  await expect(pauseMenu.getByRole('checkbox', { name: /Autosave while playing/i })).not.toBeChecked();
  const checkpointRow = pauseMenu.locator('.hb-pause-slot-row', { hasText: 'Knight Checkpoint' });
  await checkpointRow.getByRole('button', { name: /^Load$/i }).click();
  await expect(page.getByText('Knight Checkpoint')).toBeVisible();

  expect(errors).toEqual([]);
});

test('Orin Dye Vat (K) and Hearthside Cottage & Garden (N) work end-to-end with zero errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: /Hearth Warden/i }).click();
  await expect(page.getByRole('toolbar', { name: /Spell Action Bar/i })).toBeVisible();

  // Open Orin (O) -> Dye Vat tab and apply starter dye
  const orinDrawer = page.getByRole('complementary', { name: /Tinker-Smith Orin Forge/i });
  await openFirstDrawer(page, 'o', orinDrawer);
  await orinDrawer.getByRole('tab', { name: /Dye Vat/i }).click();
  await orinDrawer.getByRole('button', { name: /Hearth Amber/i }).click();
  await expect(orinDrawer.getByRole('button', { name: /✓ Hearth Amber/i })).toBeVisible();

  // Open Home drawer -> enter Cottage -> place furniture -> plant & water Garden Bed 1
  await page.getByRole('button', { name: /🏡 Cottage/i }).click();
  const housingDrawer = page.getByRole('complementary', { name: /Hearthside Cottage & Garden/i });
  await expect(housingDrawer).toBeVisible();
  await housingDrawer.getByRole('button', { name: /Visit Your Cottage Interior/i }).click();
  await expect(housingDrawer.getByRole('button', { name: /Step Back Outside to Camp/i })).toBeVisible();

  await housingDrawer.getByRole('button', { name: /\+ Place/i }).first().click();
  await expect(housingDrawer.getByText(/4\/40 Placed/i)).toBeVisible();

  // Rare finds are listed but not for sale; a placed piece takes the same dyes as gear, and can be put away
  await housingDrawer.getByRole('button', { name: /Finds/ }).click();
  await expect(housingDrawer.getByText('Rare finds (0/17)')).toBeVisible();
  await housingDrawer.getByRole('tab', { name: /Arrange/i }).click();
  await expect(housingDrawer.getByText('Who lives here')).toBeVisible();
  const rug = housingDrawer.getByRole('button', { name: /Woven Hearth Rug/i }).first();
  await rug.click();
  await expect(rug).toHaveAttribute('aria-pressed', 'true');
  const amber = housingDrawer.getByRole('button', { name: 'Hearth Amber', exact: true });
  await amber.click();
  await expect(amber).toHaveAttribute('aria-pressed', 'true');
  await housingDrawer.getByRole('button', { name: 'Put away' }).click();
  await expect(housingDrawer.getByText(/3\/40 Placed/i)).toBeVisible();

  // A piece in hand can be deleted, but only after a yes. With another copy still standing it would not ask
  await housingDrawer.getByRole('button', { name: 'Store All Here' }).click();
  await expect(housingDrawer.getByText(/0\/40 Placed/i)).toBeVisible();
  await housingDrawer.getByRole('tab', { name: /Decorate/i }).click();
  await housingDrawer.getByRole('button', { name: /Floor/ }).first().click();
  await housingDrawer.getByRole('button', { name: 'Click Floor' }).first().click();
  await expect(housingDrawer.getByText(/R flips it/)).toBeVisible();
  const deleteDialog = page.getByRole('alertdialog', { name: 'Delete item?' });
  await page.keyboard.press('Delete');
  await expect(deleteDialog).toBeVisible();
  await page.keyboard.press('n');
  await expect(deleteDialog).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(housingDrawer).toBeVisible();

  // Everything else a house can be
  await housingDrawer.getByRole('button', { name: /Walls/ }).click();
  await expect(housingDrawer.getByText('Campfire Painting')).toBeVisible();
  await housingDrawer.getByRole('button', { name: /Holidays/ }).click();
  await expect(housingDrawer.getByText(/Halloween \(0\/4\)/)).toBeVisible();
  await housingDrawer.getByRole('button', { name: /Sets/ }).click();
  await expect(housingDrawer.getByText('Reading Corner')).toBeVisible();

  await housingDrawer.getByRole('tab', { name: /Garden/i }).click();
  await housingDrawer.getByRole('button', { name: /Plant 🌻 Sunpetal/i }).first().click();
  await expect(housingDrawer.getByRole('button', { name: /Water \(-25%\)/i }).first()).toBeVisible();
  await housingDrawer.getByRole('button', { name: /Water \(-25%\)/i }).first().click();
  await expect(housingDrawer.getByRole('button', { name: /💧 Watered/i }).first()).toBeVisible();

  // A new hero sees what can be built, and what has to be beaten first
  await housingDrawer.getByRole('tab', { name: /Rooms/i }).click();
  await expect(housingDrawer.getByText(/Beat Marcus in Act 1 first/i)).toHaveCount(3);
  await expect(housingDrawer.getByText(/Beat the Bellkeeper Sentinel in Act 2 first/i)).toBeVisible();

  // Step back outside to camp cleanly (auto-closes the Home drawer so camp isn't covered)
  await housingDrawer.getByRole('button', { name: /Step Back Outside to Camp/i }).click();
  await expect(housingDrawer).toBeHidden();

  expect(errors).toEqual([]);
});

test('Mossback Snail Mount (J) and Steeped Pasture Secret Level (M) work end-to-end with zero errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  // Seed a Lv 10 save with Mossback befriended (3/3), Strange Portal unlocked, and 1 Steeped Pasture clear
  await page.addInitScript(() => {
    const save = {
      version: 2,
      classId: 'hearth_warden',
      worldTier: 'cozy',
      level: 10,
      xp: 0,
      hearthDust: 120,
      sunkenBrass: 0,
      runesOwned: {},
      activeAct: 1,
      activeTea: 'pine_classic',
      equipped: {
        weapon: {
          id: 'test-snail-blade',
          name: 'Hearthbound Trailblade',
          slot: 'weapon',
          rarity: 'rare',
          itemLevel: 10,
          icon: '/assets/icons/gear_weapon.png',
          stats: { power: 18, critChance: 0.05 },
        },
        helm: null,
        chest: null,
        boots: null,
        trinket: null,
      },
      bag: [],
      stash: [],
      lockedItemIds: [],
      talents: {},
      talentsByClass: {},
      spellMorphs: {},
      campUpgrades: { hearth_kettle: 0, brass_lanterns: 0, lucky_trinket_shelf: 0, lantern_owl: 0 },
      bounties: [],
      bountyCycleSeq: 1,
      codex: { killsByKind: {}, discoveredEpics: [] },
      totalKills: 40,
      bossKills: 3,
      runsCleared: 1,
      act1Completed: true,
      act1FinaleSeen: true,
      act2Completed: false,
      act2FinaleSeen: false,
      snailMount: { feedings: 3, unlocked: true },
      jokeLevel: { portalUnlocked: true, clears: 1, bestClearSec: 48 },
      housing: {
        ownedFurniture: ['hearth_rug', 'oak_table', 'lantern_stand', 'sovereign_kettle_trophy'],
        placed: [],
        rooms: [],
        seedBag: { sunpetal: 2 },
        harvests: {},
        plots: [],
        activeBuff: null,
        lunchbox: [],
      },
    };
    window.localStorage.setItem('hearthbound.save.v2', JSON.stringify(save));
  });

  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: /Continue/i }).click();

  // Toggle Nightfall at Campfire Sanctuary
  const nightBtn = page.getByRole('button', { name: /☀️ Day/i });
  await nightBtn.click();
  await expect(page.getByRole('button', { name: /🌙 Night/i })).toBeVisible();
  await expect(page.getByText(/Lantern-Lit/i)).toBeVisible();
  await page.getByRole('button', { name: /🌙 Night/i }).click();
  await expect(nightBtn).toBeVisible();

  // Verify Mossback mount HUD button appears and pressing Z mounts & dismounts cleanly
  const mountBtn = page.getByRole('button', { name: /🐌 Ride \[Z\]/i });
  await expect(mountBtn).toBeVisible();
  await page.keyboard.press('z');
  await expect(page.getByRole('button', { name: /🐌 Riding/i })).toBeVisible();
  await page.keyboard.press('z');
  await expect(mountBtn).toBeVisible();

  // Verify Royal Tea-Cosy Crown unlocked in Wardrobe (C -> Wardrobe -> Helm)
  const charDrawer = page.getByRole('complementary', { name: /Character & Gear/i });
  await openFirstDrawer(page, 'c', charDrawer);
  await charDrawer.getByRole('tab', { name: /Wardrobe/i }).click();
  await charDrawer.getByRole('tab', { name: /^Helm$/i }).click();
  await charDrawer.getByRole('button', { name: /Royal Tea-Cosy Crown/i }).click();
  await expect(charDrawer.getByRole('button', { name: /✦ Royal Tea-Cosy Crown/i })).toBeVisible();
  await page.keyboard.press('c');

  // Verify Cozy Loot Filter & Build Loadouts in Character Panel (C)
  await openFirstDrawer(page, 'c', charDrawer);
  await charDrawer.getByRole('tab', { name: /Gear & Bag/i }).click();
  const lootFilterSelect = charDrawer.getByLabel(/Cozy Loot Filter/i);
  await lootFilterSelect.selectOption('uncommon');
  await expect(lootFilterSelect).toHaveValue('uncommon');

  await charDrawer.getByRole('tab', { name: /Loadouts/i }).click();
  await charDrawer.getByLabel(/Build Loadout Name/i).fill('Boss Spec');
  await charDrawer.getByRole('button', { name: /Save Current/i }).first().click();
  await expect(charDrawer.getByText(/⚡ Boss Spec/i)).toBeVisible();
  await charDrawer.getByRole('button', { name: /^Equip$/i }).first().click();
  await page.keyboard.press('c');

  // Verify Sovereign's Tea-Cosy Trophy is owned & placeable in Hearthside Cottage
  await page.getByRole('button', { name: /🏡 Cottage/i }).click();
  const housingDrawer = page.getByRole('complementary', { name: /Hearthside Cottage & Garden/i });
  await expect(housingDrawer).toBeVisible();
  await expect(housingDrawer.getByText(/Sovereign’s Tea-Cosy Trophy/i)).toBeVisible();
  await page.keyboard.press('Escape');

  // Enter The Steeped Pasture via F9 dev console teleport and verify active HUD banner & foes
  await page.keyboard.press('F9');
  const steepBtn = page.getByRole('button', { name: /The Steeped Pasture/i });
  await expect(steepBtn).toBeVisible({ timeout: 5_000 });
  await steepBtn.click();
  await expect(page.getByText(/The Steeped Pasture/i).first()).toBeVisible();
  await expect(page.getByText(/10 foes left/i)).toBeVisible();

  expect(errors).toEqual([]);
});

test('Act 3: an old save sails to the Amber Tidecoast, meets its first story, and comes back after a reload', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  // A save from before Act 3 existed: no act3, no letters, no coast runes
  await page.addInitScript(() => {
    if (localStorage.getItem('hearthbound.save.v2')) return;
    const gear = { weapon: null, helm: null, chest: null, boots: null, trinket: null };
    const run = { version: 1, seed: 5, heroLevel: 20, worldTier: 'cozy', slainMobIds: ['out-slime-1'], act2: { seed: 7, heroLevel: 20, waystoneLit: true } };
    localStorage.setItem(
      'hearthbound.save.v2',
      JSON.stringify({ version: 2, classId: 'ironbark_knight', worldTier: 'cozy', level: 21, xp: 0, hearthDust: 50, activeAct: 2, equipped: gear, bag: [], stash: [], lockedItemIds: [], talents: {}, act1Completed: true, act1FinaleSeen: true, act2Completed: true, act2FinaleSeen: true, runSnapshot: run }),
    );
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Continue/i }).click();
  await page.getByRole('button', { name: /^Acts/ }).click();
  await page.getByRole('button', { name: /Act 3|Tidecoast/i }).last().click();
  await expect(page.getByText(/Sailed to Act 3/)).toBeVisible();
  await expect(page.locator('.hb-tide')).toBeVisible();
  await expect(page.getByText('While They’re Hot').first()).toBeVisible();
  await page.keyboard.press('F5');
  await page.reload();
  await page.getByRole('button', { name: /Continue/i }).click();
  await expect(page.locator('.hb-tide')).toBeVisible();
  expect(errors).toEqual([]);
});
