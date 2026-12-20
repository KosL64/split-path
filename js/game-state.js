// game-state: see CODE-OWNERSHIP.md for shared state and loading order.

const screens = {
  title: document.querySelector("#title-screen"),
  saves: document.querySelector("#save-screen"),
  story: document.querySelector("#story-screen"),
  game: document.querySelector("#game-screen"),
  battle: document.querySelector("#battle-screen"),
  lose: document.querySelector("#lose-screen"),
  credits: document.querySelector("#credits-screen"),
  upgrades: document.querySelector("#upgrade-screen"),
  options: document.querySelector("#options-screen")
};

const canvas = document.querySelector("#game-canvas");
const ctx = canvas.getContext("2d");

const config = {
  tileSize: 48,
  mapMoveSpeed: 3,
  areaMoveSpeed: 3.4,
  sprintMultiplier: 1.55,
  multiBattleRadiusTiles: 2,
  soulChaseMultiplier: 1.25,
  battleEnemySprites: true, // Set false to restore the original dark cube battle portraits.
  criticalChance: 0.25,
  restoreReward: 5,
  upgradeCost: 5,
  branchUpgradeCost: 10,
  enemyAttack: 4,
  healAmount: 5,
  contactCooldown: 900
};

const playerState = {
  divinePoints: 0,
  health: 20,
  maxHealth: 20,
  restorePower: 5,
  defense: 3,
  healAmount: 5,
  criticalChance: config.criticalChance,
  doubleAttack: false,
  wither: false,
  healOverTime: false,
  lightSpellBonus: 0,
  soulSpellBonus: 0,
  soulSpellStunBonus: 0,
  lifeSteal: 0,
  thorns: false,
  strongDefend: false,
  magic: false,
  hasStaff: false,
  upgrades: {
    damage: 0,
    defense: 0,
    health: 0,
    lifeSteal: 0,
    greaterHealth: 0,
    greaterDamage: 0,
    magic: 0,
    greaterDefense: 0,
    thorns: 0,
    critRate: 0,
    doubleAttack: 0,
    lightSpell2: 0,
    soulSpell2: 0,
    wither: 0,
    higherHealth: 0,
    strengthen: 0,
    healOverTime: 0,
    dodge: 0,
    flurry: 0,
    soulSpell3: 0,
    soulBomb: 0,
    poison: 0,
    venom: 0,
    strengthen2: 0,
    healOverTime2: 0,
    defendPlus: 0,
    reflect: 0,
    areaAttack: 0,
    comboMomentum: 0,
    darkSpell: 0,
    multiSpell: 0,
    divineOverflow: 0,
    seasonedVeteran: 0,
    permaGuard: 0,
    globalDefense: 0,
    cottonArmor: 0,
    permaSpike: 0,
    thornsAround: 0,
    spikyInjection: 0
  }
};

const player = {
  x: 140,
  y: 240,
  width: 44,
  height: 62,
  facing: 1,
  view: "front"
};

const keys = new Set();
let bindingCaptureAction = null;
let autoSprint = false;
let currentScreen = "title";
let storyIndex = 0;
let lastTime = 0;
let animationFrameId = null;
let battleDefending = false;
let battleBusy = false;
let battleTimer = null;
let attackTimingTimer = null;
let pendingAttack = null;
let battleEnemies = [];
let pendingBattleAction = null;
let targetPickerOpen = false;
let enemyPhaseInProgress = false;
// Temporary classroom test shortcut; remove with the dagger/H activation flow.
const daggerTestMode = { inspections: 0, enabled: false, starfallUnlocked: false,
  cheatSequence: [], cheatActive: false, phantomReflexReady: false, previousStats: null };
let restorationTimer = null;
const attackTimingDuration = 500;
let soulSpellUsed = false;
let soulSpellUsesThisBattle = 0;
let enemyStunTurns = 0;
let magicMenuOpen = false;
let witherAttackCount = 0;
let healOverTimeAttackCount = 0;
let healOverTimeBonus = 0;
let battleAttackBoost = 0;
let battleDefenseBoost = 0;
let lastPlayerAction = null;
let defendPlusTriggered = false;
let defendPlusBlockNext = false;
let battlePermaGuardBonus = 0;
let battlePermaSpikeBonus = 0;
let cottonArmorHitsTaken = 0;
let battleTemporaryHealth = 0;
let comboMomentumBonus = 0;
let summonedStars = [];
let seasonedVeteranBattleBonus = 0;
let seasonedVeteranBattleCounted = false;
let extraLifeActive = false;
function rectanglesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
