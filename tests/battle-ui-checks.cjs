const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');

module.exports = async function verifyBattleUI(page, label) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.reload();
  await page.locator('#play-button').click(); await page.locator('[data-slot="0"]').click();
  await page.locator('#story-skip').click();
  await page.waitForFunction(() => readySylvanSprite('ground') && readySylvanSprite('flying') && kyleSprite.naturalWidth > 0);
  await page.evaluate(() => {
    cancelAnimationFrame(animationFrameId); animationFrameId = null;
    Math.random = () => .5;
    playerState.hasStaff = true; playerState.health = 12; gameOptions.doubleBattles = false;
    enterArea('sylvan'); startBattle(ordinaryEnemies(areas.sylvan)[0]);
  });
  const kingPainted = await page.locator('#battle-player').evaluate(element => {
    const pixels = element.getContext('2d').getImageData(0, 0, element.width, element.height).data;
    let gold = 0; for (let index = 0; index < pixels.length; index += 4) if (pixels[index] > 180 && pixels[index + 1] > 150 && pixels[index + 2] < 120 && pixels[index + 3] > 0) gold++;
    return gold > 1000;
  });
  assert.equal(kingPainted, true, 'Battle canvas renders the current golden King artwork');
  assert.equal(await page.locator('#player-health-meter').count(), 1);
  assert.equal(await page.locator('#multi-player-stats').count(), 0, 'Player health has one shared display');
  assert.match(await page.locator('#battle-encounter-label').textContent(), /Multi Battles off/);
  assert.equal(await page.locator('#battle-targets').isVisible(), false);
  const labelInsideBar = await page.locator('.player-health-stat').evaluate(element => {
    const meter = element.querySelector('meter').getBoundingClientRect();
    const label = element.querySelector('.battle-meter-label').getBoundingClientRect();
    return label.top >= meter.top && label.bottom <= meter.bottom;
  });
  assert.equal(labelInsideBar, true, 'Health text stays inside the reference health bar');
  const singleGround = await page.locator('#battle-enemy').boundingBox();
  await page.locator('#attack-action').hover();
  assert.equal(await page.locator('#attack-action').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(255, 255, 138)');
  await page.locator('#battle-screen .battle-panel').screenshot({ path: path.join(os.tmpdir(), `split-path-battle-reference-single-${label}.png`) });
  await page.locator('#battle-run').click();
  assert.deepEqual(await page.evaluate(() => [currentScreen, playerState.health, playerState.divinePoints, !!pendingAttack, battleEnemies.length]), ['game', 12, 0, false, 0]);
  assert.ok(await page.evaluate(() => contactLockedUntil > performance.now()));
  await page.evaluate(() => {
    gameOptions.doubleBattles = false;
    startBattle(ordinaryEnemies(areas.sylvan).find(enemy => enemy.visual === 'flying'));
  });
  const singleSoul = await page.locator('#battle-enemy').boundingBox();
  await page.locator('#battle-run').click();
  await page.evaluate(() => {
    const pool = ordinaryEnemies(areas.sylvan);
    pool.forEach((enemy, index) => { enemy.x = 5000 + index * 200; enemy.y = 5000; });
    const members = [pool[0], pool[1], pool.find(enemy => enemy.visual === 'flying')];
    members.forEach((enemy, index) => {
      Object.assign(enemy, { x: 14 * config.tileSize + index * 24, y: 14 * config.tileSize,
        controlMax: 500, control: 500, attack: 1, defense: 2 });
    });
    gameOptions.doubleBattles = true; playerState.maxHealth = 100; playerState.health = 100;
    player.x = members[0].x; player.y = members[0].y; contactLockedUntil = 0;
    checkAreaEncounters();
    if (battleEnemies.length !== 3) throw new Error('Real proximity encounter did not create a multi battle');
  });
  assert.equal(await page.locator('.multi-enemy-card').count(), 3);
  assert.equal(await page.locator('.battle-stats').isVisible(), true, 'Single and multi encounters use the shared bottom HUD');
  const multiGround = await page.locator('.multi-enemy-face').first().boundingBox();
  const multiSoul = await page.locator('.multi-enemy-face.flying-enemy').boundingBox();
  assert.equal(multiGround.width, singleGround.width); assert.equal(multiGround.height, singleGround.height);
  assert.equal(multiSoul.width, singleSoul.width); assert.equal(multiSoul.height, singleSoul.height);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'Formation fits the viewport');
  await page.locator('#battle-screen .battle-panel').screenshot({ path: path.join(os.tmpdir(), `split-path-battle-reference-multi-${label}.png`) });
  await page.locator('#attack-action').click();
  assert.equal(await page.locator('#battle-targets').isVisible(), true);
  assert.equal(await page.locator('#battle-run').isDisabled(), true);
  await page.locator('.multi-enemy-card').nth(1).click();
  assert.equal(await page.locator('#battle-targets').isVisible(), false);
  assert.equal(await page.evaluate(() => !!pendingAttack), true);
  assert.equal(await page.evaluate(() => runFromBattle()), false, 'Cannot escape during attack timing');
  await page.evaluate(() => {
    pendingAttack.startedAt = performance.now() - attackTimingDuration / 2;
    pendingAttack.deadline = performance.now() + attackTimingDuration / 2;
  });
  await page.keyboard.press('z');
  await page.evaluate(() => { window.clearTimeout(battleTimer); enemyTurn(); });
  assert.equal(await page.locator('.multi-enemy-card').first().isEnabled(), true, 'Portrait targets unlock after the enemy turn');
  const health = await page.evaluate(() => playerState.health);
  await page.locator('#battle-run').click();
  assert.deepEqual(await page.evaluate(() => [currentScreen, playerState.health, playerState.divinePoints]), ['game', health, 0]);
  await page.evaluate(() => {
    gameOptions.doubleBattles = false; playerState.divinePoints = 10; buyUpgrade('health');
    startBattle(ordinaryEnemies(areas.sylvan)[0]); useHeal();
  });
  assert.equal(await page.locator('#battle-run').isDisabled(), true, 'Cannot escape during healing timing');
  assert.equal(await page.evaluate(() => runFromBattle()), false);
  await page.evaluate(() => {
    resetGame(); showScreen('game'); playerState.hasStaff = true; enterArea('palaceUpper');
    startBattle(areas.palaceUpper.enemies[0]);
  });
  assert.equal(await page.locator('#battle-run').isVisible(), false);
  assert.equal(await page.evaluate(() => runFromBattle()), false);
  assert.equal(await page.evaluate(() => activeEnemy.level), 100, 'Original Kyle level remains unchanged');
  await page.evaluate(() => {
    resetGame(); areas.palaceUpper.enemies[0].restored = true; ensureRematchKyle();
    const npc = areas.pristineCastle.enemies.find(enemy => enemy.rematchKyle); npc.level = 100;
    const old = captureSave(); resetGame(); restoreSave(old); ensureRematchKyle();
    const restored = areas.pristineCastle.enemies.find(enemy => enemy.rematchKyle);
    if (restored.level !== 1000 || restored.attack !== kyleRematchRules.attack || restored.controlMax !== kyleRematchRules.health || restored.defense !== kyleRematchRules.defense) throw new Error('Old rematch save did not migrate its display level safely');
    enterArea('pristineCastle'); showScreen('game'); playerState.hasStaff = true;
    startBattle(restored);
  });
  assert.equal(await page.locator('#battle-targets').isVisible(), false, 'Solo rematch has no target bar');
  assert.equal(await page.evaluate(() => activeEnemy.level), 1000);
  assert.equal(await page.locator('#battle-screen').evaluate(element => element.classList.contains('rematch-phase-two')), false);
  await page.evaluate(() => { kyleRematch.boss.control = 5000; updateBattleStats(); });
  assert.equal(await page.locator('#battle-screen').evaluate(element => element.classList.contains('rematch-phase-two')), true);
  assert.equal(await page.locator('#battle-particles span').count(), 12);
  assert.equal(await page.locator('#battle-screen .battle-panel').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(43, 16, 59)');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.locator('#battle-particles span').first().evaluate(element => getComputedStyle(element).animationName), 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => { summonRematchEnemies(); createRematchWall(false); updateBattleStats(); });
  assert.equal(await page.locator('.multi-enemy-card').count(), 4);
  assert.equal(await page.locator('#battle-targets').isVisible(), false, 'Summoning alone does not force target selection');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.locator('#battle-screen .battle-panel').screenshot({ path: path.join(os.tmpdir(), `split-path-battle-reference-phase-two-${label}.png`) });
  await page.locator('#rematch-retreat').click();
  assert.equal(await page.locator('#battle-screen').evaluate(element => element.classList.contains('rematch-phase-two')), false);
  assert.equal(await page.locator('#battle-particles').evaluate(element => element.hidden), true);
  assert.equal(await page.evaluate(() => !!kyleRematch || !!pendingAttack || !!activeSkillCheck), false);
  assert.deepEqual(errors, []);
  console.log(`${label}: shared King, reference HUD, stable single/multi sprite sizes, real multi encounter, target/timing flow, safe escape, original boss, Lv1000 rematch, phase particles and cleanup pass.`);
};
