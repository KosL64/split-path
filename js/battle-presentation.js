// Live battle UI matching Luciano's reference; combat rules stay in game.js.
function drawBattleKing() {
  const portrait = document.querySelector('#battle-player');
  const resolution = `${portrait.width}x${portrait.height}`;
  if (portrait.dataset.artworkResolution === resolution) return;
  const painter = portrait.getContext('2d');
  painter.clearRect(0, 0, portrait.width, portrait.height);
  painter.save();
  painter.scale(portrait.width / 104, portrait.height / 150);
  painter.translate(14, 18);
  drawKingArtwork(painter, 'front');
  painter.restore();
  portrait.dataset.artworkResolution = resolution;
}

function renderBattlePresentation() {
  const screen = document.querySelector('#battle-screen');
  const inBattle = currentScreen === 'battle';
  const phaseTwo = inBattle && kyleRematch?.phase === 2;
  screen.classList.toggle('rematch-phase-two', !!phaseTwo);
  const particles = document.querySelector('#battle-particles');
  if (phaseTwo && !particles.childElementCount) {
    // Fixed visual positions never consume the random numbers used by combat.
    for (let index = 0; index < 12; index++) {
      const mote = document.createElement('span');
      mote.style.left = `${(index * 37 + 9) % 100}%`;
      mote.style.setProperty('--mote-time', `${6 + index % 5}s`);
      mote.style.setProperty('--mote-delay', `${-index * .7}s`);
      mote.style.setProperty('--mote-drift', `${index % 2 ? 20 : -20}px`);
      particles.append(mote);
    }
  }
  particles.hidden = !phaseTwo;
  const living = livingBattleEnemies();
  const bossEncounter = !!kyleRematch || battleEnemies.some(enemy => enemy.kind === 'boss');
  const run = document.querySelector('#battle-run');
  run.classList.toggle('hidden', !inBattle || bossEncounter);
  run.disabled = battleBusy || targetPickerOpen || !!pendingAttack || !!activeSkillCheck || !living.length;
  document.querySelectorAll('.multi-enemy-card').forEach(card => { card.disabled = battleBusy; });
  document.querySelectorAll('#battle-screen meter').forEach(meter => {
    const ratio = Math.max(0, Math.min(1, (meter.value - meter.min) / Math.max(1, meter.max - meter.min)));
    meter.style.setProperty('--meter-fill', `${ratio * 100}%`);
  });
  document.querySelector('#battle-encounter-label').textContent = kyleRematch
    ? `Kyle Rematch · Lv 1000 · Phase ${kyleRematch.phase}`
    : living.length > 1 ? `${living.length} enemies · ${targetPickerOpen ? 'Choose a target' : 'Multi battle'}`
    : bossEncounter ? activeEnemy?.name || 'Boss encounter'
    : `Solo encounter${!gameOptions.doubleBattles ? ' · Multi Battles off' : ''}`;
  if (inBattle) drawBattleKing();
}

function runFromBattle() {
  if (currentScreen !== 'battle' || kyleRematch || battleEnemies.some(enemy => enemy.kind === 'boss')
    || battleBusy || targetPickerOpen || pendingAttack || activeSkillCheck) return false;
  for (const enemy of battleEnemies) {
    if (!enemy.restored) enemy.control = enemy.controlMax;
    enemy.poisonStacks = []; enemy.stunTurns = 0; enemy.chasing = false;
    enemy.route = []; enemy.routeUntil = 0; enemy.movingUntil = 0;
    delete enemy.chasedCubeId;
  }
  clearAttackTiming(); clearSkillChecks(); window.clearTimeout(battleTimer); window.clearTimeout(restorationTimer);
  battleTimer = null; restorationTimer = null; battleEnemies = []; activeEnemy = null;
  battleDefending = false; battleBusy = false; pendingBattleAction = null; targetPickerOpen = false;
  enemyPhaseInProgress = false; extraLifeActive = false; keys.clear();
  enterArea(currentAreaId); contactLockedUntil = performance.now() + 2500;
  updateCamera(); showScreen('game');
  showTemporaryPrompt('You escaped to safety. Your remaining health is unchanged.');
  return true;
}
