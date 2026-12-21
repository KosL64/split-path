# Regional Boss Progression

## Rules

- The palace ground floor has three regional guardians. Kyle is upstairs with
  1,500 health and a 1.2 multiplier on level-100 attack and defense. Use Z on either staircase to travel between floors.
- Palace guardians start battle on contact. Restoring all ordinary enemies
  moves the guardian from the palace to the region's encounter area. Azure's encounter
  is near the center of Azure Mountain; Sylvan and Plains use their own regions.
- Both locations share one defeat state. Winning at either location removes
  both and releases the region's restored inhabitants exactly once.
- Sylvan releases 3 cubes; Azure Apex releases 5 cubes and 1 soul;
  Controlled Plains releases 6 cubes. These residents wander their home region
  and remain there after travel. They do not occupy village homes or count as
  controlled enemies. New Game resets bosses and removes these extra residents.
- Cubes award 5 DP, ordinary controlled souls award 10 DP, and bosses retain
  the existing 5 DP reward. Released inhabitants do not award additional points.
- Wither triggers every five attack hits: 15% maximum Control against ordinary
  enemies and 5% against guardians and Kyle.

## Guardian Pursuit And Stats

Regional guardians roam in passable cardinal directions while idle, at 60% of
the King's walking speed. They choose a new direction when blocked or after a
short movement interval. Pursuit and retreat take priority over roaming. Kyle
retains his separate stationary encounter.

Guardians spot the King anywhere on an unobstructed row or column in their
area. Once pursuing, they track him in any direction while visible, moving 20%
faster than his sprint. Trees, including walk-through thicket trees, and other
solid terrain break sight; passable rocks do not. Guardians follow the last seen
position, then break pursuit and walk away after five seconds without sight.
Contact opens battle with `A guardian has appeared.` No interaction key is needed.
Leaving an area or reviving clears pursuit. Kyle retains his separate dialogue
and encounter upstairs.

Sylvan and Plains guardians select random reachable clearings with full-body
clearance and room in all four directions. Sylvan excludes the thicket and
village grounds. Azure uses the nearest clear spawn to the mountain center,
keeping the region's identity for palace synchronization, rewards and releases.
Leaving and returning does not recreate or reposition an existing guardian.

Enter or Space dismisses temporary exploration messages and NPC dialogue,
releasing paused residents and restoring the nearby interaction prompt. During
Kyle's scripted conversation these keys advance one line, preserving the battle
sequence. Z continues to work for interactions and scripted dialogue.

The Divine Path groups tier-three choices over their required tier-two node.
Dodge is shared above both defense branches. Existing costs, branch locks and
ability effects are retained. Narrow screens stack the three complete paths.
Azure Village's warning dialogue, completed in the classroom exercise, only
plays while the Azure guardian is undefeated. Victory on the mountain or in
the palace restores the normal cube/soul conversations. The five released
cubes and one soul still roam Azure Apex rather than the mountain.

Guardians have twice the ordinary attack, defense, and health for their level.

| Guardian | Displayed Level | Health | Attack | Defense |
| --- | --- | --- | --- | --- |
| Sylvan | 20 | 160 | 46 | 14 |
| Azure | 50 | 340 | 106 | 26 |
| Plains | 100 | 640 | 206 | 46 |

The stairs remain available without defeating all three guardians.

## Upgrade Balance Audit

The actual purchase flow increases player stats correctly. Buying Health,
Greater Health, Higher Health, Damage, Greater Damage, Defense, and Greater
Defense produces 48 maximum health, 15 attack, and 11 defense.

The Power Scaling 2 update also grants +3 maximum/current health with Wither,
Strengthen, or Heal Over Time; +3 attack with Crit Rate or Double Attack; and
+3 defense with Dodge. Greater Damage now grants +5 attack and Magic grants
+4 attack. Existing branch choices, costs and ability behavior are retained.

Ordinary level 50 enemies currently have 53 attack, so they deal 42 damage
against that defense, or 84 on a critical hit. Level 100 enemies and Kyle have
103 attack, dealing 92 damage before critical hits. Those enemies can kill a
player using that upgrade selection in one critical or ordinary hit respectively.

This confirms a late-game scaling gap, not a failure to apply purchased stats.
The requested soul rewards, Wither buff and Power Scaling 2 upgrade bonuses
are implemented. Ordinary stat formulas and Kyle's stats are unchanged;
player growth versus ordinary enemy scaling still needs a separate tuning decision.

## Temporary Dagger Test Mode

In Pristine Castle, stand over the dusty dagger and inspect it with three
separate Z presses, then press H while still in the castle. Activation is silent.
Holding Z does not count as multiple inspections, and H cannot enable
the shortcut outside the castle or before the third inspection.

While active, Defend instantly restores the current opponent without an enemy
counterattack. It works for cubes, souls, guardians and Kyle, using normal
victory rewards and boss progression. New Game clears the inspection count and
the mode. It is not saved between page reloads.

This shortcut is temporary. To remove it later, remove `daggerTestMode` from
`js/game-state.js`, its counting branch in `interactWithCastle`, the H-key
activation and reset entries in `js/game.js`, and its `defendAction` branch.
Keep the ordinary Defend validity guard and key-repeat suppression.

## Sprite Preparation

The built-in imagegen tool prepared transparent cutouts from Luciano's source
drawings. Original files are preserved. Outputs used by both canvas exploration
and HTML battles are:

- `img/assets/sylvan/boss-transparent.png`
- `img/assets/Azure Apex/boss-transparent.png`
- `img/assets/plains-boss-transparent.png`

Prompt specifications used for each source:

- Sylvan: background extraction; remove outside white background and caption;
  close crop with transparent padding; preserve rough drawing, dark plum fills,
  black outlines, white eyes and interior whites, left-facing pose, attached
  cubes, horns and proportions; no redesign, polish, detail or shadows.
- Azure: background extraction; remove outside white background and caption;
  close crop with transparent padding; preserve rough black outlines, plum
  fills, white eyes, cubes, toothed floating head and lower body, proportions
  and left-facing pose; no redesign, polish or shadows.
- Plains: background extraction; remove outside white background and caption;
  close crop with transparent padding; preserve rough black outlines, plum
  fills, white eyes, horns, large mouth, attached cubes and left-facing pose;
  no redesign, polish, shadow or proportion changes.

## Verification

### Postgame Kyle Rematch

The story Kyle encounter keeps its dialogue, rewards and credits; its current stats live in `kyleBossRules`.
Credits now offer Continue Exploring. Completed slots resume exploration rather
than repeatedly opening credits. Original victory unlocks a repeatable Kyle NPC
at tile (8,8) inside Pristine Castle. Talk to him to explicitly start the rematch.
Old completed saves gain this NPC on load. Winning grants the Rematch sticker
once, with no repeatable DP reward. The placeholder sticker uses the colored
border-circle system until Luciano provides artwork.

The rematch has 15,000 health, 1,250 attack and 60 defense. Phase two begins at
7,500 health and stays active through healing. These stats live in `kyleRematchRules`.

Defaults chosen for unspecified details live in `kyleRematchRules`:

- Kyle cycles Strike, Summon, then the build-specific move. Each turn can instead
  roll Stunning Strike (20%) or Area Attack (25%). While stunned, he has a 70%
  chance to break free; otherwise the stun skips his action. The status panel
  shows the next cycle move, before these random overrides.
- Phase one summons one level-100 cube or soul; phase two can summon two. At most
  two summons live at once, and new arrivals cannot attack on their arrival turn.
  Summons alternate cube/soul artwork, stay inside the battle and award no DP.
- Every fifth landed Kyle hit triggers 50 defense-ignoring Wither damage. In
  phase two it also seals 50 maximum health, with a minimum healing cap of one.
  Healing and Extra Life cannot restore sealed maximum health during the battle.
- Shields have 200 health, 2 defense and no attack. While a shield stands,
  each landed Kyle hit raises his defense by one. Destroying it resets defense
  to 50. Thorn walls retaliate for 5 damage per hit, against physical or magic.
- Toxic poison has a 50% application chance, three turns per stack, a maximum
  of three stacks, and deals 2% of pre-battle maximum health per stack per turn.
  Kyle's life steal heals half the damage he actually deals.
- Percentage special damage uses 2% of the current healing cap, rounded with a
  minimum of one. Draining Curse retaliation is 5 damage per hit; each cast
  reduces attack and defense by one, with a minimum stat of one.

| Tier-two choices: attack / health / defense | Special move |
| --- | --- |
| Magic / Life Steal / Greater Defense | Leech Shield; target and break it to remove growing defense |
| Greater Damage / Greater Health / Greater Defense | Foresight: up to two critical blocks and one stun evasion; charges refresh, not stack |
| Greater Damage / Life Steal / Greater Defense | Toxic Leech: 2% damage, poison chance and life steal |
| Greater Damage / Greater Health / Thorns | Toggle 15-damage physical retaliation, or 30 on critical hits, per hit |
| Magic / Greater Health / Greater Defense | Death's Wager: 5% instant defeat in phase one, 10% in phase two; Extra Life can save the player |
| Magic / Greater Health / Thorns | Full heal once per phase; healing cannot reset the phase or replenish its heal |
| Magic / Life Steal / Thorns | Light Spell normal attacks with life steal; Draining Curse adds all-hit retaliation and temporary stat loss |
| Greater Damage / Life Steal / Thorns | Targetable Thorn Wall with growing defense and retaliation |

Incomplete tier-two builds use normal Strike for the special slot. Physical
retaliation excludes Light Spell, Soul Spell, Starfall and Flurry's spell hits.
Summons and shields use the existing multi-target battle interface. Defeating
Kyle wins immediately even if summoned targets remain. Player death takes
precedence over a simultaneous retaliation victory.

The map NPC is cloned into battle. Temporary creatures, phase flags, poison,
shield defense and stat/max-health changes never enter a save snapshot. Rematch
autosaves are suppressed until cleanup. Leave Rematch restores pre-battle health
and stats; reload resumes the pre-encounter checkpoint. Victory/loss restore
permanent stats and the normal healing cap. Loss uses the ordinary revive screen.
Reset or switching slots also cleans up. The original Kyle's defeated state and
all other progression are preserved.

Run `node tests/map-regression.cjs --rematch-only` for desktop HTTP and mobile
direct-file checks covering all eight builds, original victory, old completed
saves, phases, summon caps, shields, Wither, critical/stun protection, retaliation,
healing, poison, cleanup, checkpoint reload and the persistent repeat-win sticker.

Run `node tests/map-regression.cjs`. It checks castle progression, existing
combat, exact boss release counts, rewards, Wither, shared defeat state, safe
spawns, resident movement and persistence, stairs, reset, sprite transparency,
and desktop/mobile local-file loading. Boss screenshots go to the OS temp
folder for visual inspection.
