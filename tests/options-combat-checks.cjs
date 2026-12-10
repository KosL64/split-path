const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');

module.exports = async function verifyCurrentFixes(page, label) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.locator('#play-button').click();
  await page.locator('[data-slot="0"]').click();
  await page.locator('#story-skip').click();
  const before = await page.evaluate(() => player.y);
  await page.keyboard.down('ArrowDown'); await page.waitForTimeout(200); await page.keyboard.up('ArrowDown');
  assert.ok(await page.evaluate(() => player.y) > before, 'Fresh game walks without visiting Options or enabling auto-run');
  await page.evaluate(() => {
    cancelAnimationFrame(animationFrameId); animationFrameId = null;
    enterArea('castleGrounds'); player.x = 70 * config.tileSize; player.y = 18 * config.tileSize;
  });
  const step = async () => {
    await page.keyboard.down('ArrowRight');
    const distance = await page.evaluate(() => { const x = player.x; movePlayer(); return player.x - x; });
    await page.keyboard.up('ArrowRight'); return distance;
  };
  const speed = await page.evaluate(() => config.areaMoveSpeed);
  assert.ok(Math.abs(await step() - speed) < .001);
  await page.keyboard.down('Shift');
  const sprint = await step(); await page.keyboard.up('Shift');
  assert.ok(Math.abs(sprint - speed * await page.evaluate(() => config.sprintMultiplier)) < .001, 'Holding sprint works with auto-run off');
  assert.ok(Math.abs(await step() - speed) < .001, 'Release returns to walking');
  await page.evaluate(() => { gameOptions.autoRun = true; });
  assert.ok(Math.abs(await step() - speed) < .001, 'Auto-run option does not gate walking');
  await page.keyboard.press('x');
  assert.ok(await page.evaluate(() => isSprinting()), 'Tap toggles running on');
  assert.ok((await step()) > speed);
  await page.keyboard.press('x');
  assert.equal(await page.evaluate(() => isSprinting()), false, 'Tap toggles running off');
  await page.evaluate(() => { gameOptions.autoRun = false; gameOptions.controls.moveRight = ['l']; });
  await page.keyboard.down('l');
  assert.ok(await page.evaluate(() => { const x = player.x; movePlayer(); return player.x > x; }), 'Custom movement binding works');
  await page.keyboard.up('l');
  await page.evaluate(() => { gameOptions.controls = JSON.parse(JSON.stringify(optionDefaults.controls)); });
  const results = await page.evaluate(() => {
    const check = (condition, message) => { if (!condition) throw new Error(message); };
    for (const [type, parent] of [['defendPlus', 'greaterDefense'], ['reflect', 'thorns']]) {
      resetGame(); playerState.divinePoints = 100;
      playerState.upgrades[parent] = 1;
      const guard = playerState.defense;
      buyUpgrade(type); check(playerState.defense === guard + 10, type + ' grants ten defense');
      buyUpgrade(type); check(playerState.defense === guard + 10, 'Repeat purchase cannot add defense');
    }
    const data = captureSave();
    data.playerState.upgrades.defendPlus = 1; data.playerState.upgrades.reflect = 0;
    data.playerState.defense = 20; delete data.defenseBonusRevision;
    restoreSave(data); check(playerState.defense === 23, 'Old Defend+ save receives the missing three defense');
    const updated = captureSave(); restoreSave(updated);
    check(playerState.defense === 23 && updated.defenseBonusRevision === 1, 'Save correction never repeats');
    data.playerState.upgrades.defendPlus = 0; data.playerState.upgrades.reflect = 1;
    restoreSave(data); check(playerState.defense === 22, 'Old Reflect save receives the missing two defense');
    data.playerState.upgrades.flurry = 1; data.playerState.upgrades.soulSpell3 = 1;
    data.playerState.restorePower = 30; delete data.tier4AttackBonusesUpdated;
    restoreSave(data);
    check(playerState.defense === 22 && playerState.restorePower === 40, 'Both legacy save corrections work together');
    const combined = captureSave(); restoreSave(combined);
    check(playerState.defense === 22 && playerState.restorePower === 40, 'Both save corrections apply only once');
    combined.playerState.upgrades.reflect = 0; combined.playerState.upgrades.defendPlus = 1;
    combined.playerState.defense = 20; delete combined.defenseBonusRevision;
    restoreSave(combined);
    check(playerState.defense === 23 && playerState.restorePower === 40, 'Incoming attack-updated saves still receive defense correction');
    combined.defenseBonusRevision = 1; delete combined.tier4AttackBonusesUpdated;
    restoreSave(combined);
    check(playerState.defense === 20 && playerState.restorePower === 50, 'Local defense-updated saves still receive attack correction');
    for (const [type, parent] of [['soulSpell3', 'soulSpell2'], ['soulBomb', 'soulSpell2'], ['flurry', null]]) {
      resetGame(); playerState.divinePoints = 100;
      if (parent) playerState.upgrades[parent] = 1;
      else ['lightSpell2', 'doubleAttack', 'critRate'].forEach(id => { playerState.upgrades[id] = 1; });
      const power = playerState.restorePower; buyUpgrade(type);
      check(playerState.restorePower === power + 10, type + ' retains the incoming ten attack bonus');
    }
    resetGame(); showScreen('game'); enterArea('castleGrounds'); contactLockedUntil = 0;
    const cube = () => ({ id: 'probe', visual: 'ground', originArea: 'castleGrounds', x: 69 * config.tileSize,
      y: 16 * config.tileSize, width: 34, height: 38, restored: false, moveX: 0, moveY: 0,
      movingUntil: 0, waitUntil: 0, route: [], facing: 1 });
    for (const [dx, dy] of [[-2,-2], [2,-2], [-2,2], [2,2], [0,2], [2,0]]) {
      const enemy = cube(); player.x = enemy.x + dx * config.tileSize; player.y = enemy.y + dy * config.tileSize;
      moveEnemy(enemy); check(!enemy.chasing, 'Ground cubes do not pursue the player in any direction');
    }
    const outside = cube(); player.x = outside.x + 3 * config.tileSize; player.y = outside.y;
    moveEnemy(outside); check(!outside.chasing, 'Outside detection stays idle');
    const soul = { ...cube(), visual: 'flying' }; player.x = soul.x + 2 * config.tileSize; player.y = soul.y;
    moveEnemy(soul); check(!soul.chasing, 'Soul radius remains unchanged');
    player.x = soul.x + config.tileSize; moveEnemy(soul);
    check(soul.chasing, 'Flying souls still chase nearby players');
    const stale = { ...cube(), chasing: true, route: [{ x: 500, y: 500 }], routeGoal: 'old' };
    moveEnemy(stale); check(!stale.chasing && !stale.route.length && !stale.routeGoal, 'Ground cubes discard stale pursuit routes');
    const wandering = { ...cube(), moveX: 1, movingUntil: performance.now() + 1000 };
    const initialX = wandering.x; moveEnemy(wandering);
    check(wandering.x > initialX, 'Ground cubes continue roaming');
    const resident = { ...cube(), id: 'restored-probe', restored: true, x: 70 * config.tileSize };
    areas.castleGrounds.enemies.push(resident);
    const chase = chaseTarget, targets = [];
    chaseTarget = (enemy, target) => targets.push({ enemy: enemy.visual, target: target.id });
    moveEnemy(cube()); moveEnemy({ ...cube(), visual: 'flying' });
    chaseTarget = chase; areas.castleGrounds.enemies.pop();
    check(targets.length === 1 && targets[0].enemy === 'flying' && targets[0].target === resident.id,
      'Only flying enemies pursue restored cubes');
    gameOptions.doubleBattles = false;
    enterArea('sylvan'); playerState.hasStaff = true;
    startBattle(ordinaryEnemies(areas.sylvan).find(enemy => enemy.visual === 'ground'));
    return ['walking, held/toggled sprint and remapping', 'both +10 defense purchases and one-time save corrections', 'ground-cube roaming and flying-enemy pursuit'];
  });
  await page.waitForFunction(() => readySylvanSprite('ground') && readySylvanSprite('flying'));
  await page.evaluate(() => updateBattleEnemyDisplay());
  assert.match(await page.locator('#battle-enemy').getAttribute('style'), /ground\.png/);
  await page.locator('#battle-screen .battle-panel').screenshot({ path: path.join(os.tmpdir(), `split-path-ground-battle-${label}.png`) });
  await page.evaluate(() => {
    battleBusy = false;
    const soul = ordinaryEnemies(areas.sylvan).find(enemy => enemy.visual === 'flying');
    battleEnemies.push(soul); chooseBattleTarget(soul);
  });
  assert.match(await page.locator('#battle-enemy').getAttribute('style'), /flying\.png/);
  assert.equal(await page.locator('.multi-enemy-face.sprite-enemy').count(), 2);
  assert.match(await page.locator('.multi-enemy-face').nth(0).getAttribute('style'), /ground\.png/);
  assert.match(await page.locator('.multi-enemy-face').nth(1).getAttribute('style'), /flying\.png/);
  assert.equal(await page.locator('.multi-enemy-face.targeted').count(), 1);
  assert.equal(await page.locator('#battle-targets').isVisible(), false, 'Target picker stays hidden until an attack needs a target');
  assert.equal(await page.locator('#battle-enemy').evaluate(element => getComputedStyle(element, '::before').display), 'none');
  await page.locator('#battle-screen .battle-panel').screenshot({ path: path.join(os.tmpdir(), `split-path-soul-battle-${label}.png`) });
  await page.locator('#attack-action').click();
  assert.equal(await page.locator('#battle-targets').isVisible(), true, 'Multi-enemy attack opens target selection');
  await page.locator('#battle-target-cancel').click();
  assert.equal(await page.locator('#battle-targets').isVisible(), false, 'Cancel restores the formation without starting an attack');
  await page.evaluate(() => { config.battleEnemySprites = false; updateBattleEnemyDisplay(); });
  assert.equal(await page.locator('#battle-enemy').evaluate(element => getComputedStyle(element).backgroundImage), 'none');
  assert.notEqual(await page.locator('#battle-enemy').evaluate(element => getComputedStyle(element, '::before').display), 'none');
  await page.evaluate(() => {
    config.battleEnemySprites = true;
    const ready = readySylvanSprite; readySylvanSprite = () => null;
    updateBattleEnemyDisplay(); readySylvanSprite = ready;
  });
  assert.equal(await page.locator('#battle-enemy').evaluate(element => element.classList.contains('sprite-enemy')), false, 'Missing artwork uses fallback');
  await page.evaluate(() => {
    resetGame(); showScreen('game'); enterArea('palaceUpper'); startBattle(areas.palaceUpper.enemies[0]);
  });
  await page.waitForFunction(() => kyleSprite.complete && kyleSprite.naturalWidth > 0);
  await page.evaluate(() => updateBattleEnemyDisplay());
  assert.equal(await page.locator('#battle-enemy').evaluate(element => element.classList.contains('boss-cube')), true);
  await page.evaluate(() => { resetGame(); playerState.divinePoints = 100; buyUpgrade('health'); showScreen('upgrades'); });
  for (const upgrade of ['health', 'flurry']) {
    const node = page.locator(`[data-upgrade="${upgrade}"]`);
    await node.hover();
    const tooltip = await node.evaluate(element => ({
      opacity: getComputedStyle(element).opacity,
      tipOpacity: getComputedStyle(element, '::after').opacity,
      background: getComputedStyle(element, '::after').backgroundColor,
      display: getComputedStyle(element, '::after').display,
      nodeZ: getComputedStyle(element).zIndex,
      rowZ: getComputedStyle(element.closest('.divine-tier')).zIndex,
      pathZ: getComputedStyle(element.closest('.divine-path')).zIndex
    }));
    assert.equal(tooltip.opacity, '1', 'Disabled nodes do not fade their tooltip');
    assert.equal(tooltip.tipOpacity, '1'); assert.equal(tooltip.display, 'block');
    assert.equal(tooltip.background, 'rgb(23, 22, 27)');
    assert.ok(Number(tooltip.nodeZ) > 1 && Number(tooltip.rowZ) > 1 && Number(tooltip.pathZ) > 1, 'Hovered node and ancestors rise above neighbors');
    await page.screenshot({ path: path.join(os.tmpdir(), `split-path-tooltip-${upgrade}-${label}.png`) });
  }
  assert.deepEqual(errors, []);
  console.log(`${label}: ${results.join('; ')}; merged attack/defense save corrections, multi-enemy portraits/target picker, original/missing-image fallback and Kyle art pass.`);
};
