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
  renderSummonedStars();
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

function renderSummonedStars() {
  const panel = document.querySelector('#summoned-stars');
  const formation = document.querySelector('#battle-summon-formation');
  panel.replaceChildren();
  formation.replaceChildren();
  const active = summonedStars.length > 0;
  panel.classList.toggle('hidden', !active);
  formation.classList.toggle('hidden', !active);
  if (!active) return;
  summonedStars.forEach((star, index) => {
    const card = document.createElement('div');
    card.className = `summoned-star-card role-${star.role}` + (star.health <= 0 ? ' fallen' : '');
    const title = document.createElement('strong');
    title.textContent = `Star ${index + 1}${star.health <= 0 ? ' · fallen' : ''}`;
    const roleNames = { attack: 'Attack', heal: 'Health', defense: 'Defense' };
    const starButton = document.createElement('button');
    starButton.type = 'button';
    starButton.className = `summoned-star-token role-${star.role}`;
    starButton.setAttribute('aria-label', `Star ${index + 1} mode: ${roleNames[star.role]}. Tap to change mode.`);
    starButton.title = `${roleNames[star.role]} mode · tap to change`;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('aria-hidden', 'true');
    const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    const [points, innerRadius] = [[4, 19], [12, 33], [5, 22]][index % 3];
    const coords = [];
    for (let point = 0; point < points * 2; point += 1) {
      const angle = -Math.PI / 2 + point * Math.PI / points;
      const radius = point % 2 === 0 ? 46 : innerRadius;
      coords.push(`${50 + Math.cos(angle) * radius},${50 + Math.sin(angle) * radius}`);
    }
    polygon.setAttribute('points', coords.join(' '));
    svg.append(polygon);
    starButton.append(svg);
    starButton.disabled = star.health <= 0 || battleBusy || targetPickerOpen || currentScreen !== 'battle';
    const cycleRole = () => {
      const modes = ['attack', 'heal', 'defense'];
      star.role = modes[(modes.indexOf(star.role) + 1) % modes.length];
      updateBattleStats();
    };
    starButton.addEventListener('click', cycleRole);
    const stageStar = starButton.cloneNode(true);
    stageStar.classList.add('battle-front-star');
    stageStar.disabled = star.health <= 0 || battleBusy || targetPickerOpen || currentScreen !== 'battle';
    stageStar.addEventListener('click', cycleRole);
    formation.append(stageStar);
    const meter = document.createElement('meter');
    meter.min = 0; meter.max = star.maxHealth; meter.value = Math.max(0, star.health);
    const health = document.createElement('span');
    health.className = 'summoned-star-health';
    health.textContent = `${Math.max(0, star.health)} / ${star.maxHealth} health · ${star.defense} defense`;
    const mode = document.createElement('span');
    mode.className = 'summoned-star-mode';
    mode.textContent = roleNames[star.role];
    card.append(title, mode, meter, health);
    panel.append(card);
  });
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
  finishBattleProgress('retreat');
  clearAttackTiming(); clearSkillChecks(); window.clearTimeout(battleTimer); window.clearTimeout(restorationTimer);
  battleTimer = null; restorationTimer = null; battleEnemies = []; activeEnemy = null;
  battleDefending = false; battleBusy = false; pendingBattleAction = null; targetPickerOpen = false;
  enemyPhaseInProgress = false; extraLifeActive = false; keys.clear();
  enterArea(currentAreaId); contactLockedUntil = performance.now() + 2500;
  updateCamera(); showScreen('game');
  showTemporaryPrompt('You escaped to safety. Your remaining health is unchanged.');
  return true;
}
