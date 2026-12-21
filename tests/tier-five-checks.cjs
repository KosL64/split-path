const assert = require('node:assert/strict');

module.exports = async function verifyTierFive(page, label) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const checks = await page.evaluate(() => {
    const passed = [];
    const check = (value, message) => { if (!value) throw new Error(message); passed.push(message); };
    const stop = () => { clearTimeout(battleTimer); clearTimeout(restorationTimer); cancelAnimationFrame(animationFrameId); animationFrameId = null; };
    const fresh = () => { stop(); resetGame(); saveSession = createSaveSession(); activeSaveSlot = null; gameOptions.doubleBattles = false; playerState.divinePoints = 1000; playerState.hasStaff = true; Math.random = () => .99; };
    const buy = route => { route.forEach(id => { buyUpgrade(id); check(playerState.upgrades[id] === 1, `Purchase ${id} through its prerequisites`); }); };
    const physical = ['damage', 'greaterDamage', 'doubleAttack', 'flurry'];
    const magic = ['damage', 'magic', 'lightSpell2', 'flurry'];
    const routes = {
      areaAttack: physical, comboMomentum: physical, darkSpell: magic, multiSpell: magic,
      divineOverflow: ['health', 'lifeSteal', 'wither', 'poison'],
      seasonedVeteran: ['health', 'greaterHealth', 'strengthen', 'healOverTime', 'strengthen2', 'healOverTime2'],
      permaGuard: ['defense', 'greaterDefense', 'defendPlus'],
      globalDefense: ['defense', 'greaterDefense', 'defendPlus'],
      cottonArmor: ['defense', 'greaterDefense', 'defendPlus'],
      permaSpike: ['defense', 'thorns', 'reflect'],
      thornsAround: ['defense', 'thorns', 'reflect'],
      spikyInjection: ['defense', 'thorns', 'reflect']
    };
    for (const [id, route] of Object.entries(routes)) {
      fresh(); buyUpgrade(id); check(!playerState.upgrades[id] && playerState.divinePoints === 1000, `${id} cannot bypass prerequisites`);
      buy([...route, id]);
      const points = playerState.divinePoints; buyUpgrade(id);
      check(playerState.divinePoints === points, `${id} cannot charge twice`);
      const saved = captureSave(); check(validSave(saved), `${id} save validates`);
      resetGame(); restoreSave(saved);
      check(playerState.upgrades[id] === 1 && playerState.divinePoints === points, `${id} survives save/load`);
    }
    fresh(); buy([...physical, 'areaAttack']); buyUpgrade('comboMomentum');
    check(!playerState.upgrades.comboMomentum, 'Physical tier five choice remains exclusive');
    fresh(); buy(['defense', 'greaterDefense', 'defendPlus', 'permaGuard', 'cottonArmor']); buyUpgrade('globalDefense');
    check(!playerState.upgrades.globalDefense, 'Defense tier five permits only two choices');
    fresh(); buy(['defense', 'thorns', 'reflect', 'permaSpike', 'thornsAround']); buyUpgrade('spikyInjection');
    check(!playerState.upgrades.spikyInjection, 'Thorns tier five permits only two choices');

    const rematch = () => {
      fresh(); areas.palaceUpper.enemies.find(e => e.id === 'kyle-boss').restored = true;
      ensureRematchKyle(); enterArea('pristineCastle'); showScreen('game');
      playerState.maxHealth = playerState.health = 10000; playerState.defense = 20; playerState.criticalChance = 0;
      startBattle(areas.pristineCastle.enemies.find(e => e.rematchKyle)); stop();
      return kyleRematch.boss;
    };
    let boss = rematch(); boss.attack = 100;
    playerState.upgrades.permaGuard = playerState.upgrades.cottonArmor = 1;
    battlePermaGuardBonus = 10;
    summonedStars = [{ name: 'Defense Star', role: 'defense', health: 1000, maxHealth: 1000, defense: 10 }];
    rematchStrike(boss, []);
    check(playerState.health === 9945 && cottonArmorHitsTaken === 1, 'Rematch strike applies guard, star support, and Cotton Armor');
    rematchAreaStrike(boss, []);
    check(playerState.health === 9890 && summonedStars[0].health === 910 && cottonArmorHitsTaken === 2, 'Rematch area attack uses the same King defense and damages stars');
    rematchStrike(boss, []); rematchStrike(boss, []);
    check(playerState.health === 9770 && cottonArmorHitsTaken === 3, 'Cotton Armor protects only the first three damaging King hits');
    playerState.thorns = true; playerState.upgrades.thornsAround = playerState.upgrades.spikyInjection = 1;
    battlePermaSpikeBonus = .5;
    const control = boss.control; rematchStrike(boss, []);
    check(boss.control === control - 40 && boss.poisonStacks.some(stack => stack.rate === .009), 'Rematch thorns include Perma Spike and Spiky Injection');
    boss = rematch(); boss.attack = 100;
    summonedStars = [{ name: 'Attack Star', role: 'attack', health: 1000, maxHealth: 1000, defense: 10 }];
    const health = playerState.health; Math.random = () => .1;
    rematchStrike(boss, [], { stunTurns: 3, damageMultiplier: .5 });
    check(playerState.health === health && summonedStars[0].health === 955 && enemyStunTurns === 0 && kyleRematch.landedHits === 0,
      'Stunning strike can target a star without stunning or Withering the King');
    Math.random = () => .99; playerState.upgrades.cottonArmor = 1; battleDefending = true; defendPlusBlockNext = true;
    rematchStrike(boss, []);
    check(cottonArmorHitsTaken === 0, 'Blocked hits do not consume Cotton Armor');
    endKyleRematch('retreat');

    boss = rematch(); buy([...magic, 'darkSpell', 'multiSpell']);
    darkSpellAction();
    check(pendingAttack?.darkSpell && pendingAttack.power === currentAttackPower() * 2, 'Dark Spell queues its Kyle-specific damage');
    const darkControl = boss.control; resolvePlayerAttack(); stop();
    check(boss.control < darkControl, 'Dark Spell resolves through the normal attack flow');
    setBattleButtons(false); multiSpellAction();
    check(summonedStars.length === 3 && summonedStars.every(star => star.health > 0), 'Multi Spell summons three living stars');
    const stars = summonedStars; setBattleButtons(false); multiSpellAction();
    check(summonedStars === stars, 'Multi Spell cannot replace living stars');
    buy(['defense', 'greaterDefense', 'defendPlus', 'permaGuard']);
    for (let index = 0; index < 10; index++) { setBattleButtons(false); defendAction(); stop(); }
    check(battlePermaGuardBonus === 15, 'Repeated Defend respects the +15 Perma Guard cap');
    playerState.upgrades.seasonedVeteran = 1;
    let rematchMax = playerState.maxHealth;
    endKyleRematch('retreat'); stop();
    check(!seasonedVeteranBattleBonus && playerState.maxHealth === rematchMax && !summonedStars.length && !battlePermaGuardBonus,
      'Rematch retreat clears stars and guard without Veteran growth');
    startBattle(areas.pristineCastle.enemies.find(e => e.rematchKyle)); stop();
    kyleRematch.boss.control = 0; finishRestoration(); stop();
    check(seasonedVeteranBattleBonus === 1 && playerState.maxHealth === rematchMax + 1, 'Rematch victory grants one Veteran health');
    startBattle(areas.pristineCastle.enemies.find(e => e.rematchKyle)); stop();
    playerState.health = 0; showLoseScreen(); stop();
    check(seasonedVeteranBattleBonus === 1 && playerState.maxHealth === rematchMax + 1, 'Rematch loss preserves the earned bonus without adding another');

    fresh(); buy([...routes.seasonedVeteran, 'seasonedVeteran']);
    const baselineHealth = playerState.maxHealth;
    const encounter = () => {
      enterArea('sylvan'); showScreen('game');
      const enemy = areas.sylvan.enemies.find(e => !e.restored && e.visual === 'ground');
      startBattle(enemy); stop(); return enemy;
    };
    const temporary = () => {
      battleTemporaryHealth = 30; playerState.health += 30; battlePermaGuardBonus = 15;
      battlePermaSpikeBonus = .5; comboMomentumBonus = .2; battleDefenseBoost = .3;
      summonedStars = [{ name: 'Star', role: 'defense', health: 30, maxHealth: 30, defense: 5 }];
    };
    const clean = () => !summonedStars.length && !battleTemporaryHealth && !battlePermaGuardBonus && !battlePermaSpikeBonus && !comboMomentumBonus && !battleDefenseBoost;
    encounter(); temporary(); runFromBattle();
    check(playerState.maxHealth === baselineHealth && !seasonedVeteranBattleBonus && clean(), 'Escape clears temporary state without Veteran growth');
    encounter(); temporary(); playerState.health = 0; showLoseScreen();
    check(playerState.maxHealth === baselineHealth && !seasonedVeteranBattleBonus && clean(), 'Loss clears temporary state without Veteran growth');
    revivePlayerAtAreaStart();
    for (let index = 0; index < 6; index++) {
      const enemy = encounter(); temporary(); enemy.control = 0; finishRestoration(); stop();
      check(seasonedVeteranBattleBonus === Math.min(5, index + 1) && clean(), 'Victory grants Veteran health once and clears temporary state');
    }
    check(playerState.maxHealth === baselineHealth + 5, 'Veteran growth caps at five victories');
    const saved = captureSave(); resetGame(); restoreSave(saved);
    check(seasonedVeteranBattleBonus === 5 && playerState.maxHealth === baselineHealth + 5, 'Veteran cap and permanent health persist');

    // Old completed saves in all slots must retain Kyle, the rematch, and stickers.
    areas.palaceUpper.enemies.find(e => e.id === 'kyle-boss').restored = true;
    areas.palaceUpper.healed = true; ensureRematchKyle(); saveSession.stickers.add('kyle-defeated');
    const completedSave = captureSave();
    delete completedSave.kyleVictoryResetRevision; delete completedSave.kyleVictoryResetApplied;
    const original = JSON.stringify(completedSave);
    for (let slot = 0; slot < 4; slot++) {
      resetGame(); restoreSave(completedSave, slot);
      check(areas.palaceUpper.enemies.find(e => e.id === 'kyle-boss').restored && areas.palaceUpper.healed
        && areas.pristineCastle.enemies.some(e => e.rematchKyle) && saveSession.stickers.has('kyle-defeated'), `Legacy slot ${slot + 1} keeps Kyle victory`);
    }
    check(JSON.stringify(completedSave) === original, 'Restoring never mutates the supplied save');
    stop(); resetGame(); showScreen('game');
    return passed;
  });
  assert.deepEqual(errors, [], `${label}: no runtime errors`);
  console.log(`${label}: ${checks.length} tier-five purchase, rematch defense, targeting, cleanup, victory growth and legacy-save checks pass.`);
};
