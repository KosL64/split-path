// Postgame Kyle is a separate, repeatable encounter. None of this battle state is saved.
const kyleRematchRules = {
  health: 15000, attack: 1250, defense: 60, phaseTwoAt: 7500,
  witherEvery: 5, witherDamage: 50, summonLimit: 2, summonLevel: 100,
  wallHealth: 200, wallThorns: 5, curseRetaliation: 5,
  poisonChance: .5, poisonTurns: 3, poisonCap: 3, poisonRate: .02, lifeStealRate: .5
};
const kyleRematchVariants = {
  'magic/lifeSteal/greaterDefense': 'leechShield',
  'greaterDamage/greaterHealth/greaterDefense': 'foresight',
  'greaterDamage/lifeSteal/greaterDefense': 'toxicLeech',
  'greaterDamage/greaterHealth/thorns': 'thornStance',
  'magic/greaterHealth/greaterDefense': 'deathWager',
  'magic/greaterHealth/thorns': 'renewal',
  'magic/lifeSteal/thorns': 'drainingCurse',
  'greaterDamage/lifeSteal/thorns': 'thornWall'
};
const rematchAbilityNames = {
  leechShield: 'Leech Shield', foresight: 'Foresight', toxicLeech: 'Toxic Leech', thornStance: 'Thorn Stance',
  deathWager: "Death's Wager", renewal: 'Renewal', drainingCurse: 'Draining Curse', thornWall: 'Thorn Wall', basic: 'Strike'
};
let kyleRematch = null;

function ensureRematchKyle() {
  const castle = areas.pristineCastle;
  if (!areas.palaceUpper.enemies.find(enemy => enemy.id === 'kyle-boss')?.restored) {
    castle.enemies = castle.enemies.filter(enemy => !enemy.rematchKyle);
    return;
  }
  const existing = castle.enemies.find(enemy => enemy.rematchKyle);
  if (existing) { existing.level = 1000; return; }
  castle.enemies.push({ id: 'kyle-rematch', name: 'Kyle Rematch', kind: 'boss', visual: 'boss',
    originArea: 'pristineCastle', rematchKyle: true, level: 1000, attack: kyleRematchRules.attack,
    defense: kyleRematchRules.defense, maxHealth: kyleRematchRules.health,
    controlMax: kyleRematchRules.health, control: kyleRematchRules.health,
    x: 8 * config.tileSize, y: 8 * config.tileSize, spawnX: 8 * config.tileSize, spawnY: 8 * config.tileSize,
    width: 42, height: 48, stationary: true, restored: false, facing: 1, talked: false });
}

function rematchVariant(upgrades = playerState.upgrades) {
  const choices = [['magic', 'greaterDamage'], ['lifeSteal', 'greaterHealth'], ['greaterDefense', 'thorns']]
    .map(branch => branch.find(id => upgrades[id]));
  return kyleRematchVariants[choices.join('/')] || 'basic';
}

function beginKyleRematch(boss) {
  kyleRematch = { boss, variant: rematchVariant(), phase: 1, turn: 0, landedHits: 0, serial: 0,
    critBlocks: 0, stunEvades: 0, thornStance: false, curseActive: false, poison: [], healedPhases: new Set(),
    baseline: { maxHealth: playerState.maxHealth, restorePower: playerState.restorePower,
      defense: playerState.defense, health: playerState.health } };
  Object.assign(boss, { level: 1000, attack: kyleRematchRules.attack, defense: kyleRematchRules.defense,
    controlMax: kyleRematchRules.health, control: kyleRematchRules.health });
}

function updateKyleRematchPhase() {
  if (kyleRematch && kyleRematch.boss.control <= kyleRematchRules.phaseTwoAt) kyleRematch.phase = 2;
}

function renderKyleRematchStatus() {
  const panel = document.querySelector('#rematch-status');
  const retreat = document.querySelector('#rematch-retreat');
  panel.classList.toggle('hidden', !kyleRematch); retreat.classList.toggle('hidden', !kyleRematch);
  if (!kyleRematch) { panel.textContent = ''; return; }
  const state = kyleRematch;
  const next = [state.variant === 'drainingCurse' ? 'Light Spell' : 'Strike', 'Summon', rematchAbilityNames[state.variant]][state.turn % 3];
  const withered = state.baseline.maxHealth - playerState.maxHealth;
  panel.textContent = `Kyle Rematch · Phase ${state.phase} · ${rematchAbilityNames[state.variant]} · Next: ${next}. `
    + `Wither: ${state.landedHits % kyleRematchRules.witherEvery}/${kyleRematchRules.witherEvery} landed hits. `
    + `${withered} maximum health withered; healing cap ${playerState.maxHealth}. `
    + `Critical blocks: ${state.critBlocks}; stun evades: ${state.stunEvades}. `
    + (state.thornStance ? 'Physical retaliation active. ' : '')
    + (state.curseActive ? 'Draining Curse active. ' : '')
    + (state.poison.length ? `Poison stacks: ${state.poison.length}. ` : '')
    + 'Temporary effects end when you leave this battle.';
}

function cleanupKyleRematch(outcome) {
  if (!kyleRematch) return;
  const { baseline } = kyleRematch;
  kyleRematch = null;
  Object.assign(playerState, { maxHealth: baseline.maxHealth, restorePower: baseline.restorePower, defense: baseline.defense });
  playerState.health = outcome === 'retreat' ? baseline.health : Math.min(playerState.health, baseline.maxHealth);
  clearAttackTiming(); clearSkillChecks(); window.clearTimeout(battleTimer); window.clearTimeout(restorationTimer);
  battleTimer = null; restorationTimer = null; battleEnemies = []; activeEnemy = null;
  pendingBattleAction = null; targetPickerOpen = false; battleBusy = false; battleDefending = false;
  enemyPhaseInProgress = false; battleAttackBoost = 0; battleDefenseBoost = 0; extraLifeActive = false;
  renderKyleRematchStatus();
  renderBattlePresentation();
}

function endKyleRematch(outcome) {
  if (!kyleRematch) return;
  cleanupKyleRematch(outcome);
  finishBattleProgress(outcome);
  if (outcome === 'win') awardSaveSticker('rematch');
  contactLockedUntil = performance.now() + config.contactCooldown * 2;
  clearInteractionState(); updateHud(); updateCamera(); showScreen('game');
  showTemporaryPrompt(outcome === 'win' ? 'Kyle defeated! The Rematch sticker is yours. Challenge him again whenever you like.'
    : 'You leave the rematch. Your pre-battle health and permanent stats are restored.');
}

function continuePostgame() {
  clearAttackTiming(); clearSkillChecks(); window.clearTimeout(battleTimer); window.clearTimeout(restorationTimer);
  battleEnemies = []; activeEnemy = null; battleBusy = false; pendingBattleAction = null; targetPickerOpen = false;
  ensureRematchKyle(); contactLockedUntil = performance.now() + config.contactCooldown * 2;
  clearInteractionState(); updateHud(); showScreen('game');
  if (!animationFrameId) animationFrameId = requestAnimationFrame(gameLoop);
  showTemporaryPrompt('The kingdom is yours to explore. Kyle awaits a rematch in Pristine Castle.');
}

function rematchCriticalHit(target, critical) {
  if (critical && kyleRematch && target === kyleRematch.boss && kyleRematch.critBlocks > 0) {
    kyleRematch.critBlocks -= 1; return false;
  }
  return critical;
}

function applyBattleStun(target, turns) {
  if (kyleRematch && target === kyleRematch.boss && kyleRematch.stunEvades > 0) {
    kyleRematch.stunEvades -= 1; return false;
  }
  target.stunTurns = turns; return true;
}

function rematchHurt(amount, messages, source = kyleRematch?.boss) {
  playerState.health = Math.max(0, playerState.health - Math.max(0, Math.round(amount)));
  if (playerState.health === 0 && extraLifeActive) {
    extraLifeActive = false; playerState.health = effectivePlayerMaxHealth();
    if (playerState.upgrades.venom && source) applyPoison(source, 'Extra Life venom');
    messages.push('Extra Life restores your available health.');
  }
  return playerState.health > 0;
}

function rematchAttackRetaliation(targets, hitCount, physical, critical) {
  if (!kyleRematch) return true;
  let damage = 0;
  for (const target of targets) {
    if (target.rematchWall && target.thornWall) damage += kyleRematchRules.wallThorns * hitCount;
    if (target === kyleRematch.boss) {
      if (kyleRematch.thornStance && physical) damage += (critical ? 30 : 15) * hitCount;
      if (kyleRematch.curseActive) damage += kyleRematchRules.curseRetaliation * hitCount;
    }
  }
  const messages = [];
  if (damage) {
    rematchHurt(damage, messages);
    document.querySelector('#battle-message').textContent += ` Retaliation deals ${damage} damage. ${messages.join(' ')}`;
  }
  updateKyleRematchPhase();
  if (playerState.health <= 0) { showLoseScreen(); return false; }
  return true;
}

function livingRematchWall() { return livingBattleEnemies().find(enemy => enemy.rematchWall); }

function summonRematchEnemies() {
  const state = kyleRematch;
  const alive = livingBattleEnemies().filter(enemy => enemy.rematchSummon).length;
  const count = Math.min(state.phase === 2 ? 2 : 1, kyleRematchRules.summonLimit - alive);
  for (let index = 0; index < count; index++) {
    const stats = statsForLevel(kyleRematchRules.summonLevel);
    const serial = ++state.serial;
    const visual = serial % 2 ? 'ground' : 'flying';
    battleEnemies.push({ id: `rematch-summon-${serial}`, rematchSummon: true, kind: 'summon', visual,
      name: visual === 'ground' ? 'Summoned Cube' : 'Summoned Soul',
      battleLabel: `${visual === 'ground' ? 'Cube' : 'Soul'} ${serial}`, level: kyleRematchRules.summonLevel,
      attack: stats.attack, defense: stats.defense, controlMax: stats.health, control: stats.health,
      restored: false, poisonStacks: [], stunTurns: 0 });
  }
  return count ? `Kyle summons ${count} ${count === 1 ? 'ally' : 'allies'}.` : 'The summon limit is reached.';
}

function createRematchWall(thornWall) {
  if (livingRematchWall()) return 'Kyle maintains his existing shield.';
  const serial = ++kyleRematch.serial;
  battleEnemies.push({ id: `rematch-wall-${serial}`, rematchWall: true, thornWall, kind: 'shield', visual: 'ground',
    name: thornWall ? 'Thorn Wall' : 'Leech Shield', battleLabel: thornWall ? 'Thorn Wall' : 'Leech Shield',
    level: 1, attack: 0, defense: 2, controlMax: kyleRematchRules.wallHealth, control: kyleRematchRules.wallHealth,
    restored: false, poisonStacks: [], stunTurns: 0 });
  return 'Kyle creates a targetable ' + (thornWall ? 'Thorn Wall.' : 'Leech Shield.');
}

function rematchLandedHit(attacker, damage, messages) {
  const state = kyleRematch;
  if (attacker !== state.boss || damage <= 0 || state.boss.control <= 0) return;
  state.landedHits += 1;
  if (livingRematchWall()) { state.boss.defense += 1; messages.push('The shield raises Kyle\'s defense by 1.'); }
  if (['toxicLeech', 'drainingCurse'].includes(state.variant)) {
    const healed = Math.min(state.boss.controlMax - state.boss.control, Math.round(damage * kyleRematchRules.lifeStealRate));
    state.boss.control += healed; if (healed) messages.push(`Kyle steals ${healed} health.`);
  }
  if (state.variant === 'toxicLeech' && Math.random() < kyleRematchRules.poisonChance) {
    if (state.poison.length < kyleRematchRules.poisonCap) state.poison.push(kyleRematchRules.poisonTurns);
    messages.push('Kyle poisons you.');
  }
  if (state.landedHits % kyleRematchRules.witherEvery === 0) {
    rematchHurt(kyleRematchRules.witherDamage, messages);
    if (state.phase === 2) {
      playerState.maxHealth = Math.max(1, playerState.maxHealth - kyleRematchRules.witherDamage);
      playerState.health = Math.min(playerState.health, playerState.maxHealth);
      messages.push('Wither deals 50 damage and seals 50 maximum health for this battle.');
    } else messages.push('Wither deals 50 damage, ignoring defense.');
  }
}

function rematchStrike(attacker, messages, { stunTurns = 0, damageMultiplier = 1 } = {}) {
  const stars = summonedStars.filter(star => star.health > 0);
  const targetStar = stars.length && Math.random() < .45 ? stars[Math.floor(Math.random() * stars.length)] : null;
  if (!targetStar && playerState.upgrades.venom && Math.random() < .05) applyPoison(attacker, 'Venom');
  if (!targetStar && playerState.upgrades.dodge && Math.random() < .07) { messages.push('You dodge the attack!'); return; }
  const critical = rollCriticalHit();
  const base = Math.max(1, attacker.attack - (targetStar ? Math.round(targetStar.defense) : effectiveBattleDefense()));
  const guardedCritical = critical && !(!targetStar && battleDefending && playerState.strongDefend);
  const incoming = guardedCritical ? base * 2 : base;
  let damage = !targetStar && battleDefending && !guardedCritical ? Math.max(1, Math.round(incoming / 2)) : incoming;
  let reflected = 0;
  if (!targetStar && battleDefending && playerState.upgrades.reflect && Math.random() < .2) { damage = 0; reflected = Math.round(incoming * .4); }
  if (!targetStar && battleDefending && defendPlusBlockNext) { damage = 0; defendPlusBlockNext = false; }
  if (damage > 0 && damageMultiplier !== 1) damage = Math.max(1, Math.round(damage * damageMultiplier));
  if (targetStar) targetStar.health = Math.max(0, targetStar.health - damage);
  else { damage = applyCottonArmor(damage); rematchHurt(damage, messages, attacker); }
  const kingThorns = kingThornsDamageFor(attacker);
  const thorns = targetStar ? (playerState.upgrades.thornsAround ? Math.round(kingThorns * .40) : 0) : kingThorns;
  if (playerState.upgrades.spikyInjection && thorns > 0) applyPoison(attacker, 'Spiky Injection', .009);
  attacker.control = Math.max(0, attacker.control - reflected - thorns);
  updateKyleRematchPhase();
  const light = attacker === kyleRematch.boss && kyleRematch.variant === 'drainingCurse';
  const stunning = !targetStar && stunTurns > 0 && damage > 0;
  if (stunning) enemyStunTurns = stunTurns;
  messages.push(`${attacker.name} uses ${stunTurns ? 'Stunning Strike' : light ? 'Light Spell' : 'Strike'} on ${targetStar ? targetStar.name : 'the King'} for ${damage} damage${guardedCritical ? ' (critical)' : ''}.${stunning ? ` The King is stunned for ${stunTurns} turns.` : ''}${targetStar && targetStar.health === 0 ? ` ${targetStar.name} falls!` : ''}`);
  if (!targetStar) rematchLandedHit(attacker, damage, messages);
}

function rematchAreaStrike(attacker, messages) {
  if (playerState.upgrades.venom && Math.random() < .05) applyPoison(attacker, 'Venom');
  if (playerState.upgrades.dodge && Math.random() < .07) { messages.push('You dodge Kyle\'s area attack.'); return; }
  const critical = rollCriticalHit();
  const base = Math.max(1, attacker.attack - effectiveBattleDefense());
  const guardedCritical = critical && !(battleDefending && playerState.strongDefend);
  const incoming = guardedCritical ? base * 2 : base;
  let kingDamage = battleDefending && !guardedCritical ? Math.max(1, Math.round(incoming / 2)) : incoming;
  let reflected = 0;
  if (battleDefending && playerState.upgrades.reflect && Math.random() < .2) { kingDamage = 0; reflected = Math.round(incoming * .4); }
  if (battleDefending && defendPlusBlockNext) { kingDamage = 0; defendPlusBlockNext = false; }
  kingDamage = applyCottonArmor(kingDamage);
  rematchHurt(kingDamage, messages, attacker);
  const kingThorns = kingThornsDamageFor(attacker);
  if (playerState.upgrades.spikyInjection && kingThorns > 0) applyPoison(attacker, 'Spiky Injection', .009);
  attacker.control = Math.max(0, attacker.control - reflected - kingThorns);
  updateKyleRematchPhase();
  messages.push(`Kyle uses Area Attack on the King for ${kingDamage} damage${guardedCritical ? ' (critical)' : ''}.`);
  if (kingThorns + reflected) messages.push(`The King's defenses reflect ${kingThorns + reflected} damage.`);
  rematchLandedHit(attacker, kingDamage, messages);
  for (const star of summonedStars.filter(candidate => candidate.health > 0)) {
    const starBase = Math.max(1, attacker.attack - Math.round(star.defense));
    const starDamage = critical ? starBase * 2 : starBase;
    star.health = Math.max(0, star.health - starDamage);
    const starThorns = playerState.upgrades.thornsAround
      ? Math.max(0, Math.round(kingThorns * .40)) : 0;
    if (playerState.upgrades.spikyInjection && starThorns > 0) applyPoison(attacker, 'Spiky Injection', .009);
    attacker.control = Math.max(0, attacker.control - starThorns);
    messages.push(`Area Attack hits ${star.name} for ${starDamage} damage.${starThorns ? ` Its thorns reflect ${starThorns} damage.` : ''}${star.health === 0 ? ` ${star.name} falls!` : ''}`);
  }
}

function kyleRematchSpecial(messages) {
  const state = kyleRematch;
  switch (state.variant) {
    case 'leechShield': messages.push(createRematchWall(false)); break;
    case 'thornWall': messages.push(createRematchWall(true)); break;
    case 'foresight':
      state.critBlocks = 2; state.stunEvades = 1;
      messages.push('Kyle readies Foresight: two critical hits blocked and one stun evaded.'); break;
    case 'toxicLeech': {
      const damage = Math.max(1, Math.round(playerState.maxHealth * .02));
      rematchHurt(damage, messages); rematchLandedHit(state.boss, damage, messages);
      messages.push(`Toxic Leech deals ${damage} damage (2% of your healing cap).`); break;
    }
    case 'thornStance': state.thornStance = !state.thornStance;
      messages.push(`Kyle turns physical retaliation ${state.thornStance ? 'on' : 'off'}.`); break;
    case 'deathWager':
      if (Math.random() < (state.phase === 2 ? .1 : .05)) {
        rematchHurt(playerState.health, messages); messages.push("Death's Wager lands!");
      } else messages.push("Death's Wager misses.");
      break;
    case 'renewal':
      if (!state.healedPhases.has(state.phase)) {
        state.healedPhases.add(state.phase); state.boss.control = state.boss.controlMax;
        messages.push(`Kyle fully heals: phase ${state.phase}'s Renewal is spent.`);
      } else messages.push('This phase\'s Renewal has already been spent.');
      break;
    case 'drainingCurse':
      state.curseActive = true; playerState.restorePower = Math.max(1, playerState.restorePower - 1);
      playerState.defense = Math.max(1, playerState.defense - 1);
      messages.push('Draining Curse: all hits on Kyle retaliate; your attack and defense fall by 1.'); break;
    default: rematchStrike(state.boss, messages);
  }
}

function kyleRematchEnemyTurn() {
  if (!kyleRematch || currentScreen !== 'battle') return;
  const state = kyleRematch;
  const phantomDodge = daggerTestMode.phantomReflexReady;
  daggerTestMode.phantomReflexReady = false;
  updateKyleRematchPhase();
  const messages = [];
  // Snapshot prevents freshly summoned creatures from attacking on their arrival turn.
  for (const attacker of [...livingBattleEnemies()]) {
    if (attacker.rematchWall) continue;
    if (attacker.stunTurns > 0) {
      if (attacker === state.boss && Math.random() < 0.70) {
        const escapedTurns = attacker.stunTurns;
        attacker.stunTurns = 0;
        messages.push(`Kyle breaks free of the stun and shakes off the remaining ${escapedTurns} turn${escapedTurns === 1 ? '' : 's'}.`);
      } else {
        attacker.stunTurns--;
        messages.push(`${attacker.name} is stunned.`);
        continue;
      }
    }
    if (phantomDodge) { messages.push(`Phantom Reflex lets you completely dodge ${attacker.name}'s attack.`); continue; }
    if (attacker === state.boss) {
      state.turn++;
      const move = state.turn % 3;
      const attackRoll = Math.random();
      if (attackRoll < .20) rematchStrike(attacker, messages, { stunTurns: 3, damageMultiplier: .5 });
      else if (attackRoll < .45) rematchAreaStrike(attacker, messages);
      else if (move === 2) messages.push(summonRematchEnemies());
      else if (move === 0) kyleRematchSpecial(messages);
      else rematchStrike(attacker, messages);
    } else rematchStrike(attacker, messages);
    if (playerState.health <= 0 || state.boss.control <= 0) break;
  }
  if (playerState.health > 0) {
    const damage = Math.max(1, Math.round(state.baseline.maxHealth * kyleRematchRules.poisonRate));
    if (state.poison.length) {
      rematchHurt(damage * state.poison.length, messages); messages.push(`Poison deals ${damage * state.poison.length} damage.`);
      state.poison = state.poison.map(turns => turns - 1).filter(Boolean);
    }
  }
  battleDefending = false;
  document.querySelector('#battle-message').textContent += ' ' + messages.join(' ');
  if (playerState.health <= 0) { showLoseScreen(); return; }
  tickBattlePoison(); updateBattleStats();
  if (battleEnemies.some(enemy => !enemy.restored && enemy.control <= 0)) finishKyleRematch(false);
  else if (enemyStunTurns > 0) {
    enemyStunTurns -= 1;
    document.querySelector('#battle-message').textContent += ' The King is stunned and loses this turn.';
    setBattleButtons(true);
    battleTimer = window.setTimeout(() => {
      battleTimer = null;
      if (currentScreen !== 'battle' || !kyleRematch) return;
      processSummonedStarTurn();
      if (currentScreen === 'battle' && kyleRematch) kyleRematchEnemyTurn();
    }, 650);
  } else setBattleButtons(false);
}

function finishKyleRematch(advanceEnemyTurn) {
  if (!kyleRematch) return;
  if (playerState.health <= 0) { showLoseScreen(); return; }
  if (kyleRematch.boss.control <= 0) { endKyleRematch('win'); return; }
  clearAttackTiming(); clearSkillChecks(); window.clearTimeout(battleTimer);
  battleEnemies = battleEnemies.filter(enemy => enemy === kyleRematch.boss || enemy.control > 0);
  if (!livingRematchWall()) kyleRematch.boss.defense = kyleRematchRules.defense;
  if (!battleEnemies.includes(activeEnemy)) activeEnemy = kyleRematch.boss;
  updateBattleEnemyDisplay(); updateBattleStats();
  document.querySelector('#battle-message').textContent += ' Summoned targets cleared. No Divine Points are awarded.';
  if (advanceEnemyTurn) queueEnemyTurn(); else setBattleButtons(false);
}
