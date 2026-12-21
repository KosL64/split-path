// game: see CODE-OWNERSHIP.md for shared state and loading order.

const upgradeDefinitions = {
  damage: { cost: 5, requires: null, path: "damage", tier: 1 },
  defense: { cost: 5, requires: null, path: "defense", tier: 1 },
  health: { cost: 5, requires: null, path: "health", tier: 1 },
  lifeSteal: { cost: 10, requires: "health", path: "health", tier: 2, conflictsWith: "greaterHealth" },
  greaterHealth: { cost: 10, requires: "health", path: "health", tier: 2, conflictsWith: "lifeSteal" },
  greaterDamage: { cost: 10, requires: "damage", path: "damage", tier: 2, conflictsWith: "magic" },
  magic: { cost: 10, requires: "damage", path: "damage", tier: 2, conflictsWith: "greaterDamage" },
  greaterDefense: { cost: 10, requires: "defense", path: "defense", tier: 2, conflictsWith: "thorns" },
  thorns: { cost: 10, requires: "defense", path: "defense", tier: 2, conflictsWith: "greaterDefense" },
  critRate: { cost: 15, requires: "greaterDamage", path: "damage", tier: 3, conflictsWith: "doubleAttack" },
  doubleAttack: { cost: 15, requires: "greaterDamage", path: "damage", tier: 3, conflictsWith: "critRate" },
  lightSpell2: { cost: 15, requires: "magic", path: "damage", tier: 3 },
  soulSpell2: { cost: 15, requires: "magic", path: "damage", tier: 3 },
  wither: { cost: 15, requires: "lifeSteal", path: "health", tier: 3 },
  higherHealth: { cost: 15, requires: "greaterHealth", path: "health", tier: 3, choiceGroup: "greaterHealthTier3", choiceLimit: 2 },
  strengthen: { cost: 15, requires: "greaterHealth", path: "health", tier: 3, choiceGroup: "greaterHealthTier3", choiceLimit: 2 },
  healOverTime: { cost: 15, requires: "greaterHealth", path: "health", tier: 3, choiceGroup: "greaterHealthTier3", choiceLimit: 2 },
  dodge: { cost: 15, requiresAny: ["greaterDefense", "thorns"], path: "defense", tier: 3 },
  flurry: { cost: 15, requiresAny: ["lightSpell2", "doubleAttack", "critRate"], path: "damage", tier: 4, attackBonus: 10 },
  soulSpell3: { cost: 15, requires: "soulSpell2", path: "damage", tier: 4, attackBonus: 10, choiceGroup: "soulSpellTier4", choiceLimit: 1 },
  soulBomb: { cost: 15, requires: "soulSpell2", path: "damage", tier: 4, attackBonus: 10, choiceGroup: "soulSpellTier4", choiceLimit: 1 },
  poison: { cost: 15, requires: "wither", path: "health", tier: 4, healthBonus: 10, choiceGroup: "poisonTier4", choiceLimit: 1 },
  venom: { cost: 15, requires: "wither", path: "health", tier: 4, healthBonus: 10, choiceGroup: "poisonTier4", choiceLimit: 1 },
  strengthen2: { cost: 15, requires: "strengthen", path: "health", tier: 4, healthBonus: 10 },
  healOverTime2: { cost: 15, requires: "healOverTime", path: "health", tier: 4, healthBonus: 10 },
  defendPlus: { cost: 15, requires: "greaterDefense", path: "defense", tier: 4, defenseBonus: 10 },
  reflect: { cost: 15, requires: "thorns", path: "defense", tier: 4, defenseBonus: 10 },
  areaAttack: { cost: 20, requires: "flurry", requiresAny: ["critRate", "doubleAttack"], conflictsWith: "lightSpell2", choiceGroup: "flurryTier5", choiceLimit: 1, path: "damage", tier: 5, attackBonus: 10 },
  comboMomentum: { cost: 20, requires: "flurry", requiresAny: ["critRate", "doubleAttack"], conflictsWith: "lightSpell2", choiceGroup: "flurryTier5", choiceLimit: 1, path: "damage", tier: 5, attackBonus: 10 },
  darkSpell: { cost: 20, requiresAnyGroups: [["flurry", "lightSpell2"], ["soulBomb"], ["soulSpell3"]], path: "damage", tier: 5, attackBonus: 10 },
  multiSpell: { cost: 20, requiresAnyGroups: [["flurry", "lightSpell2"], ["soulBomb"], ["soulSpell3"]], path: "damage", tier: 5, attackBonus: 10 },
  divineOverflow: { cost: 20, requiresAny: ["poison", "venom"], path: "health", tier: 5, healthBonus: 10 },
  seasonedVeteran: { cost: 20, requiresAll: ["strengthen2", "healOverTime2"], path: "health", tier: 5 },
  permaGuard: { cost: 20, requires: "defendPlus", choiceGroup: "defendPlusTier5", choiceLimit: 2, path: "defense", tier: 5, defenseBonus: 10 },
  globalDefense: { cost: 20, requires: "defendPlus", choiceGroup: "defendPlusTier5", choiceLimit: 2, path: "defense", tier: 5 },
  cottonArmor: { cost: 20, requires: "defendPlus", choiceGroup: "defendPlusTier5", choiceLimit: 2, path: "defense", tier: 5, defenseBonus: 10 },
  permaSpike: { cost: 20, requires: "reflect", choiceGroup: "reflectTier5", choiceLimit: 2, path: "defense", tier: 5, defenseBonus: 10 },
  thornsAround: { cost: 20, requires: "reflect", choiceGroup: "reflectTier5", choiceLimit: 2, path: "defense", tier: 5, defenseBonus: 10 },
  spikyInjection: { cost: 20, requires: "reflect", choiceGroup: "reflectTier5", choiceLimit: 2, path: "defense", tier: 5, defenseBonus: 10 }
};

const storySlides = [
  "Once upon a time, the Pristine King ruled over the Pristine Kingdom.",
  "But one day, a shadow appeared, killed the king, and took his place.",
  "Every cube fell under control except for one.",
  "That cube was the king, reborn as a cube and drained of his power.",
  "By restoring cubes, the king can regain their power."
];

const optionDefaults = {
  doubleBattles: true,
  volume: 0.35,
  autoRun: false,
  teaQueenCover: false,
  controls: {
    moveUp: ["w", "arrowup"], moveDown: ["s", "arrowdown"],
    moveLeft: ["a", "arrowleft"], moveRight: ["d", "arrowright"],
    sprint: ["shift", "x"], interact: ["z", "enter"],
    battleTiming: ["z"], divinePath: ["u"], quickExit: ["e", "m"]
  }
};
const controlLabels = {
  moveUp: "Move up", moveDown: "Move down", moveLeft: "Move left", moveRight: "Move right",
  sprint: "Sprint", interact: "Talk / interact", battleTiming: "Battle timing", divinePath: "Divine Path", quickExit: "Quick exit"
};
function loadGameOptions() {
  try {
    const saved = JSON.parse(localStorage.getItem("splitPathOptions") || "null");
    return { ...optionDefaults, ...saved, controls: { ...optionDefaults.controls, ...(saved?.controls || {}) } };
  } catch { return { ...optionDefaults, controls: { ...optionDefaults.controls } }; }
}
let gameOptions = loadGameOptions();
function saveGameOptions() {
  try { localStorage.setItem("splitPathOptions", JSON.stringify(gameOptions)); }
  catch { document.querySelector("#options-status").textContent = "Settings could not be saved in this browser."; }
}
function bindingKeys(action) {
  const value = gameOptions.controls[action];
  return Array.isArray(value) ? value : [value];
}
function keyMatches(action, key) { return bindingKeys(action).includes(key); }
function keyIsDown(action) { return bindingKeys(action).some(key => keys.has(key)); }
function displayKey(key) {
  return ({ arrowup: "↑", arrowdown: "↓", arrowleft: "←", arrowright: "→", " ": "Space" })[key] || key.charAt(0).toUpperCase() + key.slice(1);
}
function displayBinding(action) { return bindingKeys(action).map(displayKey).join(" / "); }
function renderControlBindings() {
  const list = document.querySelector("#controls-list"); list.replaceChildren();
  Object.keys(controlLabels).forEach(action => {
    const row = document.createElement("div"); row.className = "control-binding";
    const label = document.createElement("span"); label.textContent = controlLabels[action];
    const button = document.createElement("button"); button.type = "button";
    button.className = bindingCaptureAction === action ? "waiting" : "";
    button.textContent = bindingCaptureAction === action ? "Press a key…" : displayBinding(action);
    button.addEventListener("click", () => {
      bindingCaptureAction = action;
      document.querySelector("#options-status").textContent = "Press a key for " + controlLabels[action] + ".";
      renderControlBindings();
    });
    row.append(label, button); list.append(row);
  });
}
function applyTitleCover() {
  const cover = document.querySelector("#title-screen .hero-art");
  if (!cover) return;
  if (gameOptions.teaQueenCover) {
    cover.src = "img/assets/kyle-tea-cover.png"; cover.alt = "Tea Queen cover art";
    cover.width = 459; cover.height = 587;
  } else {
    cover.src = "Split-Path_Cover_Art.png"; cover.alt = "Split Path cover art by Luciano";
    cover.width = 288; cover.height = 386;
  }
}
function renderOptions() {
  document.querySelector("#double-battles-option").checked = gameOptions.doubleBattles;
  document.querySelector("#audio-volume-option").value = Math.round(gameOptions.volume * 100);
  document.querySelector("#audio-volume-value").value = Math.round(gameOptions.volume * 100) + "%";
  document.querySelector("#auto-run-option").checked = gameOptions.autoRun;
  const coverToggle = document.querySelector("#kyle-joke-button");
  coverToggle.textContent = gameOptions.teaQueenCover ? "??? (ON)" : "??? (OFF)";
  coverToggle.setAttribute("aria-pressed", String(gameOptions.teaQueenCover));
  applyTitleCover();
  renderControlBindings();
  const strip = document.querySelector("#control-strip");
  if (strip) strip.textContent = "Move ↑ " + displayBinding("moveUp") + " · ↓ " + displayBinding("moveDown")
    + " · ← " + displayBinding("moveLeft") + " · → " + displayBinding("moveRight")
    + " | Sprint: " + displayBinding("sprint") + " | Interact: " + displayBinding("interact")
    + " | Divine Path: " + displayBinding("divinePath");
}

function statsForLevel(level) {
  return {
    attack: minimumStat(Math.round((level - 2) + 5)),
    defense: minimumStat(Math.round((level / 5) + 3)),
    health: minimumStat(Math.round((level * 3) + 20))
  };
}

function minimumStat(value) { return Math.max(1, value); }

function showScreen(name) {
  const nextScreen = screens[name] || document.querySelector("#" + name + "-screen");
  if (!nextScreen) { console.error("Unknown or missing screen:", name); return; }
  screens[name] = nextScreen;
  Object.values(screens).filter(screen => screen?.classList).forEach(screen => screen.classList.remove("active"));
  nextScreen.classList.add("active"); currentScreen = name; keys.clear();
  renderBattlePresentation();
  if (name === "game") {
    nextScreen.focus({ preventScroll: true });
    window.setTimeout(() => {
      if (currentScreen !== "game") return;
      keys.clear();
      nextScreen.focus({ preventScroll: true });
    }, 0);
  }
  if (["game", "upgrades", "credits", "story"].includes(name)) saveProgress();
}

function startGame() {
  if (activeSaveSlot !== null) saveSession.introComplete = true;
  startAzureCliffVisitorWindow();
  enterArea("pristineCastle"); showScreen("game");
  if (!animationFrameId) animationFrameId = requestAnimationFrame(gameLoop);
}

function renderStory() {
  const slide = storySlides[storyIndex];
  document.querySelector("#story-slide").innerHTML = '<div class="story-copy"><p class="eyebrow">Story '
    + (storyIndex + 1) + ' / ' + storySlides.length + '</p><p class="story-text">' + slide + '</p></div>';
  const progress = document.querySelector("#story-progress"); progress.replaceChildren();
  storySlides.forEach((_, index) => {
    const dot = document.createElement("button"); dot.className = "story-dot" + (index === storyIndex ? " active" : "");
    dot.type = "button"; dot.setAttribute("aria-label", "Go to story slide " + (index + 1));
    dot.addEventListener("click", () => { storyIndex = index; renderStory(); }); progress.append(dot);
  });
  document.querySelector("#story-prev").disabled = storyIndex === 0;
  document.querySelector("#story-next").textContent = storyIndex === storySlides.length - 1 ? "Begin Journey" : "Next";
}

function nextStory() {
  if (storyIndex >= storySlides.length - 1) startGame();
  else { storyIndex += 1; renderStory(); }
}

function updateHud() {
  const locationName = areas[currentAreaId].name;
  document.querySelector("#divine-points").textContent = "DP: " + playerState.divinePoints;
  document.querySelector("#player-stats").textContent = locationName + " | Power " + playerState.restorePower
    + " | Guard " + playerState.defense + " | Health " + playerState.health + "/" + playerState.maxHealth;
  document.querySelector("#upgrade-points").textContent = "DP: " + playerState.divinePoints;
}

function livingBattleEnemies() { return battleEnemies.filter(enemy => !enemy.restored && enemy.control > 0); }

function updateBattleEnemyDisplay() {
  applyBattleEnemyPortrait(document.querySelector("#battle-enemy"), activeEnemy);
}

function applyBattleEnemyPortrait(face, enemy) {
  face.classList.remove("restored", "boss-cube", "sprite-enemy", "flying-enemy"); face.style.backgroundImage = "";
  const bossSprite = enemy?.regionBoss ? regionalBossSprites[enemy.regionBoss] : kyleSprite;
  if (enemy?.kind === "boss" && bossSprite.complete && bossSprite.naturalWidth > 0) {
    face.classList.add("boss-cube"); face.style.backgroundImage = 'url("' + bossSprite.src + '")';
  } else if (enemy && enemy.kind !== "boss" && config.battleEnemySprites) {
    const sprite = readySylvanSprite(enemy.visual);
    if (sprite) {
      face.classList.add("sprite-enemy");
      face.classList.toggle("flying-enemy", enemy.visual === "flying");
      face.style.backgroundImage = 'url("' + sprite.src + '")';
    }
  }
}

function updateMultiBattleDisplay() {
  const stage = document.querySelector(".battle-stage");
  const formation = document.querySelector("#multi-enemy-formation");
  const combatants = livingBattleEnemies();
  const multi = combatants.length > 1;
  stage.classList.toggle("multi-battle", multi);
  formation.classList.toggle("hidden", !multi);
  const focusedEnemy = formation.contains(document.activeElement) ? document.activeElement.dataset.enemyId : null;
  formation.replaceChildren();
  if (!multi) return;
  formation.style.setProperty('--formation-columns', Math.min(combatants.length, 3));
  combatants.forEach((enemy, index) => {
    const card = document.createElement("button"); card.type = 'button';
    card.dataset.enemyId = enemy.id;
    const isSoul = enemy.visual === "flying";
    card.className = "multi-enemy-card" + (enemy === activeEnemy ? " targeted" : "") + (enemy.restored || enemy.control <= 0 ? " restored" : "");
    card.style.setProperty("--enemy-index", index);
    card.disabled = battleBusy;
    card.setAttribute('aria-label', `Target ${enemy.battleLabel || enemy.name || 'enemy'}, level ${enemy.level}`);
    card.setAttribute('aria-pressed', String(enemy === activeEnemy));
    card.addEventListener('click', () => chooseBattleTarget(enemy));
    const name = document.createElement("span");
    name.className = "multi-enemy-name";
    name.textContent = enemy.battleLabel || enemy.name || "Enemy";
    const face = document.createElement("div");
    face.className = "battle-cube enemy-cube multi-enemy-face" + (isSoul ? " soul" : "") + (enemy === activeEnemy ? " targeted" : "");
    applyBattleEnemyPortrait(face, enemy);
    card.style.marginTop = (index % 3) * 22 + "px";
    const meter = document.createElement("meter");
    meter.min = 0; meter.max = enemy.controlMax || 1; meter.value = Math.max(0, enemy.control || 0);
    meter.setAttribute("aria-label", (enemy.battleLabel || "Enemy") + " health");
    const stats = document.createElement("span");
    stats.className = "multi-enemy-stats";
    stats.textContent = `${enemy.control}/${enemy.controlMax} · Lv ${enemy.level} · Def ${enemyBattleDefense(enemy)}`;
    card.append(name, face, meter, stats);
    formation.append(card);
  });
  if (focusedEnemy) [...formation.children].find(card => card.dataset.enemyId === focusedEnemy)?.focus({ preventScroll: true });
}

function chooseBattleTarget(enemy) {
  if (!enemy || enemy.restored || battleBusy) return;
  activeEnemy = enemy; updateBattleEnemyDisplay(); updateBattleStats();
  if (targetPickerOpen && pendingBattleAction) {
    const action = pendingBattleAction; pendingBattleAction = null; targetPickerOpen = false;
    updateBattleActions(); updateBattleStats(); performPlayerAttack(action);
  }
}

function updateBattleTargets() {
  const list = document.querySelector("#battle-targets");
  const cancel = document.querySelector("#battle-target-cancel");
  const canChooseTarget = targetPickerOpen && livingBattleEnemies().length > 1;
  list.replaceChildren(); list.classList.toggle("hidden", !canChooseTarget);
  cancel.classList.toggle("hidden", !canChooseTarget);
  battleEnemies.forEach(enemy => {
    const button = document.createElement("button"); button.type = "button";
    button.className = "battle-target" + (enemy === activeEnemy ? " selected" : "") + (enemy.stunTurns > 0 ? " stunned" : "");
    button.disabled = battleBusy || enemy.restored || enemy.control <= 0;
    const name = document.createElement("span"); name.textContent = enemy.battleLabel || enemy.name || "Enemy";
    const details = document.createElement("small");
    details.textContent = enemy.restored ? "Restored" : "Lv " + enemy.level + " · " + enemy.control + " / " + enemy.controlMax + " Control";
    const meter = document.createElement("meter"); meter.min = 0; meter.max = enemy.controlMax || 1; meter.value = Math.max(0, enemy.control || 0);
    button.append(name, meter, details); button.addEventListener("click", () => chooseBattleTarget(enemy)); list.append(button);
  });
}

function requestTargetedAction(action) {
  const living = livingBattleEnemies();
  if (!action.areaAttack && living.length > 1) {
    pendingBattleAction = action; targetPickerOpen = true;
    document.querySelector("#battle-message").textContent = "Choose a target before the quick-time starts.";
    updateBattleActions(); updateBattleStats(); return;
  }
  performPlayerAttack(action);
}

function startBattle(enemy) {
  if (bossDefeated(enemy) || battleBusy) return;
  saveProgress(); clearAttackTiming(); clearSkillChecks(); window.clearTimeout(battleTimer);
  if (enemy.rematchKyle) enemy = { ...enemy };
  soulSpellUsed = false; soulSpellUsesThisBattle = 0; enemyStunTurns = 0;
  defendPlusTriggered = false; defendPlusBlockNext = false; extraLifeActive = false;
  lastPlayerAction = null; battleAttackBoost = 0; battleDefenseBoost = 0;
  battlePermaGuardBonus = 0; battlePermaSpikeBonus = 0; cottonArmorHitsTaken = 0;
  battleTemporaryHealth = 0; comboMomentumBonus = 0; summonedStars = [];
  seasonedVeteranBattleCounted = false;
  witherAttackCount = 0; healOverTimeAttackCount = 0; strengthenMenuOpen = false;
  targetPickerOpen = false; pendingBattleAction = null; enemyPhaseInProgress = false;
  battleEnemies = [enemy];
  if (gameOptions.doubleBattles && enemy.kind !== "boss") {
    visibleAreaEnemies().forEach(candidate => {
      if (candidate === enemy || candidate.kind === "boss" || candidate.restored) return;
      const dx = candidate.x + candidate.width / 2 - (enemy.x + enemy.width / 2);
      const dy = candidate.y + candidate.height / 2 - (enemy.y + enemy.height / 2);
      if (Math.hypot(dx, dy) <= config.tileSize * config.multiBattleRadiusTiles) battleEnemies.push(candidate);
    });
  }
  const counts = { cube: 0, soul: 0 };
  battleEnemies.forEach(participant => {
    if (battleEnemies.length > 1) {
      const type = participant.visual === "flying" ? "soul" : "cube";
      counts[type] += 1; participant.battleLabel = (type === "soul" ? "Soul " : "Cube ") + counts[type];
    } else {
      delete participant.battleLabel;
    }
    participant.control = participant.controlMax; participant.poisonStacks = []; participant.cheatPoisonStacks = []; participant.stunTurns = 0;
  });
  activeEnemy = enemy; battleBusy = false; battleDefending = false; magicMenuOpen = false;
  if (enemy.rematchKyle) beginKyleRematch(enemy);
  updateBattleEnemyDisplay();
  const joins = battleEnemies.length - 1;
  document.querySelector("#battle-message").textContent = joins
    ? enemy.battleLabel + " is surrounded! " + joins + " more " + (joins === 1 ? "enemy joins" : "enemies join") + " the battle."
    : enemy.rematchKyle ? "Kyle challenges your Divine Path. The rematch begins!"
    : enemy.regionBoss ? "A guardian has appeared."
    : enemy.kind === "boss" ? enemy.name + " blocks the path. The final battle begins!"
    : enemy.visual === "flying" ? "A lv " + enemy.level + " controlled soul spotted you."
    : "A level " + enemy.level + " controlled cube lashes out. Purify it with your attacks.";
  updateBattleActions(); showScreen("battle"); setBattleButtons(false); updateBattleStats();
}

function updateBattleStats() {
  updateKyleRematchPhase();
  document.querySelector("#enemy-control-heading").textContent = livingBattleEnemies().length > 1 ? "Selected enemy" : "Enemy Control";
  document.querySelector("#player-health-meter").max = effectivePlayerMaxHealth();
  document.querySelector("#player-health-meter").value = playerState.health;
  document.querySelector("#player-health").textContent = playerState.health + " / " + effectivePlayerMaxHealth();
  const displayedAttack = Math.round(playerState.restorePower * (1 + battleAttackBoost) * (1 + comboMomentumBonus));
  const displayedDefense = effectiveBattleDefense();
  document.querySelector("#multi-player-stat-values").textContent = `Health ${playerState.health}/${effectivePlayerMaxHealth()} · Attack ${displayedAttack} · Defense ${displayedDefense}`;
  document.querySelector("#enemy-control-meter").max = activeEnemy?.controlMax || 12;
  document.querySelector("#enemy-control-meter").value = activeEnemy?.control || 0;
  document.querySelector("#enemy-control-value").textContent = `${activeEnemy?.control || 0} / ${activeEnemy?.controlMax || 0}`;
  document.querySelector("#enemy-control").textContent = activeEnemy
    ? "Lv " + activeEnemy.level + " · Atk " + activeEnemy.attack + " · Def " + enemyBattleDefense(activeEnemy)
    : "0";
  updateMultiBattleDisplay();
  updateBattleTargets();
  renderKyleRematchStatus();
  renderBattlePresentation();
}

function finishBattleProgress(outcome) {
  if (outcome === "win" && playerState.health > 0 && playerState.upgrades.seasonedVeteran && !seasonedVeteranBattleCounted && seasonedVeteranBattleBonus < 5) {
    seasonedVeteranBattleCounted = true;
    seasonedVeteranBattleBonus += 1;
    playerState.maxHealth += 1;
    playerState.health = Math.min(playerState.maxHealth, playerState.health + 1);
  }
  battleTemporaryHealth = 0;
  playerState.health = Math.min(playerState.health, playerState.maxHealth);
  summonedStars = [];
  battlePermaGuardBonus = 0; battlePermaSpikeBonus = 0; cottonArmorHitsTaken = 0;
  comboMomentumBonus = 0;
  battleAttackBoost = 0; battleDefenseBoost = 0; battleDefending = false;
  enemyStunTurns = 0; extraLifeActive = false; defendPlusBlockNext = false;
  renderSummonedStars();
}

function setBattleButtons(disabled) {
  battleBusy = disabled;
  document.querySelectorAll(".battle-actions button").forEach((button) => {
    button.disabled = disabled;
  });
  if (!playerState.hasStaff) {
    document.querySelector("#attack-action").disabled = true;
    document.querySelector("#light-spell-action").disabled = true;
    document.querySelector("#soul-spell-action").disabled = true;
  }
  updateBattleActions();
  updateBattleTargets();
}

function updateBattleActions() {
  const hasStrengthen = playerState.upgrades.strengthen > 0;
  const actionsDisabled = battleBusy || targetPickerOpen;
  document.querySelector(".battle-actions").classList.toggle("magic-menu-open", !!playerState.magic && magicMenuOpen);
  renderBattlePresentation();
  document.querySelector("#attack-action").textContent = playerState.magic ? "Magic" : "Attack";
  document.querySelector("#attack-action").setAttribute("aria-expanded", String(playerState.magic && magicMenuOpen));
  const starfallUnlocked = daggerTestMode.starfallUnlocked && playerState.magic;
  document.querySelector("#light-spell-action").classList.toggle("hidden", !playerState.magic || !magicMenuOpen || starfallUnlocked);
  document.querySelector("#soul-spell-action").classList.toggle("hidden", !playerState.magic || !magicMenuOpen || starfallUnlocked);
  document.querySelector("#starfall-action").classList.toggle("hidden", !starfallUnlocked || !magicMenuOpen);
  document.querySelector("#dark-spell-action").classList.toggle("hidden", !playerState.upgrades.darkSpell || !magicMenuOpen);
  document.querySelector("#multi-spell-action").classList.toggle("hidden", !playerState.upgrades.multiSpell || !magicMenuOpen);
  document.querySelector("#heal-now-action").classList.toggle("hidden", !hasStrengthen || !strengthenMenuOpen);
  document.querySelector("#strengthen-attack-action").classList.toggle("hidden", !hasStrengthen || !strengthenMenuOpen);
  document.querySelector("#strengthen-defense-action").classList.toggle("hidden", !hasStrengthen || !strengthenMenuOpen);
  document.querySelector("#attack-action").disabled = actionsDisabled || !playerState.hasStaff;
  document.querySelector("#light-spell-action").disabled = actionsDisabled || !playerState.hasStaff || !playerState.magic;
  document.querySelector("#starfall-action").disabled = actionsDisabled || !playerState.hasStaff || !starfallUnlocked;
  document.querySelector("#dark-spell-action").disabled = actionsDisabled || !playerState.hasStaff || !playerState.upgrades.darkSpell;
  document.querySelector("#multi-spell-action").disabled = actionsDisabled || !playerState.hasStaff || !playerState.upgrades.multiSpell;
  const soulButton = document.querySelector("#soul-spell-action");
  const soulUsesLeft = Math.max(0, (playerState.upgrades.soulSpell3 ? 2 : 1) - soulSpellUsesThisBattle);
  soulButton.disabled = actionsDisabled || !playerState.hasStaff || !playerState.magic || soulUsesLeft === 0;
  soulButton.classList.toggle("spell-used", soulUsesLeft === 0);
  soulButton.setAttribute("aria-label", soulUsesLeft === 0 ? "Soul Spell, no uses left this battle"
    : "Soul Spell, " + soulUsesLeft + " use" + (soulUsesLeft === 1 ? "" : "s") + " left");
  ["#heal-action", "#heal-now-action", "#strengthen-attack-action", "#strengthen-defense-action"].forEach(id => {
    document.querySelector(id).disabled = actionsDisabled;
  });
}
function playBattleEffect(name) {
  const stage = document.querySelector(".battle-stage");
  stage.classList.remove("attack-effect", "defend-effect", "heal-effect");
  void stage.offsetWidth;
  stage.classList.add(name);
}

function enemyTurn() {
  if (kyleRematch) { kyleRematchEnemyTurn(); return; }
  if (currentScreen !== "battle") return;
  if (!livingBattleEnemies().length) { finishRestoration(false); return; }
  enemyPhaseInProgress = true;
  const phantomDodge = daggerTestMode.phantomReflexReady;
  daggerTestMode.phantomReflexReady = false;
  const messages = [];
  const actionMessage = document.querySelector("#battle-message").textContent;
  for (const attacker of livingBattleEnemies()) {
    if (attacker.restored || attacker.control <= 0) continue;
    if (attacker.stunTurns > 0) {
      if (attacker.id === "kyle-boss" && Math.random() < 0.20) {
        const escapedTurns = attacker.stunTurns;
        attacker.stunTurns = 0;
        messages.push(`Kyle breaks free of the stun and shakes off the remaining ${escapedTurns} turn${escapedTurns === 1 ? "" : "s"}.`);
      } else {
        attacker.stunTurns -= 1;
        messages.push((attacker.battleLabel || "Enemy") + " is stunned and cannot attack.");
        continue;
      }
    }
    if (phantomDodge) {
      messages.push("Phantom Reflex makes you dodge " + (attacker.battleLabel || "the enemy") + "'s attack completely.");
      attacker.chasing = false; attacker.route = []; attacker.routeUntil = 0; attacker.movingUntil = 0;
      continue;
    }
    const livingStars = summonedStars.filter(star => star.health > 0);
    const kyleAttackRoll = attacker.id === "kyle-boss" ? Math.random() : 1;
    const kyleAreaAttack = kyleAttackRoll < 0.25;
    const targetStar = !kyleAreaAttack && livingStars.length && Math.random() < 0.45
      ? livingStars[Math.floor(Math.random() * livingStars.length)] : null;
    const targetsKing = !targetStar;
    if (targetsKing && playerState.upgrades.venom && Math.random() < 0.05) applyPoison(attacker, "Poison");
    if (targetsKing && playerState.upgrades.dodge && Math.random() < 0.07) {
      messages.push("You dodge " + (attacker.battleLabel || "the enemy") + "'s attack!");
      attacker.chasing = false; attacker.route = []; attacker.routeUntil = 0; attacker.movingUntil = 0;
      continue;
    }
    const critical = rollCriticalHit();
    const kyleStunAttack = kyleAttackRoll >= 0.25 && kyleAttackRoll < 0.35;
    const effectiveDefense = targetsKing
      ? effectiveBattleDefense()
      : Math.round(targetStar.defense);
    const baseDamage = Math.max(1, attacker.attack - effectiveDefense);
    const guardedCritical = critical && !(targetsKing && battleDefending && playerState.strongDefend);
    const incomingDamage = guardedCritical ? baseDamage * 2 : baseDamage;
    let damage = targetsKing && battleDefending && !guardedCritical ? Math.max(1, Math.round(incomingDamage / 2)) : incomingDamage;
    if (kyleStunAttack) damage = Math.max(1, Math.round(damage * 0.5));
    let reflectedDamage = 0;
    if (targetsKing && battleDefending && playerState.upgrades.reflect && Math.random() < 0.20) {
      damage = 0; reflectedDamage = Math.max(1, Math.round(incomingDamage * 0.40));
    }
    if (targetsKing && battleDefending && defendPlusBlockNext) { damage = 0; defendPlusBlockNext = false; }
    if (targetsKing) damage = applyCottonArmor(damage);
    const kingThornsDamage = kingThornsDamageFor(attacker);
    const thornsDamage = targetsKing ? kingThornsDamage
      : playerState.upgrades.thornsAround ? Math.max(0, Math.round(kingThornsDamage * 0.40)) : 0;
    if (playerState.upgrades.spikyInjection && thornsDamage > 0) applyPoison(attacker, "Spiky Injection", 0.009);
    if (targetsKing) playerState.health = Math.max(0, playerState.health - damage);
    else targetStar.health = Math.max(0, targetStar.health - damage);
    const stunnedKing = kyleStunAttack && targetsKing && damage > 0;
    if (stunnedKing) enemyStunTurns = 2;
    attacker.control = Math.max(0, attacker.control - thornsDamage - reflectedDamage);
    const attackerName = attacker.battleLabel || attacker.name || "The enemy";
    messages.push(attackerName + (kyleAreaAttack ? " uses Area Attack on the King for " : kyleStunAttack ? (targetsKing ? " uses Stunning Strike on the King for " : " uses Stunning Strike on " + targetStar.name + " for ") : (targetsKing ? " strikes the King for " : " strikes " + targetStar.name + " for ")) + damage + " damage."
      + (guardedCritical ? " Critical hit!" : "")
      + (stunnedKing ? " The King is stunned for 2 turns." : "")
      + (thornsDamage + reflectedDamage ? " Thorns and defenses reflect " + (thornsDamage + reflectedDamage) + " Control." : "")
      + (!targetsKing && targetStar.health === 0 ? " " + targetStar.name + " falls!" : ""));
    if (kyleAreaAttack) {
      for (const star of livingStars.filter(candidate => candidate.health > 0)) {
        const starAttack = critical ? attacker.attack * 2 : attacker.attack;
        let starDamage = Math.max(1, starAttack - Math.round(star.defense));
        if (kyleStunAttack) starDamage = Math.max(1, Math.round(starDamage * 0.5));
        star.health = Math.max(0, star.health - starDamage);
        const starThornsDamage = playerState.upgrades.thornsAround
          ? Math.max(0, Math.round(kingThornsDamageFor(attacker) * 0.40)) : 0;
        if (playerState.upgrades.spikyInjection && starThornsDamage > 0) applyPoison(attacker, "Spiky Injection", 0.009);
        attacker.control = Math.max(0, attacker.control - starThornsDamage);
        messages.push(`Area Attack hits ${star.name} for ${starDamage} damage.${starThornsDamage ? ` Its thorns reflect ${starThornsDamage} Control.` : ""}${star.health === 0 ? ` ${star.name} falls!` : ""}`);
      }
    }
    if (targetsKing && playerState.health === 0) {
      if (extraLifeActive) {
        extraLifeActive = false; playerState.health = effectivePlayerMaxHealth();
        if (playerState.upgrades.venom) applyPoison(attacker, "Extra Life venom");
        messages.push("Extra Life brings you back at full health!");
      } else {
        enemyPhaseInProgress = false; battleDefending = false;
        document.querySelector("#battle-message").textContent += " " + messages.join(" ");
        tickBattlePoison(); updateBattleStats();
        if (battleEnemies.some(enemy => !enemy.restored && enemy.control <= 0)) finishRestoration(false);
        showLoseScreen(); return;
      }
    }
  }
  battleDefending = false; enemyPhaseInProgress = false;
  document.querySelector("#battle-message").textContent = [actionMessage, ...messages].filter(Boolean).join(" ");
  tickBattlePoison(); updateBattleStats();
  if (battleEnemies.some(enemy => !enemy.restored && enemy.control <= 0)) { finishRestoration(false); return; }
  if (enemyStunTurns > 0) {
    enemyStunTurns -= 1;
    document.querySelector("#battle-message").textContent = "The King is stunned and loses this turn.";
    setBattleButtons(true);
    queueEnemyTurn();
    return;
  }
  setBattleButtons(false);
}

function effectivePlayerMaxHealth() {
  return playerState.maxHealth + battleTemporaryHealth;
}

function effectiveBattleDefense() {
  const starSupport = summonedStars.filter(star => star.health > 0 && star.role === "defense").length * 5;
  return Math.round((playerState.defense + battlePermaGuardBonus + starSupport) * (1 + battleDefenseBoost));
}

function applyCottonArmor(damage) {
  if (damage > 0 && playerState.upgrades.cottonArmor && cottonArmorHitsTaken < 3) {
    cottonArmorHitsTaken += 1;
    return Math.round(damage * 0.85);
  }
  return damage;
}

function kingThornsDamageFor(attacker) {
  if (!playerState.thorns) return 0;
  const increase = (playerState.upgrades.thornsAround ? 0.10 : 0) + battlePermaSpikeBonus;
  return Math.max(1, Math.round(Math.max(1, attacker.attack / 4) * (1 + increase)));
}

function applyPoison(enemy, source, rate = 0.10) {
  if (!enemy || enemy.restored || enemy.control <= 0) return;
  if (!Array.isArray(enemy.poisonStacks)) enemy.poisonStacks = [];
  const initialControl = enemy.control;
  enemy.poisonStacks.push({ initialControl, dealt: 0, rate, cap: Math.floor(initialControl * 2 / 3) });
  document.querySelector("#battle-message").textContent += ` ${source} poisons the enemy.`;
}

function tickPoison(target = activeEnemy) {
  if (!target?.poisonStacks?.length || target.restored) return;
  let damageTotal = 0;
  target.poisonStacks = target.poisonStacks.filter(stack => {
    const remaining = Math.max(0, stack.cap - stack.dealt);
    const damage = Math.min(remaining, Math.max(1, Math.floor(stack.initialControl * (stack.rate ?? 0.10))), target.control);
    if (damage > 0) { target.control -= damage; stack.dealt += damage; damageTotal += damage; }
    return stack.dealt < stack.cap && target.control > 0;
  });
  if (damageTotal) document.querySelector("#battle-message").textContent += " " + (target.battleLabel || "Enemy") + " poison deals " + damageTotal + " Control damage.";
}

function tickBattlePoison() {
  livingBattleEnemies().forEach(enemy => {
    tickPoison(enemy);
    if (!enemy.cheatPoisonStacks?.length || enemy.restored) return;
    let damageTotal = 0;
    enemy.cheatPoisonStacks = enemy.cheatPoisonStacks.filter(stack => {
      const damage = Math.min(enemy.control, Math.max(1, Math.floor(stack.healthStat * 0.05)));
      if (damage > 0) { enemy.control -= damage; damageTotal += damage; }
      return enemy.control > 0;
    });
    if (damageTotal) document.querySelector("#battle-message").textContent += " "
      + (enemy.battleLabel || "Enemy") + " *placeholdername poison deals " + damageTotal + " Control damage.";
  });
}

function processSummonedStarTurn() {
  if (currentScreen !== "battle") return;
  const messages = [];
  for (const star of summonedStars.filter(candidate => candidate.health > 0)) {
    if (star.role === "heal") {
      const healed = Math.min(5, effectivePlayerMaxHealth() - playerState.health);
      if (healed > 0) { playerState.health += healed; messages.push(`${star.name} heals the King for ${healed} health.`); }
    } else if (star.role === "attack") {
      const target = activeEnemy && !activeEnemy.restored && activeEnemy.control > 0 ? activeEnemy : livingBattleEnemies()[0];
      if (!target) continue;
      const damage = Math.min(target.control, damageAfterEnemyDefense(star.attack, enemyBattleDefense(target)));
      target.control = Math.max(0, target.control - damage);
      messages.push(`${star.name} attacks ${target.battleLabel || target.name} for ${damage} Control.`);
      if (playerState.upgrades.divineOverflow && damage > 0) {
        const healed = Math.min(star.maxHealth - star.health, Math.max(1, Math.round(damage * 0.5)));
        if (healed > 0) { star.health += healed; messages.push(`${star.name} steals back ${healed} health.`); }
      }
    }
  }
  if (messages.length) document.querySelector("#battle-message").textContent += " " + messages.join(" ");
  if (battleEnemies.some(enemy => !enemy.restored && enemy.control <= 0)) finishRestoration(false);
  updateBattleStats();
}

function queueEnemyTurn() {
  processSummonedStarTurn();
  if (currentScreen !== "battle" || !livingBattleEnemies().length) return;
  battleTimer = window.setTimeout(() => {
    battleTimer = null;
    if (currentScreen !== "battle") return;
    if (kyleRematch) kyleRematchEnemyTurn();
    else enemyTurn();
  }, 650);
}

function rollCriticalHit() {
  return Math.random() < playerState.criticalChance;
}

function showLoseScreen() {
  cleanupKyleRematch('lose');
  finishBattleProgress("lose");
  saveProgress();
  clearSkillChecks();
  clearAttackTiming();
  window.clearTimeout(battleTimer);
  setBattleButtons(false);
  showScreen("lose");
}

function revivePlayerAtAreaStart() {
  const area = areas[currentAreaId];
  playerState.health = playerState.maxHealth;
  player.x = area.start.x * config.tileSize + (config.tileSize - player.width) / 2;
  player.y = area.start.y * config.tileSize + 2;
  area.enemies.forEach((enemy) => {
    if (enemy.chasing || enemy.regionBoss) {
      enemy.x = enemy.spawnX;
      enemy.y = enemy.spawnY;
    }
    enemy.chasing = false;
    delete enemy.guardianPursuit;
    enemy.route = [];
    enemy.routeUntil = 0;
    enemy.movingUntil = 0;
  });
  contactLockedUntil = performance.now() + config.contactCooldown * 2;
  updateHud();
  showScreen("game");
}

function attackAction() {
  if (battleBusy || !activeEnemy) return;
  if (!playerState.hasStaff) { document.querySelector("#battle-message").textContent = "You need the Pristine Staff to attack."; return; }
  if (playerState.magic) { magicMenuOpen = !magicMenuOpen; updateBattleActions(); return; }
  requestTargetedAction({ name: "Attack", verb: "Your radiant slash", attackPower: playerState.restorePower, extraHeal: 0, canDouble: true });
}
function lightSpellAction() {
  if (battleBusy || !activeEnemy || !playerState.magic || !playerState.hasStaff) return;
  magicMenuOpen = false; updateBattleActions();
  requestTargetedAction({ name: "Light Spell", verb: "Your light spell",
    attackPower: currentAttackPower() + 2 + playerState.lightSpellBonus, extraHeal: 0 });
}
function starfallAction() {
  if (battleBusy || !activeEnemy || !playerState.magic || !playerState.hasStaff || !daggerTestMode.starfallUnlocked) return;
  magicMenuOpen = false; updateBattleActions();
  const stunTurns = playerState.soulSpellStunBonus ? 2 : 1;
  requestTargetedAction({ name: "Starfall Vengence", verb: "Starfall Vengence",
    fixedDamage: playerState.lightSpellBonus ? 55 : 50, stunTurns, areaAttack: true, starfall: true });
}
function darkSpellAction() {
  if (battleBusy || !activeEnemy || !playerState.magic || !playerState.hasStaff || !playerState.upgrades.darkSpell) return;
  magicMenuOpen = false; updateBattleActions();
  requestTargetedAction({ name: "Dark Spell", verb: "Dark Spell", darkSpell: true });
}

function multiSpellAction() {
  if (battleBusy || !activeEnemy || !playerState.hasStaff || !playerState.upgrades.multiSpell) return;
  if (summonedStars.some(star => star.health > 0)) {
    document.querySelector("#battle-message").textContent = "Multi Spell can be used again only after all three stars fall.";
    return;
  }
  magicMenuOpen = false;
  const roles = summonedStars.length === 3 ? summonedStars.map(star => star.role) : ["defense", "heal", "attack"];
  let starHealth = Math.round(playerState.health / 10) * 10;
  if (starHealth > playerState.health) starHealth -= 10;
  starHealth = Math.max(0, starHealth);
  summonedStars = roles.map((role, index) => ({
    id: `summoned-star-${index + 1}`, name: `Star ${index + 1}`, role,
    health: starHealth, maxHealth: starHealth, defense: Math.round(playerState.defense * 0.5),
    attack: 10, restored: false
  }));
  document.querySelector("#battle-message").textContent = "Three stars appear in front of the King. Tap a star to cycle its mode.";
  updateBattleActions(); updateBattleStats(); renderSummonedStars(); setBattleButtons(true);
  window.requestAnimationFrame(() => queueEnemyTurn());
}

function activateDaggerCheat() {
  if (daggerTestMode.cheatActive) return;
  daggerTestMode.previousStats = {
    magic: playerState.magic, hasStaff: playerState.hasStaff,
    lifeSteal: playerState.lifeSteal, strongDefend: playerState.strongDefend
  };
  playerState.restorePower += 35;
  playerState.maxHealth += 30;
  playerState.health += 30;
  playerState.defense += 35;
  playerState.magic = true;
  playerState.hasStaff = true;
  playerState.lifeSteal = 1;
  playerState.strongDefend = true;
  daggerTestMode.starfallUnlocked = true;
  daggerTestMode.cheatActive = true;
  daggerTestMode.cheatSequence = [];
  daggerTestMode.phantomReflexReady = false;
  updateBattleActions();
  showTemporaryPrompt("The dagger unlocks Starfall Vengence, Phantom Reflex, and *placeholdername. Your power surges!");
}

function soulSpellAction() {
  const maxUses = playerState.upgrades.soulSpell3 ? 2 : 1;
  if (battleBusy || !activeEnemy || soulSpellUsesThisBattle >= maxUses || !playerState.magic || !playerState.hasStaff) return;
  soulSpellUsesThisBattle += 1; soulSpellUsed = soulSpellUsesThisBattle >= maxUses;
  const stunTurns = 2 + playerState.soulSpellStunBonus;
  magicMenuOpen = false; updateBattleActions();
  requestTargetedAction({ name: "Soul Spell", verb: "Your soul spell",
    fixedDamage: 2 + playerState.soulSpellBonus, extraHeal: 0, stunTurns });
}

function performPlayerAttack(action) {
  if (currentScreen !== "battle" || !activeEnemy || activeEnemy.restored || battleBusy) return;
  setBattleButtons(true); playBattleEffect("attack-effect");
  const isKyle = activeEnemy.id === "kyle-boss" || activeEnemy.name === "Kyle" || activeEnemy.rematchKyle;
  const darkSpellDamage = action.darkSpell
    ? Math.round(currentAttackPower() * (1 + battleAttackBoost) * (isKyle ? 2 : activeEnemy.kind === "boss" ? 0.5 : 0)) : null;
  const fixedDamage = action.darkSpell ? darkSpellDamage : action.fixedDamage;
  const baseAttack = fixedDamage ?? Math.round(action.attackPower * (1 + battleAttackBoost));
  const critical = action.darkSpell ? false : rematchCriticalHit(activeEnemy, fixedDamage === undefined && rollCriticalHit());
  const oneStrike = fixedDamage === undefined
    ? damageAfterEnemyDefense(critical ? baseAttack * 2 : baseAttack, enemyBattleDefense(activeEnemy)) : fixedDamage;
  const doubleStrike = action.canDouble && playerState.doubleAttack && !playerState.upgrades.flurry && Math.random() < 0.15;
  const hitCount = doubleStrike ? 2 : 1;
  const power = oneStrike * hitCount;
  document.querySelector("#battle-message").textContent = "Your attack is ready.";
  updateBattleStats();
  const startedAt = performance.now();
  pendingAttack = { enemy: activeEnemy, power, extraHeal: action.extraHeal ?? 0, hitCount, critical, doubleStrike, canDouble: !!action.canDouble, verb: action.verb,
    flurryEligible: action.name === "Attack" || action.name === "Light Spell",
    physical: action.name === "Attack", darkSpell: !!action.darkSpell,
    stunTurns: action.stunTurns || 0, areaAttack: !!action.areaAttack, starfall: !!action.starfall, startedAt, deadline: startedAt + attackTimingDuration };
  const timing = document.querySelector("#attack-timing"); timing.classList.remove("timing-open"); void timing.offsetWidth; timing.classList.add("timing-open");
  document.querySelector("#attack-boost").disabled = false; attackTimingTimer = window.setTimeout(resolvePlayerAttack, attackTimingDuration);
}
function boostPlayerAttack() {
  if (currentScreen !== "battle" || !pendingAttack || performance.now() >= pendingAttack.deadline) return;
  const position = clamp((performance.now() - pendingAttack.startedAt) / attackTimingDuration, 0, 1);
  const distanceFromCenter = Math.abs(position - 0.5);
  const bonus = distanceFromCenter <= 0.025 ? 0.25 : distanceFromCenter <= 0.12 ? 0.2 : 0;
  resolvePlayerAttack(bonus);
}

function clearAttackTiming() {
  window.clearTimeout(attackTimingTimer);
  attackTimingTimer = null;
  pendingAttack = null;
  document.querySelector("#attack-timing").classList.remove("timing-open");
  document.querySelector("#attack-boost").disabled = true;
}

function resolvePlayerAttack(bonus = 0) {
  if (!pendingAttack) return;
  const { enemy, power: basePower, extraHeal, hitCount, critical, doubleStrike: pendingDoubleStrike, canDouble, flurryEligible, physical, darkSpell, verb, stunTurns, areaAttack, starfall } = pendingAttack;
  clearAttackTiming();
  if (currentScreen !== "battle" || enemy !== activeEnemy || enemy.restored) return;
  const flurry = playerState.upgrades.flurry && flurryEligible && bonus === 0.25;
  const doubleStrike = canDouble && playerState.upgrades.flurry && playerState.doubleAttack
    ? Math.random() < (flurry ? 0.075 : 0.15) : pendingDoubleStrike;
  let power = Math.round(basePower * (1 + bonus));
  let effectiveHitCount = hitCount;
  if (flurry) {
    const spellAttack = Math.round((currentAttackPower() + 2 + playerState.lightSpellBonus) * (1 + battleAttackBoost));
    const lightSpellHit = damageAfterEnemyDefense(critical ? spellAttack * 2 : spellAttack, enemyBattleDefense(enemy));
    effectiveHitCount = doubleStrike ? 6 : 4;
    power = Math.max(1, lightSpellHit - 3) * effectiveHitCount;
  } else if (doubleStrike && !pendingDoubleStrike) {
    power *= 2;
    effectiveHitCount = 2;
  }
  if (playerState.upgrades.comboMomentum) {
    comboMomentumBonus = bonus === 0.25 ? Math.min(0.25, comboMomentumBonus + 0.02) : 0;
    power = Math.round(power * (1 + comboMomentumBonus));
  }
  const areaTriggered = areaAttack || (playerState.upgrades.areaAttack
    && (critical || doubleStrike || flurry || (physical && Math.random() < 0.25)));
  const damageTargets = areaTriggered ? livingBattleEnemies() : [enemy];
  damageTargets.forEach(target => { target.control = Math.max(0, target.control - power); });
  if (bonus === 0.25 && daggerTestMode.cheatActive) daggerTestMode.phantomReflexReady = true;
  let cheatPoisoned = false;
  if (daggerTestMode.cheatActive && Math.random() < 0.50) {
    livingBattleEnemies().forEach(target => {
      if (!Array.isArray(target.cheatPoisonStacks)) target.cheatPoisonStacks = [];
      target.cheatPoisonStacks.push({ healthStat: target.controlMax });
      cheatPoisoned = true;
    });
  }
  const stunnedEnemies = [];
  if (starfall && bonus === 0.25 && damageTargets.length) {
    const first = damageTargets[Math.floor(Math.random() * damageTargets.length)];
    if (applyBattleStun(first, stunTurns)) stunnedEnemies.push(first);
    damageTargets.forEach(target => {
      if (target === first) return;
      if (Math.random() < 0.20 && applyBattleStun(target, stunTurns)) stunnedEnemies.push(target);
    });
  } else if (stunTurns > 0) {
    if (applyBattleStun(enemy, stunTurns)) stunnedEnemies.push(enemy);
  }
  const timingText = bonus === 0.25 ? (flurry ? "Perfect! " : "Perfect! +25%. ") : bonus === 0.2 ? "Center hit! +20%. " : "";
  const stunText = stunnedEnemies.length ? " Stuns " + stunnedEnemies.map(target => target.battleLabel || target.name).join(", ") + " for " + stunTurns + " turn" + (stunTurns === 1 ? "." : "s.") : "";
  const damageText = areaTriggered
    ? verb + " hits all " + damageTargets.length + " enemies for " + power + " Control each."
    : (flurry ? "Flurry (" + effectiveHitCount + " hits)" : verb) + " reduces Control by " + power + ".";
  document.querySelector("#battle-message").textContent = timingText + (critical ? "Critical hit! " : "") + damageText + stunText + (doubleStrike ? " Double attack!" : "")
    + (cheatPoisoned ? " *placeholdername poisons every enemy." : "")
    + (playerState.upgrades.comboMomentum && bonus === 0.25 ? ` Combo Momentum is now ${Math.round(comboMomentumBonus * 100)}%.` : "")
    + (playerState.upgrades.comboMomentum && bonus !== 0.25 ? " Combo Momentum resets." : "")
    + (bonus === 0.25 && daggerTestMode.cheatActive ? " Phantom Reflex is ready for the next enemy turn." : "");
  if (!rematchAttackRetaliation(damageTargets, effectiveHitCount, physical && !flurry, critical)) return;
  updateBattleStats();
  if (!darkSpell && playerState.upgrades.poison && playerState.lifeSteal) {
    for (let hit = 0; hit < effectiveHitCount; hit += 1) if (Math.random() < 0.05) applyPoison(enemy, "Life Steal");
  }
  const lifeStealHeal = playerState.lifeSteal && power > 0 ? Math.max(1, Math.round(power * (playerState.upgrades.divineOverflow ? 0.55 : 0.50))) : 0;
  const finishAttack = healBonus => completePlayerAttack(enemy, lifeStealHeal + Math.ceil(lifeStealHeal * healBonus) + extraHeal, effectiveHitCount, darkSpell);
  if (playerState.lifeSteal && power > 0 && !darkSpell) startSkillChecks("lifeSteal", skillCheckSettings.lifeStealCount, finishAttack);
  else finishAttack(0);
}

function completePlayerAttack(enemy, totalHeal, hitCount, darkSpell = false) {
  if (currentScreen !== 'battle' || activeEnemy !== enemy || enemy.restored) return;
  lastPlayerAction = "attack";
  if (totalHeal) { playerState.health = Math.min(effectivePlayerMaxHealth(), playerState.health + totalHeal); document.querySelector("#battle-message").textContent += ` You restore ${totalHeal} health.`; }
  if (!darkSpell) applyAttackMilestones(hitCount);
  updateBattleStats();
  if (battleEnemies.some(enemy => !enemy.restored && enemy.control <= 0)) { finishRestoration(true); return; }
  queueEnemyTurn();
}
function applyAttackMilestones(hitCount) {
  if (playerState.wither) { witherAttackCount += hitCount; while (witherAttackCount >= 5) { witherAttackCount -= 5; const witherRate = activeEnemy.kind === "boss" ? 0.05 : 0.15; const damage = Math.min(activeEnemy.control, Math.round(activeEnemy.controlMax * witherRate)); activeEnemy.control = Math.max(0, activeEnemy.control - damage); document.querySelector("#battle-message").textContent += ` Wither removes ${damage} Control.`; if (playerState.upgrades.divineOverflow && damage > 0) { battleTemporaryHealth += damage; playerState.health += damage; document.querySelector("#battle-message").textContent += ` Divine Overflow adds ${damage} temporary health.`; } if (playerState.upgrades.poison && Math.random() < 0.25) applyPoison(activeEnemy, "Wither"); } }
  if (playerState.healOverTime) { healOverTimeAttackCount += hitCount; while (healOverTimeAttackCount >= 10) { healOverTimeAttackCount -= 10; const baseHeal = Math.round((effectivePlayerMaxHealth() - playerState.health) * 0.2); const bonusHeal = playerState.upgrades.healOverTime2 ? healOverTimeBonus + 5 : 0; const healed = Math.min(baseHeal + bonusHeal, effectivePlayerMaxHealth() - playerState.health); if (healed > 0) { playerState.health += healed; document.querySelector("#battle-message").textContent += ` Heal Over Time restores ${healed} health.`; } if (playerState.upgrades.healOverTime2) healOverTimeBonus += 5; } }
}
function currentAttackPower() {
  return playerState.magic ? playerState.restorePower + 1 : playerState.restorePower;
}

function enemyBattleDefense(enemy) {
  return enemy.defense;
}

function damageAfterEnemyDefense(attack, defense) {
  return Math.max(1, Math.round(attack / Math.max(1, defense / 2)));
}

function defendAction() {
  if (currentScreen !== "battle" || !activeEnemy || bossDefeated(activeEnemy) || battleBusy) return;
  setBattleButtons(true);
  if (daggerTestMode.enabled) {
    battleDefending = false;
    playBattleEffect("defend-effect");
    battleEnemies.forEach(enemy => { if (!enemy.restored) enemy.control = 0; });
    updateBattleStats();
    finishRestoration();
    return;
  }
  const previousAction = lastPlayerAction;
  battleDefending = true;
  let defenseMessage = playerState.strongDefend
    ? "A stronger protective light surrounds you. Enemy critical hits are canceled while defending."
    : "A protective light surrounds you. Your next hit is reduced.";
  if (playerState.upgrades.defendPlus && !defendPlusTriggered) {
    const chance = Math.random() < 0.30;
    if (chance && previousAction === "attack") {
      defendPlusTriggered = true;
      defendPlusBlockNext = true;
      defenseMessage = "Defend+ activates! The next enemy attack deals no damage.";
    } else if (chance && previousAction === "heal") {
      defendPlusTriggered = true;
      extraLifeActive = true;
      if (playerState.upgrades.venom && Math.random() < 0.30) applyPoison(activeEnemy, "Defend+ venom");
      defenseMessage = "Defend+ activates! Extra Life will restore you to full health if you fall.";
    }
  }
  if (playerState.upgrades.permaGuard) battlePermaGuardBonus = Math.min(15, battlePermaGuardBonus + 2);
  if (playerState.upgrades.permaSpike) battlePermaSpikeBonus = Math.min(0.50, battlePermaSpikeBonus + 0.10);
  lastPlayerAction = "defend";
  playBattleEffect("defend-effect");
  document.querySelector("#battle-message").textContent = defenseMessage;
  updateBattleStats();
  queueEnemyTurn();
}

function healAction() {
  if (battleBusy) return;
  if (playerState.upgrades.strengthen) { strengthenMenuOpen = !strengthenMenuOpen; updateBattleActions(); return; }
  useHeal();
}
function useHeal() {
  if (currentScreen !== 'battle' || battleBusy || !activeEnemy || bossDefeated(activeEnemy)) return;
  setBattleButtons(true); playBattleEffect("heal-effect");
  healOverTimeBonus = 0;
  const enemy = activeEnemy;
  const finishHeal = (bonus) => {
    if (currentScreen !== 'battle' || activeEnemy !== enemy || enemy.restored) return;
    const amount = Math.round(playerState.healAmount * (1 + bonus));
    const restored = Math.min(amount, effectivePlayerMaxHealth() - playerState.health);
    playerState.health += restored;
    lastPlayerAction = "heal";
    document.querySelector('#battle-message').textContent = restored ? `Warm light restores ${restored} health.` : 'Your health is already full.';
    updateBattleStats();
    queueEnemyTurn();
  };
  if (playerState.upgrades.health) startSkillChecks('heal', 1, finishHeal);
  else finishHeal(0);
}
function strengthenAction(stat) {
  if (battleBusy || playerState.health <= 1) return;
  setBattleButtons(true); const sacrifice = Math.ceil(playerState.health * (playerState.upgrades.strengthen2 ? 0.45 : 0.5)); playerState.health = Math.max(1, playerState.health - sacrifice);
  if (stat === "attack") battleAttackBoost += playerState.upgrades.strengthen2 ? 0.30 : 0.15; else battleDefenseBoost += playerState.upgrades.strengthen2 ? 0.30 : 0.15;
  strengthenMenuOpen = false; playBattleEffect("defend-effect");
  lastPlayerAction = "strengthen";
  document.querySelector("#battle-message").textContent = `Strengthen sacrifices ${sacrifice} health. ${stat === "attack" ? "Attack" : "Defense"} is boosted by ${playerState.upgrades.strengthen2 ? 30 : 15}% for this battle.`;
  updateBattleStats(); queueEnemyTurn();
}
function finishRestoration(advanceEnemyTurn = false) {
  if (kyleRematch) { finishKyleRematch(advanceEnemyTurn); return; }
  const defeated = battleEnemies.filter(enemy => !enemy.restored && enemy.control <= 0);
  if (!defeated.length) return;
  clearAttackTiming(); clearSkillChecks(); window.clearTimeout(battleTimer);
  let totalReward = 0;
  let finalResult = null;
  defeated.forEach(restoredEnemy => {
    if (restoredEnemy.id === "kyle-boss") awardSaveSticker("kyle-defeated");
    if (restoredEnemy.kind === "boss" && playerState.health === 1) awardSaveSticker("i-didnt-hear-no-bell");
    const mountainCreature = azureMountainFloors.includes(currentAreaId) && restoredEnemy.kind !== "boss";
    const reward = mountainCreature ? 0 : restoredEnemy.kind !== "boss" && restoredEnemy.visual === "flying" ? 10 : config.restoreReward;
    totalReward += reward; playerState.divinePoints += reward;
    finalResult = restoreMapEnemy(restoredEnemy, currentAreaId);
  });
  const restoredEnemy = defeated[defeated.length - 1];
  const { area, remainingEnemies, areaCleared } = finalResult;
  const survivors = livingBattleEnemies();
  if (!survivors.length) finishBattleProgress(playerState.health > 0 ? "win" : "lose");
  checkFullRestorationSticker(); saveProgress(true);
  document.querySelector("#battle-enemy").classList.add("restored"); updateHud();
  window.clearTimeout(restorationTimer);
  if (survivors.length) {
    if (!activeEnemy || activeEnemy.restored || activeEnemy.control <= 0) activeEnemy = survivors[0];
    updateBattleEnemyDisplay(); updateBattleStats();
    const howMany = defeated.length;
    document.querySelector("#battle-message").textContent = "RESTORED! " + howMany + " " + (howMany === 1 ? "enemy" : "enemies")
      + (totalReward ? ". You earned " + totalReward + " Divine Points." : ". These mountain creatures did not drop Divine Points.")
      + " " + survivors.length + " " + (survivors.length === 1 ? "enemy remains." : "enemies remain.");
    if (advanceEnemyTurn) queueEnemyTurn(); else setBattleButtons(false);
    return;
  }
  activeEnemy = restoredEnemy; updateBattleEnemyDisplay();
  document.querySelector("#battle-message").textContent = totalReward
    ? "RESTORED! You earned " + totalReward + " Divine Points."
    : "RESTORED! These mountain creatures did not drop Divine Points.";
  updateBattleStats();
  restorationTimer = window.setTimeout(() => {
    restorationTimer = null;
    if (currentScreen !== "battle" || activeEnemy !== restoredEnemy) return;
    contactLockedUntil = performance.now() + config.contactCooldown;
    setBattleButtons(false);
    if (restoredEnemy.id === "kyle-boss") {
      document.querySelector("#credits-message").textContent = restoredEnemyAreas.size === 2
        ? "I think you missed a spot!" : "Thank you for playing Split Path.";
      showScreen("credits"); return;
    }
    showScreen("upgrades"); updateUpgradeButtons();
    document.querySelector("#upgrade-message").textContent = restoredEnemy.regionBoss
      ? restoredEnemy.name + " is free. Its restored inhabitants now roam " + areas[restoredEnemy.regionBoss].name + "."
      : restoredEnemy.kind === "boss" ? "Kyle has been defeated. The Controlled Palace is free."
      : areaCleared
        ? regionalBossStates[currentAreaId]?.defeated
          ? area.name + " is cleared. Its restored inhabitants are free."
          : regionalBossDefinitions[currentAreaId]?.encounterArea
            ? area.name + ": all ordinary enemies are restored. Its guardian awaits on " + areas[regionalBossDefinitions[currentAreaId].encounterArea].name + "."
            : area.name + ": all ordinary enemies are restored. Its guardian has appeared."
        : area.name + ": " + remainingEnemies + " controlled creatures remain.";
  }, 900);
}

function checkFullRestorationSticker() {
  const restoredCount = Object.values(areas).flatMap(area => area.enemies).filter(enemy =>
    enemy.restored && !enemy.permanentResident
      && ['sylvan', 'azureApex', 'controlledPlains'].includes(enemy.originArea)
      && enemy.kind !== 'boss').length;
  if (restoredCount >= 106 && Object.values(regionalBossStates).every(boss => boss.defeated)) {
    awardSaveSticker('full-restoration');
  }
}

function buyUpgrade(type) {
  const upgrade = upgradeDefinitions[type]; if (!upgrade) return;
  if (playerState.upgrades[type]) { document.querySelector("#upgrade-message").textContent = "That path step is already chosen."; return; }
  if (upgrade.requires && !playerState.upgrades[upgrade.requires]) { document.querySelector("#upgrade-message").textContent = "Choose the earlier step on that path first."; return; }
  if (upgrade.requiresAll && !upgrade.requiresAll.every((id) => playerState.upgrades[id])) { document.querySelector("#upgrade-message").textContent = "Choose all required upgrades first."; return; }
  if (upgrade.requiresAny && !upgrade.requiresAny.some((id) => playerState.upgrades[id])) { document.querySelector("#upgrade-message").textContent = "Choose one of the connected earlier upgrades first."; return; }
  if (upgrade.requiresAnyGroups && !upgrade.requiresAnyGroups.some((group) => group.every((id) => playerState.upgrades[id]))) { document.querySelector("#upgrade-message").textContent = "Choose one of the connected earlier upgrade routes first."; return; }
  if (upgrade.conflictsWith && playerState.upgrades[upgrade.conflictsWith]) { document.querySelector("#upgrade-message").textContent = "That branch is locked because you chose the other path."; return; }
  const choicesUsed = upgrade.choiceGroup ? Object.keys(upgradeDefinitions).filter((id) => upgradeDefinitions[id].choiceGroup === upgrade.choiceGroup && playerState.upgrades[id]).length : 0;
  if (upgrade.choiceGroup && choicesUsed >= upgrade.choiceLimit) {
    document.querySelector("#upgrade-message").textContent = upgrade.choiceLimit === 1
      ? "You can choose only one upgrade from this branch." : `You can choose only ${upgrade.choiceLimit} upgrades from this branch.`;
    return;
  }
  if (playerState.divinePoints < upgrade.cost) { document.querySelector("#upgrade-message").textContent = `You need ${upgrade.cost} Divine Points.`; return; }
  playerState.divinePoints -= upgrade.cost; playerState.upgrades[type] = 1;
  if (upgrade.attackBonus) playerState.restorePower += upgrade.attackBonus;
  if (upgrade.healthBonus) {
    playerState.maxHealth += upgrade.healthBonus;
    playerState.health = Math.min(playerState.maxHealth, playerState.health + upgrade.healthBonus);
  }
  if (upgrade.defenseBonus) playerState.defense += upgrade.defenseBonus;
  if (type === "seasonedVeteran") {
    seasonedVeteranBattleBonus = 0;
    playerState.maxHealth += 20;
    playerState.health = Math.min(playerState.maxHealth, playerState.health + 20);
  }
  if (type === "globalDefense") playerState.defense += 10;
  if (["wither", "strengthen", "healOverTime"].includes(type)) {
    playerState.maxHealth += 3;
    playerState.health = Math.min(playerState.maxHealth, playerState.health + 3);
  }
  if (type === "damage") { playerState.restorePower += 5; document.querySelector("#upgrade-message").textContent = "Radiant Force I learned. Attack rises by 5."; }
  if (type === "defense") { playerState.defense += 5; document.querySelector("#upgrade-message").textContent = "Pristine Guard I learned. Defense rises by 5."; }
  if (type === "health") { playerState.maxHealth += 5; playerState.health = playerState.maxHealth; document.querySelector("#upgrade-message").textContent = "Soul Light I learned. Maximum health increased."; }
  if (type === "lifeSteal") { playerState.maxHealth += 3; playerState.health = Math.min(playerState.maxHealth, playerState.health + 3); playerState.lifeSteal = 1; document.querySelector("#upgrade-message").textContent = "Soul Siphon I learned. Health rises by 3 and attacks now restore health."; }
  if (type === "greaterHealth") { playerState.maxHealth += 13; playerState.health = playerState.maxHealth; playerState.healAmount += 5; document.querySelector("#upgrade-message").textContent = "Greater Soul Light learned."; }
  if (type === "greaterDamage") { playerState.restorePower += 5; document.querySelector("#upgrade-message").textContent = "Radiant Force II learned. Attack rises by 5."; }
  if (type === "magic") { playerState.restorePower += 4; playerState.magic = true; updateBattleActions(); document.querySelector("#upgrade-message").textContent = "Split Spellcraft learned. Attack rises by 4."; }
  if (type === "greaterDefense") { playerState.defense += 3; playerState.strongDefend = true; document.querySelector("#upgrade-message").textContent = "Pristine Guard II learned."; }
  if (type === "thorns") { playerState.defense += 3; playerState.thorns = true; document.querySelector("#upgrade-message").textContent = "Pristine Thorns learned."; }
  if (type === "critRate") { playerState.restorePower += 3; playerState.criticalChance = 0.30; document.querySelector("#upgrade-message").textContent = "Crit Rate learned: Attack rises by 3; 30% critical chance."; }
  if (type === "doubleAttack") { playerState.restorePower += 3; playerState.doubleAttack = true; document.querySelector("#upgrade-message").textContent = "Double Attack learned: Attack rises by 3; 15% chance to strike twice."; }
  if (type === "lightSpell2") { playerState.lightSpellBonus = 3; document.querySelector("#upgrade-message").textContent = "Light Spell 2 learned: +3 damage."; }
  if (type === "soulSpell2") { playerState.soulSpellBonus = 1; playerState.soulSpellStunBonus = 1; document.querySelector("#upgrade-message").textContent = "Soul Spell 2 learned."; }
  if (type === "wither") { playerState.wither = true; document.querySelector("#upgrade-message").textContent = "Wither learned: Health rises by 3; every 5 hits remove 15% maximum Control, or 5% against bosses."; }
  if (type === "higherHealth") { playerState.maxHealth += 10; playerState.health = playerState.maxHealth; document.querySelector("#upgrade-message").textContent = "Higher Health learned: +10 maximum health."; }
  if (type === "strengthen") { document.querySelector("#upgrade-message").textContent = "Strengthen learned. Health rises by 3; Heal now opens battle boosts."; }
  if (type === "healOverTime") { playerState.healOverTime = true; document.querySelector("#upgrade-message").textContent = "Heal Over Time learned. Health rises by 3."; }
  if (type === "dodge") { playerState.defense += 3; document.querySelector("#upgrade-message").textContent = "Dodge learned: Defense rises by 3; 7% chance to avoid attacks."; }
  if (upgrade.tier >= 4) document.querySelector("#upgrade-message").textContent = `${type.replace(/[A-Z]/g, letter => ` ${letter.toLowerCase()}`).replace(/^./, letter => letter.toUpperCase())} learned.`;
  updateUpgradeButtons();
  saveProgress();
}
function initializeDivineTree() {
  const tree = document.querySelector(".divine-tree");
  const buttons = new Map([...tree.querySelectorAll("[data-upgrade]")].map(button => [button.dataset.upgrade, button]));
  const baseNode = tree.querySelector(".node-base");
  for (const button of buttons.values()) {
    const name = button.querySelector("span")?.textContent.trim() || button.dataset.upgrade;
    button.setAttribute("aria-label", name);
    const positionTooltip = () => {
      const bounds = button.getBoundingClientRect();
      const left = clamp(bounds.left + bounds.width / 2 - 95, 12, innerWidth - 202);
      button.style.setProperty("--tooltip-x", `${left - bounds.left}px`);
    };
    button.addEventListener("pointerenter", positionTooltip);
    button.addEventListener("focus", positionTooltip);
  }
  const element = (className) => {
    const node = document.createElement("div");
    node.className = className;
    return node;
  };
  const paths = element("divine-paths");
  const tierOrder = {
    damage: {
      2: ["greaterDamage", "magic"],
      3: ["critRate", "doubleAttack", "lightSpell2", "soulSpell2"],
      4: ["flurry", "soulSpell3", "soulBomb"],
      5: ["areaAttack", "comboMomentum", "darkSpell", "multiSpell"]
    },
    health: {
      2: ["lifeSteal", "greaterHealth"],
      3: ["wither", "higherHealth", "strengthen", "healOverTime"],
      4: ["poison", "venom", "strengthen2", "healOverTime2"],
      5: ["divineOverflow", "seasonedVeteran"]
    },
    defense: {
      2: ["greaterDefense", "thorns"],
      3: ["dodge"],
      4: ["defendPlus", "reflect"],
      5: ["permaGuard", "globalDefense", "cottonArmor", "permaSpike", "thornsAround", "spikyInjection"]
    }
  };
  const groups = [];
  for (const path of ["damage", "health", "defense"]) {
    const group = element(`divine-path divine-path-${path}`);
    const connectors = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    connectors.classList.add("divine-connectors");
    connectors.setAttribute("aria-hidden", "true");
    group.append(connectors);
    for (const tier of [5, 4, 3, 2, 1]) {
      const row = element(`divine-tier divine-tier-${tier}`);
      const ids = tier === 1 ? [path] : tierOrder[path][tier];
      row.style.gridTemplateColumns = `repeat(${ids.length}, minmax(0, 1fr))`;
      ids.forEach(id => row.append(buttons.get(id)));
      group.append(row);
    }
    groups.push(group);
    paths.append(group);
  }
  const baseRow = element("divine-base-row");
  if (baseNode) baseRow.append(baseNode);
  paths.append(baseRow);
  const baseConnectors = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  baseConnectors.classList.add("divine-base-connectors");
  baseConnectors.setAttribute("aria-hidden", "true");
  paths.append(baseConnectors);
  tree.replaceChildren(paths);
  const drawConnectors = () => {
    for (const group of groups) {
      const svg = group.querySelector(".divine-connectors");
      const bounds = group.getBoundingClientRect();
      svg.replaceChildren();
      svg.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
      svg.setAttribute("width", bounds.width);
      svg.setAttribute("height", bounds.height);
      const nodes = new Map([...group.querySelectorAll("[data-upgrade]")].map(node => [node.dataset.upgrade, node]));
      for (const [id, child] of nodes) {
        const definition = upgradeDefinitions[id];
        const parents = [...new Set([...(definition.requiresAll || []), ...(definition.requiresAny || []), ...(definition.requiresAnyGroups || []).flat(), ...(definition.requires ? [definition.requires] : definition.tier === 2 ? [definition.path] : [])])];
        for (const parentId of parents) {
          const parent = nodes.get(parentId);
          if (!parent) continue;
          const childRect = child.getBoundingClientRect();
          const parentRect = parent.getBoundingClientRect();
          const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
          let x1 = childRect.left + childRect.width / 2;
          let y1 = childRect.bottom;
          let x2 = parentRect.left + parentRect.width / 2;
          let y2 = parentRect.top;
          if (childRect.top < parentRect.top && childRect.bottom > parentRect.top) {
            if (childRect.left < parentRect.left) { x1 = childRect.right; x2 = parentRect.left; }
            else { x1 = childRect.left; x2 = parentRect.right; }
            y1 = childRect.top + childRect.height / 2;
            y2 = parentRect.top + parentRect.height / 2;
          }
          line.setAttribute("x1", `${x1 - bounds.left}`);
          line.setAttribute("y1", `${y1 - bounds.top}`);
          line.setAttribute("x2", `${x2 - bounds.left}`);
          line.setAttribute("y2", `${y2 - bounds.top}`);
          line.classList.add("divine-connector-line");
          svg.append(line);
        }
      }
    }
    const bounds = paths.getBoundingClientRect();
    baseConnectors.replaceChildren();
    baseConnectors.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
    baseConnectors.setAttribute("width", bounds.width);
    baseConnectors.setAttribute("height", bounds.height);
    const baseRect = baseNode?.getBoundingClientRect();
    if (baseRect) {
      for (const path of ["damage", "health", "defense"]) {
        const core = buttons.get(path)?.getBoundingClientRect();
        if (!core) continue;
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", `${core.left + core.width / 2 - bounds.left}`);
        line.setAttribute("y1", `${core.bottom - bounds.top}`);
        line.setAttribute("x2", `${baseRect.left + baseRect.width / 2 - bounds.left}`);
        line.setAttribute("y2", `${baseRect.top - bounds.top}`);
        line.classList.add("divine-connector-line");
        baseConnectors.append(line);
      }
    }
  };
  requestAnimationFrame(drawConnectors);
  new ResizeObserver(drawConnectors).observe(tree);
  window.addEventListener("resize", drawConnectors);
}

function updateUpgradeButtons() {
  document.querySelectorAll("[data-upgrade]").forEach((button) => {
    const upgrade = upgradeDefinitions[button.dataset.upgrade];
    const purchased = playerState.upgrades[button.dataset.upgrade] > 0;
    const locked = upgrade?.requires && !playerState.upgrades[upgrade.requires];
    const requiresAnyLocked = upgrade?.requiresAny && !upgrade.requiresAny.some((id) => playerState.upgrades[id]);
    const requiresAllLocked = upgrade?.requiresAll && !upgrade.requiresAll.every((id) => playerState.upgrades[id]);
  const requiresAnyGroupsLocked = upgrade?.requiresAnyGroups && !upgrade.requiresAnyGroups.some((group) => group.every((id) => playerState.upgrades[id]));
    const branchLocked = upgrade?.conflictsWith && playerState.upgrades[upgrade.conflictsWith];
    const choicesUsed = upgrade?.choiceGroup ? Object.keys(upgradeDefinitions).filter((id) => upgradeDefinitions[id].choiceGroup === upgrade.choiceGroup && playerState.upgrades[id]).length : 0;
    const choiceLocked = upgrade?.choiceGroup && choicesUsed >= upgrade.choiceLimit && !purchased;
    button.classList.toggle("purchased", purchased);
    button.classList.toggle("locked", !!locked || !!requiresAnyLocked || !!requiresAllLocked || !!requiresAnyGroupsLocked || !!branchLocked || !!choiceLocked);
    button.disabled = purchased || locked || requiresAnyLocked || requiresAllLocked || requiresAnyGroupsLocked || branchLocked || choiceLocked;
  });
  updateHud();
}
function resetGame() {
  cleanupKyleRematch('reset');
  clearSkillChecks();
  daggerTestMode.inspections = 0;
  daggerTestMode.enabled = false;
  daggerTestMode.starfallUnlocked = false;
  daggerTestMode.cheatSequence = [];
  daggerTestMode.cheatActive = false;
  daggerTestMode.phantomReflexReady = false;
  daggerTestMode.previousStats = null;
  window.clearTimeout(restorationTimer);
  restorationTimer = null;
  clearAttackTiming();
  window.clearTimeout(battleTimer);
  soulSpellUsed = false;
  enemyStunTurns = 0;
  battleEnemies = []; pendingBattleAction = null; targetPickerOpen = false; enemyPhaseInProgress = false; autoSprint = false;
  battleBusy = false;
  Object.assign(playerState, {
    divinePoints: 0,
    health: 20,
    maxHealth: 20,
    restorePower: 5,
    defense: 3,
    healAmount: 5,
    lifeSteal: 0,
    thorns: false,
    strongDefend: false,
    magic: false,
    hasStaff: false,
    criticalChance: config.criticalChance, doubleAttack: false, wither: false, healOverTime: false,
    lightSpellBonus: 0, soulSpellBonus: 0, soulSpellStunBonus: 0
  });
  Object.assign(playerState.upgrades, {
    damage: 0,
    defense: 0,
    health: 0,
    lifeSteal: 0,
    greaterHealth: 0,
    greaterDamage: 0,
    magic: 0,
    greaterDefense: 0,
    thorns: 0,
    critRate: 0, doubleAttack: 0, lightSpell2: 0, soulSpell2: 0, wither: 0,
    higherHealth: 0, strengthen: 0, healOverTime: 0, dodge: 0,
    flurry: 0, soulSpell3: 0, soulBomb: 0, poison: 0, venom: 0,
    strengthen2: 0, healOverTime2: 0, defendPlus: 0, reflect: 0,
    areaAttack: 0, comboMomentum: 0, darkSpell: 0, multiSpell: 0, divineOverflow: 0,
    seasonedVeteran: 0, permaGuard: 0, globalDefense: 0, cottonArmor: 0,
    permaSpike: 0, thornsAround: 0, spikyInjection: 0
  });
  battlePermaGuardBonus = 0; battlePermaSpikeBonus = 0; cottonArmorHitsTaken = 0;
  battleTemporaryHealth = 0; comboMomentumBonus = 0; summonedStars = [];
  seasonedVeteranBattleBonus = 0; seasonedVeteranBattleCounted = false;
  resetMapState();
  document.querySelector("#attack-action").textContent = "Attack";
  updateBattleActions();
  magicMenuOpen = false;
  enterArea("pristineCastle");
  contactLockedUntil = 0;
  updateUpgradeButtons();
}

function gameLoop(time) {
  const delta = time - lastTime;
  lastTime = time;

  if (currentScreen === "game" && delta < 80 && !document.querySelector('#save-confirm').open) {
    movePlayer();
    moveEnemies();
    updateCamera();
    checkAreaEncounters();
    if (currentScreen !== "game") {
      animationFrameId = requestAnimationFrame(gameLoop);
      return;
    }
    updateAzureCliffVisitor();
    drawWorld();
    updateInteractionPrompt();
  }

  animationFrameId = requestAnimationFrame(gameLoop);
}

document.querySelector("#options-button").addEventListener("click", () => {
  showScreen("options");
  try { renderOptions(); } catch (error) { console.error("Could not render options", error); document.querySelector("#options-status").textContent = "Some options did not load."; }
});
document.querySelector("#options-back").addEventListener("click", () => { bindingCaptureAction = null; showScreen("title"); });
document.querySelector("#double-battles-option").addEventListener("change", event => { gameOptions.doubleBattles = event.target.checked; saveGameOptions(); });
document.querySelector("#audio-volume-option").addEventListener("input", event => {
  gameOptions.volume = Number(event.target.value) / 100;
  document.querySelector("#audio-volume-value").value = event.target.value + "%";
  saveGameOptions();
});
document.querySelector("#auto-run-option").addEventListener("change", event => {
  gameOptions.autoRun = event.target.checked; autoSprint = false; keys.clear(); saveGameOptions();
});
document.querySelector("#controls-reset").addEventListener("click", () => {
  bindingCaptureAction = null;
  gameOptions.controls = JSON.parse(JSON.stringify(optionDefaults.controls));
  saveGameOptions();
  renderOptions();
  document.querySelector("#options-status").textContent = "Controls reset to default.";
});
document.querySelector("#kyle-joke-button").addEventListener("click", () => {
  gameOptions.teaQueenCover = !gameOptions.teaQueenCover;
  saveGameOptions(); applyTitleCover(); renderOptions();
  document.querySelector("#options-status").textContent = gameOptions.teaQueenCover
    ? "Tea Queen cover art enabled!" : "Original cover art restored.";
});
document.querySelector("#battle-target-cancel").addEventListener("click", () => {
  pendingBattleAction = null; targetPickerOpen = false;
  document.querySelector("#battle-message").textContent = "Choose an action.";
  updateBattleActions(); updateBattleStats();
});

document.querySelector("#save-back").addEventListener("click", () => showScreen("title"));
document.querySelector("#play-button").addEventListener("click", () => {
  openSaveMenu();
});

document.querySelector("#story-prev").addEventListener("click", () => {
  storyIndex = Math.max(0, storyIndex - 1);
  renderStory();
});
document.querySelector("#story-next").addEventListener("click", nextStory);
document.querySelector("#story-skip").addEventListener("click", startGame);
document.querySelector("#upgrade-button").addEventListener("click", () => {
  updateUpgradeButtons();
  showScreen("upgrades");
});
document.querySelector("#close-upgrades").addEventListener("click", () => showScreen("game"));
document.querySelector("#equip-button").addEventListener("click", () => document.querySelector("#equip-preview-dialog").showModal());
document.querySelector("#equip-preview-close").addEventListener("click", () => document.querySelector("#equip-preview-dialog").close());
document.querySelector("#save-menu-button").addEventListener("click", openSaveMenu);
document.querySelector("#credits-return").addEventListener("click", () => {
  saveProgress(); activeSaveSlot = null; resetGame(); showScreen("title");
});
document.querySelector("#credits-continue").addEventListener("click", continuePostgame);
document.querySelector("#rematch-retreat").addEventListener("click", () => endKyleRematch('retreat'));
document.querySelector("#battle-run").addEventListener("click", runFromBattle);
document.querySelector("#attack-action").addEventListener("click", attackAction);
document.querySelector("#light-spell-action").addEventListener("click", lightSpellAction);
document.querySelector("#soul-spell-action").addEventListener("click", soulSpellAction);
document.querySelector("#starfall-action").addEventListener("click", starfallAction);
document.querySelector("#dark-spell-action").addEventListener("click", darkSpellAction);
document.querySelector("#multi-spell-action").addEventListener("click", multiSpellAction);
document.querySelector("#attack-boost").addEventListener("click", boostPlayerAttack);
document.querySelector('#skillcheck-hit').addEventListener('click', submitSkillCheck);
document.querySelector("#defend-action").addEventListener("click", defendAction);
document.querySelector("#heal-action").addEventListener("click", healAction);
document.querySelector("#heal-now-action").addEventListener("click", useHeal);
document.querySelector("#strengthen-attack-action").addEventListener("click", () => strengthenAction("attack"));
document.querySelector("#strengthen-defense-action").addEventListener("click", () => strengthenAction("defense"));
initializeDivineTree();
document.querySelectorAll("[data-upgrade]").forEach((button) => {
  button.addEventListener("click", () => buyUpgrade(button.dataset.upgrade));
});

window.addEventListener("keydown", (event) => {
  if (document.querySelector('#save-confirm').open || currentScreen === 'saves') return;
  const key = event.key.toLowerCase();
  if (bindingCaptureAction && currentScreen === "options") {
    event.preventDefault();
    if (key === "escape") { bindingCaptureAction = null; document.querySelector("#options-status").textContent = "Key change canceled."; }
    else {
      gameOptions.controls[bindingCaptureAction] = [key];
      document.querySelector("#options-status").textContent = controlLabels[bindingCaptureAction] + " is now " + displayKey(key) + ".";
      bindingCaptureAction = null; saveGameOptions();
    }
    renderOptions(); return;
  }
  if (event.target instanceof HTMLElement && event.target.closest("select, input, textarea")) return;
  const movementKeys = ["moveUp", "moveDown", "moveLeft", "moveRight"].flatMap(bindingKeys);
  if (movementKeys.includes(key) || key === " ") event.preventDefault();
  if (currentScreen === "game" && gameOptions.autoRun && keyMatches("sprint", key) && !event.repeat) {
    event.preventDefault(); autoSprint = !autoSprint; keys.delete(key);
    showTemporaryPrompt(autoSprint ? "Auto-run on." : "Auto-run off."); return;
  }
  if (key === "d" && !event.repeat && currentScreen === "game" && gameMode === "area"
    && currentAreaId === "pristineCastle" && daggerTestMode.inspections > 0 && nearbyCastleFeature() === "dagger") {
    event.preventDefault();
    keys.delete(key);
    const removedCheat = daggerTestMode.cheatActive;
    if (daggerTestMode.cheatActive && daggerTestMode.previousStats) {
      playerState.restorePower = Math.max(0, playerState.restorePower - 35);
      playerState.maxHealth = Math.max(1, playerState.maxHealth - 30);
      playerState.health = Math.min(playerState.health, playerState.maxHealth);
      playerState.defense = Math.max(0, playerState.defense - 35);
      playerState.magic = daggerTestMode.previousStats.magic;
      playerState.hasStaff = daggerTestMode.previousStats.hasStaff;
      playerState.lifeSteal = daggerTestMode.previousStats.lifeSteal;
      playerState.strongDefend = daggerTestMode.previousStats.strongDefend;
    }
    daggerTestMode.inspections = 0;
    daggerTestMode.enabled = false;
    daggerTestMode.starfallUnlocked = false;
    daggerTestMode.cheatSequence = [];
    daggerTestMode.cheatActive = false;
    daggerTestMode.phantomReflexReady = false;
    daggerTestMode.previousStats = null;
    magicMenuOpen = false;
    updateBattleActions();
    if (removedCheat) saveProgress();
    showTemporaryPrompt("The dagger's hidden power fades.");
    return;
  }
  keys.add(key);

  if (currentScreen === "battle" && keyMatches("battleTiming", key)) {
    event.preventDefault();
    if (!event.repeat) {
      if (activeSkillCheck) submitSkillCheck();
      else boostPlayerAttack();
    }
    return;
  }

  if (currentScreen === "lose" && (keyMatches("interact", key) || key === " ")) {
    revivePlayerAtAreaStart();
    return;
  }

  if (currentScreen === "game" && !event.repeat && (keyMatches("interact", key) || key === " ") && dismissDialogue()) {
    event.preventDefault();
    return;
  }
  if (currentScreen === "game" && !event.repeat && keyMatches("quickExit", key)) {
    quickExitInterior();
    return;
  }

  const daggerCodeReady = !event.repeat && currentScreen === "game" && gameMode === "area"
    && currentAreaId === "pristineCastle" && daggerTestMode.inspections >= 3;
  const daggerCheatReady = !event.repeat && currentScreen === "game" && gameMode === "area"
    && currentAreaId === "pristineCastle" && daggerTestMode.inspections >= 5 && nearbyCastleFeature() === "dagger";
  if (daggerCheatReady && /^[123]$/.test(key) && !daggerTestMode.cheatActive) {
    event.preventDefault();
    const expected = ["1", "2", "3"][daggerTestMode.cheatSequence.length];
    if (key === expected) daggerTestMode.cheatSequence.push(key);
    else daggerTestMode.cheatSequence = key === "1" ? ["1"] : [];
    if (daggerTestMode.cheatSequence.length === 3) activateDaggerCheat();
    return;
  }
  if (key === "h" && daggerCodeReady && !daggerTestMode.enabled) {
    daggerTestMode.enabled = true;
  }
  if (key === "=" && daggerCodeReady && !daggerTestMode.starfallUnlocked) {
    daggerTestMode.starfallUnlocked = true;
  }
  if (keyMatches("interact", key) && !event.repeat) usePrompt();
  if (keyMatches("divinePath", key) && currentScreen === "game") {
    updateUpgradeButtons();
    showScreen("upgrades");
  }
  if (key === "escape" && currentScreen === "game") {
    updateUpgradeButtons();
    showScreen("upgrades");
  }
  if (currentScreen === "story" && key === "arrowright") nextStory();
  if (currentScreen === "story" && key === "arrowleft") {
    storyIndex = Math.max(0, storyIndex - 1);
    renderStory();
  }
});

window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

initializeOverworld();
initializeAreaRockDecorations();
initializeAreaEnemies();
initializeBoss();
chooseSpecialVillageResident();
initializeSaveSystem();
applyTitleCover();
updateHud();
updateBattleActions();
renderStory();
drawWorld();
for (const visual of ["ground", "flying"]) {
  sylvanSprites[visual].addEventListener("load", () => {
    if (currentScreen === "battle") { updateBattleEnemyDisplay(); updateMultiBattleDisplay(); }
  });
}
