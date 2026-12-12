const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');

module.exports = async function verifyFlurryAndVisibility(page, label) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const branch of ['doubleAttack', 'critRate', 'lightSpell2']) {
    await page.evaluate(() => { resetGame(); playerState.divinePoints = 200; updateUpgradeButtons(); showScreen('upgrades'); });
    assert.equal(await page.locator('[data-upgrade="flurry"]').isDisabled(), true);
    for (const step of ['damage', branch === 'lightSpell2' ? 'magic' : 'greaterDamage', branch]) {
      await page.locator(`[data-upgrade="${step}"]`).click();
    }
    assert.equal(await page.locator('[data-upgrade="flurry"]').isDisabled(), false, `${branch} unlocks Flurry`);
    const before = await page.evaluate(() => ({ dp: playerState.divinePoints, power: playerState.restorePower }));
    await page.locator('[data-upgrade="flurry"]').click();
    assert.deepEqual(await page.evaluate(() => [playerState.upgrades.flurry, playerState.divinePoints, playerState.restorePower]), [1, before.dp - 15, before.power + 10]);
    assert.equal(await page.locator('[data-upgrade="flurry"]').isDisabled(), true);
    assert.equal(await page.locator(`[data-upgrade="${branch === 'lightSpell2' ? 'greaterDamage' : 'magic'}"]`).isDisabled(), true, 'Earlier branch choices remain exclusive');
  }
  await page.evaluate(() => {
    resetGame(); gameOptions.doubleBattles = false;
    playerState.divinePoints = 200;
    ['damage', 'greaterDamage', 'doubleAttack', 'flurry'].forEach(buyUpgrade);
    playerState.hasStaff = true; playerState.criticalChance = 0;
    enterArea('sylvan'); showScreen('game');
    const enemy = ordinaryEnemies(areas.sylvan)[0];
    Object.assign(enemy, { defense: 2, attack: 1, controlMax: 10000 });
    startBattle(enemy);
    Math.random = () => .5;
    attackAction();
    pendingAttack.startedAt = performance.now() - attackTimingDuration / 2;
    pendingAttack.deadline = performance.now() + attackTimingDuration / 2;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z' }));
  });
  assert.equal(await page.evaluate(() => activeEnemy.controlMax - activeEnemy.control), 108, 'Perfect Attack is four spell hits, without an extra multiplier');
  assert.match(await page.locator('#battle-message').textContent(), /Flurry/);
  const checks = await page.evaluate(() => {
    const passed = [];
    const check = (condition, message) => { if (!condition) throw new Error(message); passed.push(message); };
    const strike = (bonus, random, critical = 0) => {
      window.clearTimeout(battleTimer); setBattleButtons(false); activeEnemy.control = 10000;
      playerState.criticalChance = critical; Math.random = () => random;
      attackAction(); resolvePlayerAttack(bonus);
      return 10000 - activeEnemy.control;
    };
    check(strike(.25, .05) === 162, 'Double Attack produces six Flurry hits');
    check(strike(.2, .05) === 68, 'Non-perfect attacks retain Double Attack damage');
    check(strike(0, .5) === 28, 'Missed timing stays a normal attack');
    check(strike(.25, .5, 1) === 228, 'Flurry retains critical hits');
    playerState.wither = true; witherAttackCount = 0;
    strike(.25, .5); check(witherAttackCount === 4, 'Milestones count four real Flurry hits');
    playerState.wither = false;
    window.clearTimeout(battleTimer); setBattleButtons(false); playerState.magic = true; activeEnemy.control = 10000;
    playerState.criticalChance = 0;
    soulSpellAction(); resolvePlayerAttack(.25);
    check(activeEnemy.control === 9997 && activeEnemy.stunTurns === 2, 'Soul Spell keeps its own damage and stun on perfect timing');
    window.clearTimeout(battleTimer); setBattleButtons(false);
    daggerTestMode.starfallUnlocked = true; activeEnemy.control = 10000;
    starfallAction(); resolvePlayerAttack(.25);
    check(activeEnemy.control === 9937, 'Starfall is not replaced with Flurry');
    window.clearTimeout(battleTimer); setBattleButtons(false);
    playerState.magic = false; playerState.upgrades.flurry = 0;
    check(strike(0, .05) === 56, 'Double Attack still works before purchasing Flurry');
    resetGame(); playerState.divinePoints = 200;
    ['damage', 'magic', 'lightSpell2', 'flurry'].forEach(buyUpgrade);
    playerState.hasStaff = true; playerState.criticalChance = 0;
    enterArea('sylvan'); showScreen('game');
    const enemy = ordinaryEnemies(areas.sylvan)[0]; Object.assign(enemy, { defense: 2, attack: 1, controlMax: 10000 });
    startBattle(enemy); Math.random = () => .5;
    lightSpellAction(); resolvePlayerAttack(.25);
    check(activeEnemy.control === 9892, 'Magic branch can purchase and trigger Flurry with Light Spell');
    window.clearTimeout(battleTimer); setBattleButtons(false);
    playerState.magic = false;
    const soul = ordinaryEnemies(areas.sylvan).find(enemy => enemy.visual === 'flying');
    battleEnemies.push(soul); chooseBattleTarget(soul);
    return passed;
  });
  await page.waitForFunction(() => readySylvanSprite('ground') && readySylvanSprite('flying'));
  await page.evaluate(() => { updateBattleEnemyDisplay(); updateBattleStats(); });
  const faces = page.locator('.multi-enemy-face');
  assert.equal(await faces.count(), 2);
  const styles = await faces.evaluateAll(elements => elements.map(element => ({
    height: element.getBoundingClientRect().height, color: getComputedStyle(element).backgroundColor,
    glow: getComputedStyle(element).boxShadow, clip: getComputedStyle(element).backgroundSize
  })));
  assert.ok(styles[1].height > styles[0].height, 'Flying portrait is larger than ground portrait');
  assert.ok(styles.every(style => style.color === 'rgba(0, 0, 0, 0)' && style.glow === 'none'), 'Both sprites stay clear against the shared battle backdrop without glow');
  assert.equal(await page.locator('#battle-screen .battle-panel').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(57, 57, 57)');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.locator('#battle-screen .battle-panel').screenshot({ path: path.join(os.tmpdir(), `split-path-flurry-visibility-${label}.png`) });
  await page.evaluate(() => { resetGame(); });
  assert.deepEqual(errors, []);
  console.log(`${label}: all three Flurry purchase routes, timing, damage, double attacks, critical hits, spell exclusions, hit counts and both portrait backdrops pass.`);
};
