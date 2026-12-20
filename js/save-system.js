// Four independent browser-local saves. Only durable world state crosses a reload.
const saveVersion = 1;
const saveKey = index => `split-path.save.v${saveVersion}.${index + 1}`;
let activeSaveSlot = null;
let saveSession = null;
let loadingSave = false;
let saveConfirmation = null;
let saveStatusTimer = null;
let saveStorageFailed = false;
const memorySaveSlots = Array(4).fill(null);
const volatileSaveSlots = new Set();
let cachedNpcRoster = null;
const savedEnemyFields = (`id name kind visual originArea level attack defense maxHealth controlMax control
  x y width height spawnX spawnY restored relocated permanentResident facing talked stationary earlyKyle regionBoss
  villageSlot homeAreaId villageX villageY plainsFirstCubeDialogueSaid plainsFollowupDialogueSaid
  villageBadDaySaid villageLeftAfterBadDay villageApologyReady villageApologySaid rematchKyle`).split(/\s+/);

function createSaveSession({ createdAt = Date.now(), stickers = [], introComplete = false, talkedNpcIds = [], stickerRosterSignatures = {} } = {}) {
  return {
    createdAt,
    stickers: new Set(stickers),
    introComplete,
    talkedNpcIds: new Set(talkedNpcIds),
    stickerRosterSignatures: new Map(Object.entries(stickerRosterSignatures))
  };
}

function talkableNpcRosterIds() {
  if (cachedNpcRoster) return [...cachedNpcRoster];
  const ids = new Set(Object.values(areas).flatMap(area => area.enemies)
    .filter(enemy => !enemy.regionBoss && !enemy.earlyKyle && !enemy.rematchKyle)
    .map(enemy => enemy.id));
  ids.add(azureCliffVisitorNpcId);
  // Released villagers are created after guardians are beaten; include all of them up front.
  for (const [region, definition] of Object.entries(regionalBossDefinitions)) {
    for (let index = 0; index < definition.cubes + definition.souls; index += 1) ids.add(`${region}-released-${index}`);
  }
  cachedNpcRoster = [...ids].sort();
  return [...cachedNpcRoster];
}

function talkableNpcRosterSignature() {
  return JSON.stringify(talkableNpcRosterIds());
}

function removeStaleNpcSticker(data) {
  if (!data.stickers.includes('introverts-fear')) return false;
  if (data.stickerRosterSignatures?.['introverts-fear'] === talkableNpcRosterSignature()) return false;
  data.stickers = data.stickers.filter(id => id !== 'introverts-fear');
  if (data.stickerRosterSignatures) delete data.stickerRosterSignatures['introverts-fear'];
  return true;
}

function saveTalkedNpcIds(data) {
  const ids = new Set(data.talkedNpcIds || []);
  Object.values(data.world).flatMap(area => area.enemies).forEach(enemy => {
    if (enemy.talked) ids.add(enemy.id);
  });
  if (data.world.palaceUpper?.enemies.some(enemy => enemy.id === 'kyle-boss' && enemy.restored)) ids.add('kyle-boss');
  return [...ids];
}

function saveNotice(message, persistent = false) {
  window.clearTimeout(saveStatusTimer);
  document.querySelector('#save-status').textContent = message;
  if (!persistent) saveStatusTimer = window.setTimeout(() => { document.querySelector('#save-status').textContent = ''; }, 4000);
}

function storageFailure() {
  saveStorageFailed = true;
  const message = 'Browser storage is unavailable. Changes will only last until this page closes. Existing saves have not been deleted.';
  document.querySelector('#save-storage-note').textContent = message;
  saveNotice(message, true);
}

function validSave(data) {
  if (!data || data.version !== saveVersion || ![undefined, 1].includes(data.defenseBonusRevision) || !data.playerState || !data.world || !data.player
    || !areas[data.areaId] || typeof data.introComplete !== 'boolean' || typeof data.completed !== 'boolean'
    || !Number.isFinite(data.createdAt) || !Number.isFinite(data.updatedAt)
    || Object.keys(data.world).some(id => !areas[id])
    || !Array.isArray(data.stickers) || data.stickers.some(id => typeof id !== 'string' || id.length > 48 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
    || !Number.isInteger(data.storyIndex) || data.storyIndex < 0 || data.storyIndex >= storySlides.length) return false;
  if (data.seasonedVeteranBattleBonus !== undefined
    && (!Number.isInteger(data.seasonedVeteranBattleBonus) || data.seasonedVeteranBattleBonus < 0 || data.seasonedVeteranBattleBonus > 5)) return false;
  if (data.tier5PermanentBonusesApplied !== undefined && typeof data.tier5PermanentBonusesApplied !== 'boolean') return false;
  if (data.kyleVictoryResetApplied !== undefined && typeof data.kyleVictoryResetApplied !== 'boolean') return false;
  if (data.kyleVictoryResetRevision !== undefined
    && (!Number.isInteger(data.kyleVictoryResetRevision) || data.kyleVictoryResetRevision < 1 || data.kyleVictoryResetRevision > 2)) return false;
  const primitive = value => ['string', 'boolean'].includes(typeof value) || (Number.isFinite(value) && Math.abs(value) <= 10000000);
  for (const [key, value] of Object.entries(playerState)) {
    if (key === 'upgrades') continue;
    if (typeof data.playerState[key] !== typeof value || !primitive(data.playerState[key])) return false;
    if (typeof value === 'number' && data.playerState[key] < 0) return false;
  }
  if (!data.playerState.upgrades || Object.keys(data.playerState.upgrades).some(key => !(key in playerState.upgrades))
    || !Object.keys(playerState.upgrades).every(key => [0, 1].includes(data.playerState.upgrades[key] ?? 0))
    || data.playerState.maxHealth < 1 || data.playerState.health > data.playerState.maxHealth) return false;
  if ((data.talkedNpcIds !== undefined && (!Array.isArray(data.talkedNpcIds) || data.talkedNpcIds.some(id => typeof id !== 'string')))
    || (data.stickerRosterSignatures !== undefined && (!data.stickerRosterSignatures || typeof data.stickerRosterSignatures !== 'object'
      || Object.values(data.stickerRosterSignatures).some(signature => typeof signature !== 'string')))) return false;
  if (!['x', 'y', 'facing'].every(key => Number.isFinite(data.player[key]))
    || !['front', 'back', 'side'].includes(data.player.view)
    || Math.abs(data.player.x) > 100000 || Math.abs(data.player.y) > 100000) return false;
  if (!data.castle || typeof data.castle.exitCleared !== 'boolean' || !data.regions || !data.dialogue
    || !Array.isArray(data.dialogue.restoredAreas) || data.dialogue.restoredAreas.some(id => !areas[id])) return false;
  if (![data.dialogue.firstCube, data.dialogue.specialResident, data.dialogue.friendAskedBy].every(id => id === null || typeof id === 'string')
    || typeof data.dialogue.friendThanks !== 'boolean') return false;
  const ids = new Set();
  const knownNpcIds = new Set(talkableNpcRosterIds());
  const newMountainAreas = new Set([...azureMountainFloors, 'azurePeak']);
  for (const [areaId, area] of Object.entries(areas)) {
    const state = data.world[areaId];
    if (!state) {
      if (!newMountainAreas.has(areaId)) return false;
      continue;
    }
    if (typeof state.healed !== 'boolean' || !Array.isArray(state.enemies) || state.enemies.length > 200) return false;
    for (const enemy of state.enemies) {
      if (!enemy || typeof enemy.id !== 'string' || ids.has(enemy.id) || !areas[enemy.originArea]
        || !['ground', 'flying', 'boss'].includes(enemy.visual) || typeof enemy.restored !== 'boolean'
        || !['x', 'y', 'width', 'height'].every(key => Number.isFinite(enemy[key]))
        || enemy.width <= 0 || enemy.height <= 0
        || Object.entries(enemy).some(([key, value]) => !savedEnemyFields.includes(key) || !primitive(value))) return false;
      ids.add(enemy.id);
    }
    // Accept old saves missing newly-added NPCs; unknown ordinary IDs still indicate a damaged save.
    if (state.enemies.some(enemy => !enemy.regionBoss && !enemy.permanentResident && !enemy.earlyKyle && !enemy.rematchKyle && !knownNpcIds.has(enemy.id))) return false;
    if (state.enemies.some(enemy => enemy.rematchKyle && (enemy.id !== 'kyle-rematch' || areaId !== 'pristineCastle'))) return false;
  }
  for (const region of Object.keys(regionalBossDefinitions)) {
    const state = data.regions[region];
    if (!state || typeof state.defeated !== 'boolean' || typeof state.revealed !== 'boolean'
      || !data.world.controlledPalace.enemies.some(enemy => enemy.regionBoss === region)) return false;
  }
  if (Object.keys(data.regions).length !== Object.keys(regionalBossDefinitions).length) return false;
  if (!data.world.palaceUpper.enemies.some(enemy => enemy.id === 'kyle-boss')) return false;
  return [data.dialogue.firstCube, data.dialogue.specialResident, data.dialogue.friendAskedBy].every(id => id === null || ids.has(id));
}

function readSaveSlot(index) {
  let raw;
  try { raw = volatileSaveSlots.has(index) ? memorySaveSlots[index] : localStorage.getItem(saveKey(index)); }
  catch { storageFailure(); raw = memorySaveSlots[index]; }
  if (!raw) return { status: 'empty', data: null };
  try {
    const data = JSON.parse(raw);
    if (!validSave(data)) return { status: 'damaged', data: null };
    if (removeStaleNpcSticker(data)) {
      const updated = JSON.stringify(data);
      memorySaveSlots[index] = updated;
      try { localStorage.setItem(saveKey(index), updated); }
      catch { volatileSaveSlots.add(index); storageFailure(); }
    }
    return { status: 'ready', data };
  } catch { return { status: 'damaged', data: null }; }
}

function captureSave() {
  const world = {};
  for (const [id, area] of Object.entries(areas)) {
    world[id] = { healed: !!area.healed, enemies: area.enemies.map(enemy => Object.fromEntries(
      savedEnemyFields.filter(key => enemy[key] !== undefined).map(key => [key, enemy[key]]))) };
  }
  const completed = !!areas.palaceUpper.enemies.find(enemy => enemy.id === 'kyle-boss')?.restored;
  return {
    version: saveVersion, defenseBonusRevision: 1, createdAt: saveSession.createdAt, updatedAt: Date.now(),
    tier4AttackBonusesUpdated: true,
    tier5PermanentBonusesApplied: true,
    kyleVictoryResetRevision: 2,
    seasonedVeteranBattleBonus,
    introComplete: saveSession.introComplete, completed, stickers: [...saveSession.stickers], storyIndex,
    talkedNpcIds: [...saveSession.talkedNpcIds],
    stickerRosterSignatures: Object.fromEntries(saveSession.stickerRosterSignatures),
    areaId: currentAreaId,
    player: { x: castleState.sitting ? castleState.standX : player.x,
      y: castleState.sitting ? castleState.standY : player.y, facing: player.facing, view: player.view },
    playerState: JSON.parse(JSON.stringify(playerState)), world,
    castle: { exitCleared: castleState.exitCleared },
    regions: Object.fromEntries(Object.entries(regionalBossStates).map(([id, state]) => [id, { defeated: state.defeated, revealed: state.revealed }])),
    dialogue: { firstCube: firstControlledPlainsCubeId, specialResident: specialVillageResident?.id || null,
      friendAskedBy: sylvanFriendAskedBy, friendThanks: sylvanFriendThanksSaid, restoredAreas: [...restoredEnemyAreas] }
  };
}

function saveProgress(restorationComplete = false) {
  if (kyleRematch) return; // Temporary rematch effects never replace the checkpoint.
  if (activeSaveSlot === null || loadingSave || !saveSession) return;
  if (!['game', 'upgrades', 'story', 'credits'].includes(currentScreen)
    && !(restorationComplete && currentScreen === 'battle' && (activeEnemy?.restored || battleEnemies.some(enemy => enemy.restored)))) return;
  const raw = JSON.stringify(captureSave());
  memorySaveSlots[activeSaveSlot] = raw;
  try { localStorage.setItem(saveKey(activeSaveSlot), raw); }
  catch { volatileSaveSlots.add(activeSaveSlot); storageFailure(); }
}

function awardSaveSticker(id) {
  if (activeSaveSlot !== null && saveSession && !saveSession.stickers.has(id)) {
    saveSession.stickers.add(id);
    if (id === 'introverts-fear') saveSession.stickerRosterSignatures.set(id, talkableNpcRosterSignature());
    saveNotice('A new sticker was added to your save!');
    saveProgress();
  }
}

function recordNpcConversation(id) {
  if (activeSaveSlot === null || !saveSession || !id || saveSession.talkedNpcIds.has(id)) return;
  saveSession.talkedNpcIds.add(id);
  checkNpcCompletionSticker();
  saveProgress();
}

function checkNpcCompletionSticker() {
  if (!saveSession) return;
  const roster = talkableNpcRosterIds();
  if (roster.every(npcId => saveSession.talkedNpcIds.has(npcId))) awardSaveSticker('introverts-fear');
}

function openSaveMenu() {
  if (kyleRematch) endKyleRematch('retreat');
  saveProgress();
  activeSaveSlot = null;
  clearInteractionState();
  renderSaveSlots();
  showScreen('saves');
}

function renderSaveSlots() {
  const list = document.querySelector('#save-slots');
  list.replaceChildren();
  for (let index = 0; index < 4; index += 1) {
    const slot = readSaveSlot(index);
    const card = document.createElement('article'); card.className = 'save-card';
    const open = document.createElement('button'); open.className = 'save-open'; open.dataset.slot = index;
    const heading = document.createElement('strong'); heading.textContent = `Save ${index + 1}`;
    const summary = document.createElement('span');
    if (slot.status === 'ready') {
      const data = slot.data;
      const restored = Object.values(data.world).flatMap(area => area.enemies)
        .filter(enemy => enemy.restored && !enemy.permanentResident && ['sylvan', 'azureApex', 'controlledPlains'].includes(enemy.originArea) && enemy.kind !== 'boss').length;
      summary.textContent = `${data.completed ? 'Journey complete' : !data.introComplete ? 'New journey' : areas[data.areaId].name} · ${restored}/106 restored`;
      const date = document.createElement('span'); date.textContent = `Saved ${new Date(data.updatedAt).toLocaleString()}`;
      open.append(heading, summary, date);
      const stickerNames = { patience: 'Waiting Game', 'night-plains': 'Pink at Night', 'rare-kyle': 'Too early Kyle!', 'full-restoration': 'Full Restoration', 'kyle-defeated': 'Recrowned', 'introverts-fear': 'Introverts Fear', 'i-didnt-hear-no-bell': "I Didn't Hear No Bell", 'sky-high': 'Sky High' };
      stickerNames.rematch = 'Rematch';
      const stickerSprites = {
        patience: 'img/assets/stickers/waiting-game.png',
        'night-plains': 'img/assets/stickers/pink-at-night.png',
        'rare-kyle': 'img/assets/stickers/too-early-kyle.png',
        'full-restoration': 'img/assets/stickers/full-restoration.png',
        'kyle-defeated': 'img/assets/stickers/recrowned.png',
        'i-didnt-hear-no-bell': 'img/assets/stickers/i-didnt-hear-no-bell.png',
        'introverts-fear': 'img/assets/stickers/introverts-fear.png',
        'sky-high': 'img/assets/stickers/sky-high.png'
      };
      data.stickers.forEach((id, stickerIndex) => {
        const sticker = document.createElement('span');
        const sprite = stickerSprites[id];
        sticker.className = `save-sticker ${sprite ? 'sticker-sprite' : stickerIndex % 2 ? 'sticker-magenta' : 'sticker-blue'}`;
        sticker.style.left = `${24 + stickerIndex * 52 + (sprite ? 0 : 14)}px`;
        if (sprite) sticker.style.backgroundImage = `url("${sprite}")`;
        sticker.title = stickerNames[id] || 'Sticker'; sticker.setAttribute('role', 'img');
        sticker.setAttribute('aria-label', `${stickerNames[id] || 'Game'} sticker`); card.append(sticker);
      });
    } else {
      summary.textContent = slot.status === 'empty' ? 'Empty slot · Begin a new journey' : 'This save cannot be loaded. Other saves are unaffected.';
      open.append(heading, summary); open.disabled = false;
    }
    open.type = 'button';
    open.setAttribute('aria-label', 'Open Save ' + (index + 1));
    open.addEventListener('click', () => {
      try {
        selectSaveSlot(index);
      } catch (error) {
        loadingSave = false;
        activeSaveSlot = null;
        console.error('Could not open Save ' + (index + 1), error);
        saveNotice('Save ' + (index + 1) + ' could not open: ' + (error?.message || 'unknown error') + '. Your save data was not deleted.', true);
      }
    });
    card.append(open);
    if (slot.status !== 'empty') {
      const trash = document.createElement('button'); trash.type = 'button'; trash.className = 'save-delete'; trash.dataset.deleteSlot = index;
      trash.setAttribute('aria-label', `Delete Save ${index + 1}`);
      trash.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></svg>';
      trash.addEventListener('click', event => {
        event.preventDefault(); event.stopPropagation();
        requestSaveConfirmation('delete', index);
      }); card.append(trash);
    }
    list.append(card);
  }
}

function selectSaveSlot(index) {
  const slot = readSaveSlot(index);
  if (slot.status === 'damaged') {
    saveNotice('Save ' + (index + 1) + ' did not pass the save checks. The file has not been changed.', true);
    return;
  }
  loadingSave = true;
  activeSaveSlot = null;
  resetGame();
  if (slot.data) restoreSave(slot.data, index);
  else { storyIndex = 0; saveSession = createSaveSession(); }
  activeSaveSlot = index;
  loadingSave = false;
  startAzureCliffVisitorWindow();
  checkNpcCompletionSticker();
  awardNightPlainsStickerIfEligible();
  checkFullRestorationSticker();
  renderStory(); updateBattleActions(); updateUpgradeButtons(); updateCamera(); drawWorld();
  if (slot.data?.completed) {
    document.querySelector('#credits-message').textContent = restoredEnemyAreas.size === 2 ? 'I think you missed a spot!' : 'Thank you for playing Split Path.';
    showScreen('game');
  } else showScreen(saveSession.introComplete ? 'game' : 'story');
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  lastTime = performance.now();
  animationFrameId = requestAnimationFrame(gameLoop);
}

function restoreSave(data, slotIndex = activeSaveSlot) {
  if (slotIndex === 0 && (data.kyleVictoryResetRevision || 0) < 2) {
    data = JSON.parse(JSON.stringify(data));
    const kyleBoss = data.world.palaceUpper?.enemies.find(enemy => enemy.id === 'kyle-boss');
    if (kyleBoss) {
      kyleBoss.restored = false;
      kyleBoss.control = kyleBoss.controlMax;
      delete kyleBoss.relocated;
    }
    data.world.palaceUpper.healed = false;
    data.world.pristineCastle.enemies = data.world.pristineCastle.enemies
      .filter(enemy => !enemy.rematchKyle && enemy.id !== 'kyle-rematch');
    data.stickers = data.stickers.filter(id => id !== 'kyle-defeated');
    data.completed = false;
    data.kyleVictoryResetRevision = 2;
  }
  seasonedVeteranBattleBonus = data.seasonedVeteranBattleBonus || 0;
  Object.assign(playerState, data.playerState, { upgrades: { ...playerState.upgrades, ...data.playerState.upgrades } });
  if (!data.defenseBonusRevision) {
    // Earlier builds awarded +7 for Defend+ and +8 for Reflect. Top up each once.
    if (playerState.upgrades.defendPlus) playerState.defense += 3;
    if (playerState.upgrades.reflect) playerState.defense += 2;
  }
  if (!data.tier4AttackBonusesUpdated) {
    const previouslyOwnedTier4AttackUpgrades = ['flurry', 'soulSpell3', 'soulBomb']
      .filter(upgrade => data.playerState.upgrades?.[upgrade]).length;
    playerState.restorePower += previouslyOwnedTier4AttackUpgrades * 5;
  }
  if (!data.tier5PermanentBonusesApplied) {
    const ownedTier5AttackUpgrades = ['areaAttack', 'comboMomentum', 'darkSpell', 'multiSpell']
      .filter(upgrade => data.playerState.upgrades?.[upgrade]).length;
    const ownedTier5DefenseUpgrades = ['permaGuard', 'cottonArmor', 'permaSpike', 'thornsAround', 'spikyInjection']
      .filter(upgrade => data.playerState.upgrades?.[upgrade]).length;
    const ownedTier5HealthUpgrades = ['divineOverflow']
      .filter(upgrade => data.playerState.upgrades?.[upgrade]).length;
    playerState.restorePower += ownedTier5AttackUpgrades * 10;
    playerState.defense += ownedTier5DefenseUpgrades * 10;
    const healthBonus = ownedTier5HealthUpgrades * 10;
    playerState.maxHealth += healthBonus;
    playerState.health = Math.min(playerState.maxHealth, playerState.health + healthBonus);
  }
  for (const [id, state] of Object.entries(data.world)) {
    areas[id].healed = state.healed;
    const savedIds = new Set(state.enemies.map(enemy => enemy.id));
    const newlyAddedNpcs = areas[id].enemies.filter(enemy => !savedIds.has(enemy.id) && !enemy.earlyKyle);
    areas[id].enemies = [
      ...state.enemies.map(enemy => ({ ...enemy, route: [], routeUntil: 0,
        movingUntil: 0, waitUntil: 0, villageMovingUntil: 0, villageWaitUntil: 0, moveX: 0, moveY: 0, chasing: false })),
      ...newlyAddedNpcs.map(enemy => ({ ...enemy, route: [], routeUntil: 0,
        movingUntil: 0, waitUntil: 0, villageMovingUntil: 0, moveX: 0, moveY: 0, chasing: false }))
    ];
  }
  const kyleBoss = areas.palaceUpper.enemies.find(enemy => enemy.id === 'kyle-boss');
  if (kyleBoss && !kyleBoss.restored) {
    const stats = statsForLevel(kyleBossRules.level);
    Object.assign(kyleBoss, {
      level: kyleBossRules.level,
      attack: Math.round(stats.attack * kyleBossRules.statMultiplier),
      defense: Math.round(stats.defense * kyleBossRules.statMultiplier),
      maxHealth: kyleBossRules.health,
      controlMax: kyleBossRules.health,
      control: kyleBossRules.health
    });
  }
  for (const [region, state] of Object.entries(data.regions)) {
    Object.assign(regionalBossStates[region], state, { palaceEnemy: areas.controlledPalace.enemies.find(enemy => enemy.regionBoss === region) });
  }
  castleState.exitCleared = data.castle.exitCleared;
  firstControlledPlainsCubeId = data.dialogue.firstCube;
  specialVillageResident = Object.values(areas).flatMap(area => area.enemies).find(enemy => enemy.id === data.dialogue.specialResident) || null;
  sylvanFriendAskedBy = data.dialogue.friendAskedBy; sylvanFriendThanksSaid = data.dialogue.friendThanks;
  restoredEnemyAreas = new Set(data.dialogue.restoredAreas);
  storyIndex = data.storyIndex;
  saveSession = createSaveSession({ createdAt: data.createdAt, stickers: data.stickers, introComplete: data.introComplete,
    talkedNpcIds: saveTalkedNpcIds(data), stickerRosterSignatures: data.stickerRosterSignatures });
  currentAreaId = data.areaId; Object.assign(player, data.player);
  ensureRematchKyle();
  clearInteractionState(); keys.clear();
  contactLockedUntil = performance.now() + 2500;
  updateVillageLocks(); updatePlainsRestoration();
}

function requestSaveConfirmation(action, index) {
  saveConfirmation = { action, index };
  const restart = action === 'restart';
  document.querySelector('#save-confirm-heading').textContent = `${restart ? 'Restart' : 'Delete'} Save ${index + 1}?`;
  document.querySelector('#save-confirm-copy').textContent = `All progress and stickers in Save ${index + 1} will be ${restart ? 'reset' : 'deleted'}. Other saves will stay as they are.`;
  document.querySelector('#save-confirm-yes').textContent = restart ? 'Yes, restart' : 'Yes, delete';
  document.querySelector('#save-confirm').showModal(); keys.clear();
}

function confirmRestartSave() {
  if (activeSaveSlot === null) { resetGame(); return; }
  requestSaveConfirmation('restart', activeSaveSlot);
}

function initializeSaveSystem() {
  talkableNpcRosterIds();
  const dialog = document.querySelector('#save-confirm');
  document.querySelector('#save-confirm-no').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { saveConfirmation = null; keys.clear(); });
  document.querySelector('#save-confirm-yes').addEventListener('click', () => {
    const pending = saveConfirmation;
    if (!pending) return;
    if (pending.action === 'delete') {
      try { localStorage.removeItem(saveKey(pending.index)); }
      catch { saveNotice('This save could not be deleted. Please try again.', true); return; }
      memorySaveSlots[pending.index] = null;
      volatileSaveSlots.delete(pending.index);
      if (activeSaveSlot === pending.index) activeSaveSlot = null;
      dialog.close(); renderSaveSlots();
      document.querySelector(`[data-slot="${pending.index}"]`).focus();
    } else {
      activeSaveSlot = null; resetGame(); storyIndex = 0;
      saveSession = createSaveSession();
      activeSaveSlot = pending.index; dialog.close(); renderStory(); showScreen('story');
    }
  });
  window.setInterval(saveProgress, 5000);
  window.addEventListener('pagehide', () => saveProgress());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); saveProgress(); } });
}
