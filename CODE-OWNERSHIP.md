# Code Ownership

Map work and combat work use separate files to reduce merge conflicts. The split
preserves the existing plain JavaScript setup: `index.html` still works when
opened directly, with no build step or module server.

| File | Work here for |
| --- | --- |
| `js/map-data.js` | Region directory, area layouts, tile placement, home slots, enemy counts and level ranges |
| `js/map-assets.js` | Map textures, rock and character sprite loading |
| `js/map-mechanics.js` | Movement, collision, spawning, NPC behavior, pathfinding, camera, interactions, restoration progression, world reset |
| `js/map-rendering.js` | World, castle, village, terrain, player and NPC canvas rendering |
| `js/map-overworld.js` | Connected exterior placement, bridge, building portals, house interiors and shared exterior camera |
| `js/map-landmarks.js` | Terrain expansion, forest, cliff gates, stairs, paths, spring healing and mountain clouds |
| `js/game.js` | Combat, spells, timing bonuses, upgrades, story, UI bindings and game loop |
| `js/battle-skillchecks.js` | Circular healing and Life Steal checks, timing and sequence cleanup |
| `js/save-system.js` | Four save slots, validation, browser storage, checkpoints, stickers and save UI |
| `js/kyle-rematch.js` | Postgame Kyle, phase/move rules, eight variants, temporary effects and cleanup |
| `js/battle-presentation.js` | Shared battle King portrait, phase presentation, encounter label and ordinary escape |
| `js/game-state.js` | Shared player state, configuration, combat state and geometry/canvas helpers |
| `css/styles.css` | HTML UI styling, including battle and upgrade screens |
| `css/battle.css` | Reference battle layout, stable combatant sizes, yellow/magenta meters, action states and phase particles |

## Loading And Shared State

`index.html` loads `game-state`, `map-data`, `map-assets`, `map-mechanics`,
`map-rendering`, `map-landmarks`, `map-overworld`, `battle-skillchecks`, `save-system`, `kyle-rematch`, `battle-presentation`, then `game`. Keep that order. Only `game.js` starts world
initialization after all scripts have loaded. The map files define data, load
images, and declare functions; they do not start the game loop or bind keys.

These are classic scripts sharing the existing global lexical scope, not isolated
ES modules. This minimizes behavior changes and preserves local-file play. Keep
top-level names unique. New map-specific settings belong in a map file rather
than expanding shared state unnecessarily.

## Map And Combat Boundary

- `game.js` calls `restoreMapEnemy(enemy, areaId)` after a battle. Map code owns
  resident assignment, area healing, village locks and area renaming. The returned
  `area`, `remainingEnemies` and `areaCleared` drive the existing battle UI.
- `game.js` calls `resetMapState()` on a new game, then `enterArea()` to position
  the player. Combat owns player stats, upgrades, spell use and battle timers.
- Map encounters call `startBattle(enemy)`. Enemies retain their existing fields;
  `statsForLevel()` in `game.js` supplies combat stats during map initialization.
- The game loop calls movement, encounters and drawing functions from the map
  files. Keep these entry points stable when changing map internals.
- Map rendering reads shared player/enemy state. It does not calculate battle
  damage or change spell use.
- `initializeOverworld()` runs before enemy spawning, so village and building
  footprints are excluded from enemy spawn choices. See `OVERWORLD.md` for
  coordinates, region crossing and interior return rules.

## Branch Workflow

Land this file split on `omega` first, then merge that commit into the map branch
before further map edits. Do not separately recreate the split on both branches.
If the map branch already changed the old `game.js`, move those edits into their
new owning files while resolving that first merge.

After both branches share the split, normal map work should stay in `map-*.js`;
combat work should stay in `game.js`. Shared state and `index.html` still require
coordination. Separate files reduce conflicts but do not eliminate behavioral
dependencies, so check castle interactions, movement, encounters, restoration,
reset, spells and timing bonuses when merging.

## Verification

### Battle Reference Layout

`img/assets/New battle UI.png` is a design reference; the interface stays live
HTML/CSS with native accessible meters and real action/target buttons. World and
battle King portraits share `drawKingArtwork` in `map-rendering.js`; the battle
canvas caches its fixed front-facing artwork. No new image asset is needed.

The charcoal arena uses the current King and enemy art, pale-yellow player
health, magenta Control, bottom actions, and matching mouse/keyboard highlight
states. Single and multi battles share one player meter and selected-enemy HUD.
Group portraits keep the same sizes as single portraits and overlap slightly in
a staggered formation. Living targets can be selected through their portraits;
the separate target picker only opens when an action needs multiple-target
selection. Portraits re-enable after enemy turns and retain focus when rebuilt.

Multi encounters keep the existing two-tile, center-to-center joining rule and
the saved Multi Battles option. The encounter label explicitly reports when
the option is off. Real proximity encounters are covered by the UI regression.

Run Away is available only between turns in ordinary encounters. It clears
pending combat state, retains current player health and already-earned rewards,
grants no escape reward, resets surviving enemies' Control and returns the King
to the area's start with 2.5 seconds of contact grace. Ordinary boss encounters
cannot use it. Rematch Kyle retains Leave Rematch and its checkpoint rules.

Rematch Kyle displays level 1000 on the map and in battle, including older saves.
His fixed 15,000 health, 1,250 attack and 60 defense are not recalculated from that
level. Phase two adds a dark-purple arena and twelve rising magenta particles.
Particle positions do not consume combat randomness. Reduced-motion users see
no particle animation; leaving battle clears the phase styling and hides them.

Run `node tests/map-regression.cjs --battle-ui-only` for desktop HTTP and mobile
direct-file checks of King artwork, meter layout, real multi encounters, constant
portrait sizes, targeting/timing, escape guards, original bosses, rematch level
migration, particles and cleanup. Reference screenshots go to the OS temp folder.

## Tier 5 Combat And Save Compatibility

`effectiveBattleDefense()` and `applyCottonArmor()` in `game.js` are shared by
ordinary and rematch attacks. The HUD uses that same defense calculation.
Rematch strikes can target living summoned stars (45% chance); the King's guard,
armor, critical protection and stun effects apply only when he is the target.
Perma Spike, Thorns Around and Spiky Injection also apply in the rematch.

`finishBattleProgress(outcome)` always clears temporary health, stars and combat
bonuses. Only a surviving `win` grants Seasoned Veteran's +1 maximum health,
once per battle and at most five times per save. Escapes, retreats and losses
do not grant growth. Perma Guard adds +2 Defense per Defend, capped at +15 for
that battle. Loading any save slot preserves Kyle victories and stickers;
legacy reset revision fields remain readable but no longer trigger a reset.

Run `node tests/map-regression.cjs --tier-five-only` to check all twelve purchase
routes, prerequisites, choice limits, save/load, new spell actions, rematch
defenses and star targeting, battle outcomes, growth limits and legacy victories
on desktop HTTP and mobile direct-file play.

Multi-battle joining uses a two-tile radius around the encountered enemy's
center (`config.multiBattleRadiusTiles`). Controlled souls move 25% faster only
inside `chaseTarget` (`config.soulChaseMultiplier`), for player or cube pursuit.
Roaming, restored residents, guardians and boss encounter rules are unchanged.

Run `node tests/map-regression.cjs --flurry-only` for real Flurry purchases
through Crit Rate, Double Attack or Light Spell 2, exact damage/hit counts,
critical and double attacks, spell exclusions and desktop/mobile portraits.
Flurry requires any one of these connected upgrades; earlier branch choices
remain exclusive. Perfect Attack/Light Spell timing replaces that action with
four Light Spell hits (six on a Double Attack proc at 7.5%), each dealing normal
Light Spell damage minus three, with a minimum of one. Soul Spell and Starfall
keep their own effects. Ordinary non-perfect Double Attacks retain both hits.
Both ordinary enemy portraits have a solid lighter backdrop; only flying
portraits are enlarged. Classic fallback and boss artwork remain separate.

The December movement/combat corrections can be checked with
`node tests/map-regression.cjs --current-fixes-only`. This exercises fresh-game
keyboard input, held and toggled sprint, remapping, both +10 defense purchases,
one-time legacy save corrections, ground-cube roaming, flying-enemy pursuit, opaque layered tooltips, target portraits and
missing-image fallback on desktop and mobile local-file play.

`config.battleEnemySprites` in `js/game-state.js` enables the ordinary enemy
battle portraits. Set it to `false` to restore the original dark cubes, red eyes
and red glow. Their CSS remains intact and is also the missing-image fallback;
boss artwork uses its existing separate path. Both Defend+ and Reflect grant
10 defense. Saves written before this change receive the missing +3/+2 once,
tracked by `defenseBonusRevision` in subsequent snapshots.
The attack-bonus correction uses its own `tier4AttackBonusesUpdated` flag, so
saves from either side of the merge receive only their missing adjustments.
Single-target and multi-enemy portraits share `applyBattleEnemyPortrait` to
retain artwork and fallback behavior in both layouts.

### Browser Saves

Play opens four independent save slots. Empty slots show the introduction;
existing slots resume exploration or their completed ending. Each slot is stored
under `split-path.save.v1.1` through `split-path.save.v1.4` in localStorage.
Saves belong to this browser/profile and game location; they do not sync between
computers. Moving a local-file copy or switching to a hosted URL can use a
different storage area. No server or build step is required.

Save after purchases, castle/NPC messages, safe screen transitions, victories,
every five seconds during exploration, and when the page is hidden or closed.
A battle keeps its pre-encounter checkpoint until victory or revival. Reloading
mid-battle resumes exploration from that checkpoint, with a short contact grace
period. Victory rewards and completed endings are stored before their animation
finishes. Enemy turn timers, circular checks, pursuit, held keys and the temporary
dagger cheat are not restored.

The save includes player stats/upgrades, location, castle exit, all creature and
resident identities/positions, guardian states and dialogue milestones. Object
references and Sets are reconstructed after loading. Patience awards a small
colored border sticker in that slot. Restart Save confirms before resetting only
the active slot, including its stickers; deletion confirms on the selection
screen. Save & Quit returns to selection. Credits retain the completed save.

Save data is versioned and validated per slot. An unreadable or incompatible
slot can be explicitly deleted without affecting the other three. Storage
failures show an in-game message and retain the current session in memory;
that fallback cannot survive closing the page.

Run `node tests/map-regression.cjs --saves-only` for desktop HTTP and mobile
direct-file tests of slot isolation, refresh, dialogue/boss/resident persistence,
stickers, battle checkpoints, victory rewards, completed endings, deletion,
restart, damaged records and unavailable storage. Save-screen screenshots go to
the OS temporary folder.

Run `node tests/map-regression.cjs` for browser checks of the map/combat boundary
and direct local-file startup. The test uses an installed `playwright` package,
or the Codex desktop bundled runtime, and launches installed Edge by default.
Set `PLAYWRIGHT_CHANNEL` when using another installed Playwright browser channel.
The temporary HTTP test server and browser are closed when the test finishes.

The suite also verifies full-hitbox routes to every exterior entrance, safe
interior arrivals and returns, river collision, cross-region walking, restoration
persistence, and desktop/mobile screenshots. The optional `--baseline` mode
requires a compatible game/UI and should not be used to compare the connected
overworld with the intentionally different old Kingdom Map selector.
