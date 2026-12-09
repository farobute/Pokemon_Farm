import { BUILDINGS_REGISTRY } from '@/data/buildings';
import { ITEMS_REGISTRY } from '@/data/items';
import { RECIPES_REGISTRY } from '@/data/recipes';
import { SPECIES_REGISTRY } from '@/data/species';
import { GATHERING_TASKS_REGISTRY } from '@/data/tasks';
import { EXPLORATION_ZONES_REGISTRY } from '@/data/zones';
import type {
  ActivityLogEntry,
  DropTableEntry,
  GameSaveState,
  ItemStack,
  WildEncounterEntry,
} from '@/types';
import {
  getBuildingLevel,
  getGlobalBuildingSpeedBonusPct,
  getMaxFarmPlots,
  getMaxPartyCapacity,
  getMaxWarehouseCapacity,
} from './capacity';
import {
  calculatePassiveFarmPlotStats,
  normalizeFarmPlots,
} from './farming';
import {
  applyMasteryExpGain,
  calculateMasteryExpGain,
  getMasteryEntry,
} from './mastery';
import {
  calculateCatchProbability,
  calculateSquadCombatPower,
  canDefeatWildPokemon,
  createWildPokemonInstance,
  shouldAttemptAutoCatch,
  type CombatantSpec,
} from './combat';
import { deductSatietyWithAutoEat, tryAutoEat } from './satiety';
import {
  calculatePokemonWorkStats,
  calculateWorkshopStats,
  collectPokemonTraitModifiers,
} from './workEfficiency';
import {
  applyExpGain,
  MAX_PLAYER_SKILL_LEVEL,
  MAX_POKEMON_LEVEL,
} from './xp';

/** 默认在线帧步进间隔（毫秒） */
export const DEFAULT_TICK_INTERVAL_MS = 100;

/** 最大离线结算时长上限（24 小时） */
export const MAX_OFFLINE_DURATION_MS = 24 * 60 * 60 * 1000;

const MAX_ACTIVITY_LOGS = 30;

export function hasRequiredItems(
  inventory: Readonly<Record<string, number>>,
  costs: readonly ItemStack[],
): boolean {
  return costs.every((c) => (inventory[c.itemId] ?? 0) >= c.quantity);
}

function consumeItems(
  inventory: Record<string, number>,
  costs: readonly ItemStack[],
): void {
  for (const c of costs) {
    const next = (inventory[c.itemId] ?? 0) - c.quantity;
    if (next <= 0) {
      delete inventory[c.itemId];
    } else {
      inventory[c.itemId] = next;
    }
  }
}

function addItem(
  inventory: Record<string, number>,
  itemId: string,
  qty: number,
): void {
  if (qty <= 0) return;
  inventory[itemId] = (inventory[itemId] ?? 0) + qty;
}

function rollDropTable(
  drops: readonly DropTableEntry[],
  doubleDropChance: number,
  inventory: Record<string, number>,
  rng: () => number,
  yieldMultiplier = 1,
): void {
  for (const entry of drops) {
    if (rng() <= entry.chance) {
      const span = Math.max(0, entry.maxQty - entry.minQty);
      let qty = entry.minQty + (span > 0 ? Math.floor(rng() * (span + 1)) : 0);
      qty = Math.max(1, Math.round(qty * yieldMultiplier));
      if (doubleDropChance > 0 && rng() < doubleDropChance) {
        qty *= 2;
      }
      addItem(inventory, entry.itemId, qty);
    }
  }
}

function pickWeightedEncounter(
  encounters: readonly WildEncounterEntry[],
  rng: () => number,
): WildEncounterEntry | null {
  const totalWeight = encounters.reduce((sum, e) => sum + e.weight, 0);
  if (totalWeight <= 0) return encounters[0] ?? null;
  let roll = rng() * totalWeight;
  for (const e of encounters) {
    roll -= e.weight;
    if (roll <= 0) return e;
  }
  return encounters[encounters.length - 1] ?? null;
}

export interface TickOptions {
  rng?: () => number;
  emitLogs?: boolean;
}

/**
 * 纯函数核心游戏步进器。
 * 在线实时循环（100ms Tick）与离线补偿模拟共用此函数，确保行为与数值 100% 同源一致。
 */
export function advanceGameTick(
  state: GameSaveState,
  deltaMs: number,
  nowMs: number,
  options: TickOptions = {},
): GameSaveState {
  if (deltaMs <= 0) return state;

  const rng = options.rng ?? Math.random;
  const emitLogs = options.emitLogs ?? true;

  let pokemonById = { ...state.pokemonById };
  let inventory = { ...state.inventory };
  const playerSkills = { ...state.playerSkills };
  let masteryById = { ...state.masteryById };
  const buildings = { ...state.buildings };
  const activeWorkSlots = { ...state.activeWorkSlots };
  const activeExpeditions = { ...state.activeExpeditions };
  let activeWorkshop = state.activeWorkshop ? { ...state.activeWorkshop } : null;
  let farmPlots = normalizeFarmPlots(state.farmPlots, getMaxFarmPlots(buildings));
  let farmSupervisorUid =
    state.farmSupervisorUid &&
    state.partyUids.includes(state.farmSupervisorUid) &&
    pokemonById[state.farmSupervisorUid]
      ? state.farmSupervisorUid
      : null;
  const discoveredSet = new Set(state.discoveredSpeciesIds);
  let totalCapturedCount = state.totalCapturedCount;
  const newLogs: ActivityLogEntry[] = [];
  let logSeq = 0;

  const pushLog = (kind: ActivityLogEntry['kind'], message: string) => {
    if (!emitLogs) return;
    logSeq += 1;
    newLogs.push({
      id: `${nowMs}-${logSeq}-${Math.floor(rng() * 10000)}`,
      timestampMs: nowMs,
      kind,
      message,
    });
  };

  // ================= 1. 野外生产工作槽位推进 =================
  for (const slotId of Object.keys(activeWorkSlots)) {
    const slot = activeWorkSlots[slotId];
    if (!slot) continue;

    const task = GATHERING_TASKS_REGISTRY[slot.taskId];
    const worker = pokemonById[slot.assignedPokemonUid];

    if (!task || !worker || !state.partyUids.includes(worker.uid)) {
      delete activeWorkSlots[slotId];
      continue;
    }

    let currentWorker = worker;
    if (currentWorker.currentSatiety <= 0) {
      const eatRes = tryAutoEat(currentWorker, inventory, nowMs);
      currentWorker = eatRes.pokemon;
      inventory = eatRes.inventory;
      pokemonById[currentWorker.uid] = currentWorker;
    }

    if (currentWorker.currentSatiety <= 0) {
      activeWorkSlots[slotId] = {
        ...slot,
        progressMs: 0,
        pausedReason: 'starving',
      };
      continue;
    }

    let progressMs = slot.progressMs + deltaMs;
    let pausedReason: 'starving' | undefined = undefined;
    let safetySteps = 0;

    while (safetySteps < 50) {
      const skillState = playerSkills[slot.category];
      const masteryEntry = getMasteryEntry(masteryById, slot.taskId);
      const stats = calculatePokemonWorkStats(
        currentWorker,
        slot.category,
        task.baseDurationMs,
        task.satietyCostPerAction,
        nowMs,
        skillState.level,
        buildings,
        masteryEntry.level,
      );

      if (progressMs < stats.effectiveDurationMs) break;
      progressMs -= stats.effectiveDurationMs;
      safetySteps += 1;

      // 掉落产物
      rollDropTable(task.drops, stats.doubleDropChance, inventory, rng);

      // 单条目专精经验与升级
      const masteryGain = calculateMasteryExpGain(task.baseDurationMs);
      const masteryRes = applyMasteryExpGain(masteryById, slot.taskId, masteryGain);
      masteryById = masteryRes.masteryById;

      // 宝可梦经验与升级
      const pokeExpRes = applyExpGain(
        currentWorker.level,
        currentWorker.exp,
        task.pokemonExpReward * stats.expMultiplier,
        MAX_POKEMON_LEVEL,
      );
      if (pokeExpRes.levelsGained > 0) {
        const spName = SPECIES_REGISTRY[currentWorker.speciesId]?.name ?? currentWorker.speciesId;
        pushLog('levelup', `${spName} 在${task.name}中升到了 Lv.${pokeExpRes.level}！`);
      }
      currentWorker = {
        ...currentWorker,
        level: pokeExpRes.level,
        exp: pokeExpRes.exp,
      };

      // 玩家技能经验与升级
      const playerExpRes = applyExpGain(
        skillState.level,
        skillState.exp,
        task.playerExpReward,
        MAX_PLAYER_SKILL_LEVEL,
      );
      playerSkills[slot.category] = {
        ...skillState,
        level: playerExpRes.level,
        exp: playerExpRes.exp,
      };

      // 扣除饱食度并尝试自动进食
      const satRes = deductSatietyWithAutoEat(
        currentWorker,
        inventory,
        stats.effectiveSatietyCost,
        nowMs,
      );
      currentWorker = satRes.pokemon;
      inventory = satRes.inventory;

      if (satRes.isStarving) {
        pausedReason = 'starving';
        progressMs = 0;
        break;
      }
    }

    pokemonById[currentWorker.uid] = currentWorker;
    activeWorkSlots[slotId] = {
      ...slot,
      progressMs,
      pausedReason,
    };
  }

  // ================= 1.5 被动农田梯田推进（长周期高产 + 单园艺主管统管自动收获续种） =================
  if (farmSupervisorUid && pokemonById[farmSupervisorUid]?.currentSatiety === 0) {
    const eatRes = tryAutoEat(pokemonById[farmSupervisorUid]!, inventory, nowMs);
    pokemonById[farmSupervisorUid] = eatRes.pokemon;
    inventory = eatRes.inventory;
  }

  farmPlots = farmPlots.map((plot) => {
    if (!plot.cropTaskId) return plot;
    const cropTask = GATHERING_TASKS_REGISTRY[plot.cropTaskId];
    if (!cropTask || cropTask.category !== 'farming') {
      return { ...plot, cropTaskId: null, progressMs: 0, readyToHarvest: false };
    }

    let progressMs = plot.readyToHarvest ? plot.progressMs : plot.progressMs + deltaMs;
    let readyToHarvest = plot.readyToHarvest;
    let safetyHarvests = 0;

    while (safetyHarvests < 50) {
      const supervisor = farmSupervisorUid ? (pokemonById[farmSupervisorUid] ?? null) : null;
      const masteryEntry = getMasteryEntry(masteryById, cropTask.id);
      const stats = calculatePassiveFarmPlotStats(
        cropTask,
        supervisor,
        nowMs,
        playerSkills.farming.level,
        masteryEntry.level,
        buildings,
      );

      if (!readyToHarvest && progressMs < stats.effectiveDurationMs) break;

      if (stats.supervisorActive && supervisor) {
        if (readyToHarvest) {
          readyToHarvest = false;
          progressMs = Math.max(0, progressMs - stats.effectiveDurationMs);
        } else {
          progressMs -= stats.effectiveDurationMs;
        }
        safetyHarvests += 1;

        // 自动收获产物（含产量增幅与双倍概率）
        rollDropTable(
          cropTask.drops,
          stats.doubleDropChance,
          inventory,
          rng,
          stats.yieldMultiplier,
        );

        // 农场主种植技能经验与作物单条目专精经验
        const fSkill = playerSkills.farming;
        const pExp = applyExpGain(
          fSkill.level,
          fSkill.exp,
          cropTask.playerExpReward,
          MAX_PLAYER_SKILL_LEVEL,
        );
        playerSkills.farming = { ...fSkill, level: pExp.level, exp: pExp.exp };

        const mGain = calculateMasteryExpGain(cropTask.baseDurationMs);
        masteryById = applyMasteryExpGain(masteryById, cropTask.id, mGain).masteryById;

        // 园艺主管宝可梦经验与饱食度扣减
        const pokeExp = applyExpGain(
          supervisor.level,
          supervisor.exp,
          cropTask.pokemonExpReward * stats.expMultiplier,
          MAX_POKEMON_LEVEL,
        );
        if (pokeExp.levelsGained > 0) {
          const spName = SPECIES_REGISTRY[supervisor.speciesId]?.name ?? supervisor.speciesId;
          pushLog('levelup', `园艺主管 ${spName} 在照料梯田时升到了 Lv.${pokeExp.level}！`);
        }
        const satRes = deductSatietyWithAutoEat(
          { ...supervisor, level: pokeExp.level, exp: pokeExp.exp },
          inventory,
          stats.effectiveSatietyCost,
          nowMs,
        );
        pokemonById[supervisor.uid] = satRes.pokemon;
        inventory = satRes.inventory;

        if (satRes.isStarving) {
          // 饱食度耗尽，后续周期停留在待手动收获状态
          break;
        }
      } else {
        // 无园艺主管（或主管饥饿）：成熟后停留在待手动收获状态
        readyToHarvest = true;
        progressMs = stats.effectiveDurationMs;
        break;
      }
    }

    return {
      ...plot,
      progressMs,
      readyToHarvest,
    };
  });

  // ================= 2. 无人区探险小队推进 =================
  for (const expId of Object.keys(activeExpeditions)) {
    const expState = activeExpeditions[expId];
    if (!expState) continue;

    const zone = EXPLORATION_ZONES_REGISTRY[expState.zoneId];
    const validSquadUids = expState.squadPokemonUids.filter(
      (uid) => state.partyUids.includes(uid) && Boolean(pokemonById[uid]),
    );

    if (!zone || validSquadUids.length === 0) {
      delete activeExpeditions[expId];
      continue;
    }

    // 检查队员饥饿恢复
    let anyStarving = false;
    for (const uid of validSquadUids) {
      let member = pokemonById[uid];
      if (!member) continue;
      if (member.currentSatiety <= 0) {
        const eatRes = tryAutoEat(member, inventory, nowMs);
        member = eatRes.pokemon;
        inventory = eatRes.inventory;
        pokemonById[uid] = member;
      }
      if (member.currentSatiety <= 0) {
        anyStarving = true;
      }
    }

    if (anyStarving) {
      activeExpeditions[expId] = {
        ...expState,
        squadPokemonUids: validSquadUids,
        progressMs: 0,
        pausedReason: 'starving',
      };
      continue;
    }

    let progressMs = expState.progressMs + deltaMs;
    let pausedReason: 'starving' | undefined = undefined;
    let safetyCycles = 0;

    while (safetyCycles < 30) {
      const explorationSkill = playerSkills.exploration;
      // 小队平均速度加成
      let squadSpeedSum = 0;
      for (const uid of validSquadUids) {
        const m = pokemonById[uid];
        if (!m) continue;
        const mods = collectPokemonTraitModifiers(m, 'exploration', nowMs);
        squadSpeedSum += (m.level - 1) * 1.0 + mods.speedPct;
      }
      const avgMemberSpeed = squadSpeedSum / validSquadUids.length;
      const totalSpeedPct =
        avgMemberSpeed +
        (explorationSkill.level - 1) * 1.5 +
        getGlobalBuildingSpeedBonusPct(buildings);
      const effectiveCycleMs = Math.max(
        1000,
        Math.round(zone.cycleDurationMs / (1 + totalSpeedPct / 100)),
      );

      if (progressMs < effectiveCycleMs) break;
      progressMs -= effectiveCycleMs;
      safetyCycles += 1;

      // 抽取遭遇野生宝可梦
      const encounter = pickWeightedEncounter(zone.encounters, rng);
      const wildSpecies = encounter ? SPECIES_REGISTRY[encounter.speciesId] : undefined;

      if (encounter && wildSpecies) {
        const span = Math.max(0, encounter.maxLevel - encounter.minLevel);
        const wildLevel =
          encounter.minLevel + (span > 0 ? Math.floor(rng() * (span + 1)) : 0);

        const squadSpecs: CombatantSpec[] = [];
        for (const uid of validSquadUids) {
          const m = pokemonById[uid];
          const sp = m ? SPECIES_REGISTRY[m.speciesId] : undefined;
          if (m && sp) {
            squadSpecs.push({ level: m.level, types: sp.types });
          }
        }
        const wildSpec: CombatantSpec = { level: wildLevel, types: wildSpecies.types };
        const squadPower = calculateSquadCombatPower(squadSpecs, wildSpec);
        const defeated = canDefeatWildPokemon(squadSpecs, wildSpec);

        if (defeated) {
          // 击败奖励掉落
          rollDropTable(zone.bonusDrops, 0, inventory, rng);

          // 队员与玩家探险经验
          for (const uid of validSquadUids) {
            const m = pokemonById[uid];
            if (!m) continue;
            const mods = collectPokemonTraitModifiers(m, 'exploration', nowMs);
            const expRes = applyExpGain(
              m.level,
              m.exp,
              zone.pokemonExpReward * (1 + mods.expGainPct / 100),
              MAX_POKEMON_LEVEL,
            );
            if (expRes.levelsGained > 0) {
              const spName = SPECIES_REGISTRY[m.speciesId]?.name ?? m.speciesId;
              pushLog('levelup', `${spName} 在${zone.name}探险升到了 Lv.${expRes.level}！`);
            }
            pokemonById[uid] = { ...m, level: expRes.level, exp: expRes.exp };
          }

          const pExp = applyExpGain(
            explorationSkill.level,
            explorationSkill.exp,
            zone.playerExpReward,
            MAX_PLAYER_SKILL_LEVEL,
          );
          playerSkills.exploration = {
            ...explorationSkill,
            level: pExp.level,
            exp: pExp.exp,
          };

          // 生成野生个体并按自动投球策略尝试收服
          const newUid = `poke-${nowMs}-${totalCapturedCount + 1}-${Math.floor(rng() * 100000)}`;
          const candidate = createWildPokemonInstance(
            encounter.speciesId,
            wildLevel,
            newUid,
            rng,
          );

          if (candidate) {
            const primaryTier = candidate.innateTraits[0]?.tier ?? 'common';
            const maxTotalCap =
              getMaxPartyCapacity(buildings) +
              getMaxWarehouseCapacity(buildings, state.ecologyWarehouseExpansions);
            const currentCount = Object.keys(pokemonById).length;

            if (
              shouldAttemptAutoCatch({
                policy: state.autoCatchPolicy,
                wildSpeciesId: encounter.speciesId,
                wildPrimaryTraitTier: primaryTier,
                discoveredSpeciesIds: Array.from(discoveredSet),
                inventory,
                currentOwnedCount: currentCount,
                maxTotalCapacity: maxTotalCap,
              })
            ) {
              const ballId = state.autoCatchPolicy.pokeballItemId!;
              const ballDef = ITEMS_REGISTRY[ballId];
              consumeItems(inventory, [{ itemId: ballId, quantity: 1 }]);

              const catchProb = calculateCatchProbability(
                encounter.baseCatchRate,
                ballDef?.pokeball?.catchPowerMultiplier ?? 1,
                squadPower,
                wildLevel,
              );

              if (rng() <= catchProb) {
                pokemonById = { ...pokemonById, [candidate.uid]: candidate };
                discoveredSet.add(candidate.speciesId);
                totalCapturedCount += 1;
                pushLog(
                  'capture',
                  `成功收服 Lv.${wildLevel} ${wildSpecies.name}（先天特性品级：${primaryTier}）！`,
                );
              } else {
                pushLog(
                  'battle',
                  `击败了 Lv.${wildLevel} ${wildSpecies.name}，但它挣脱了${ballDef?.name ?? '精灵球'}。`,
                );
              }
            }
          }
        } else {
          // 战败不消耗精灵球，仅获得少量历练经验
          for (const uid of validSquadUids) {
            const m = pokemonById[uid];
            if (!m) continue;
            const expRes = applyExpGain(
              m.level,
              m.exp,
              Math.max(4, Math.floor(zone.pokemonExpReward * 0.25)),
              MAX_POKEMON_LEVEL,
            );
            pokemonById[uid] = { ...m, level: expRes.level, exp: expRes.exp };
          }
          pushLog(
            'battle',
            `在${zone.name}遭遇 Lv.${wildLevel} ${wildSpecies.name}（小队战力 ${squadPower} < ${wildLevel}），未能击败。`,
          );
        }
      }

      // 扣除所有队员饱食度
      let cycleStarved = false;
      for (const uid of validSquadUids) {
        const m = pokemonById[uid];
        if (!m) continue;
        const mods = collectPokemonTraitModifiers(m, 'exploration', nowMs);
        const cost = Math.max(
          1,
          Number((zone.satietyCostPerCycle * (1 - mods.satietyReducePct / 100)).toFixed(2)),
        );
        const satRes = deductSatietyWithAutoEat(m, inventory, cost, nowMs);
        pokemonById[uid] = satRes.pokemon;
        inventory = satRes.inventory;
        if (satRes.isStarving) {
          cycleStarved = true;
        }
      }

      if (cycleStarved) {
        pausedReason = 'starving';
        progressMs = 0;
        break;
      }
    }

    activeExpeditions[expId] = {
      ...expState,
      squadPokemonUids: validSquadUids,
      progressMs,
      pausedReason,
    };
  }

  // ================= 3. 玩家工坊与建造队列推进 =================
  if (activeWorkshop) {
    const wCat = activeWorkshop.category;

    // 若驻场助手饥饿但背包有食物，先尝试自动进食
    const assistUid = state.workshopAssistants[wCat];
    if (assistUid && pokemonById[assistUid] && pokemonById[assistUid].currentSatiety <= 0) {
      const eatRes = tryAutoEat(pokemonById[assistUid], inventory, nowMs);
      pokemonById[assistUid] = eatRes.pokemon;
      inventory = eatRes.inventory;
    }

    if (wCat === 'crafting' || wCat === 'cooking') {
      const recipe = RECIPES_REGISTRY[activeWorkshop.targetId];
      if (!recipe || !hasRequiredItems(inventory, recipe.inputs)) {
        activeWorkshop = null;
      } else {
        let progressMs = activeWorkshop.progressMs + deltaMs;
        let remaining = activeWorkshop.remainingCount;
        let safety = 0;

        while (safety < 50) {
          const recipeMastery = getMasteryEntry(masteryById, recipe.id);
          const wStats = calculateWorkshopStats(
            {
              playerSkills,
              buildings,
              workshopAssistants: state.workshopAssistants,
              pokemonById,
              partyUids: state.partyUids,
            },
            wCat,
            recipe.durationMs,
            nowMs,
            recipeMastery.level,
          );

          if (progressMs < wStats.effectiveDurationMs) break;
          if (!hasRequiredItems(inventory, recipe.inputs)) {
            activeWorkshop = null;
            break;
          }

          progressMs -= wStats.effectiveDurationMs;
          safety += 1;

          consumeItems(inventory, recipe.inputs);
          let outQty = recipe.output.quantity;
          if (wStats.doubleOutputChance > 0 && rng() < wStats.doubleOutputChance) {
            outQty *= 2;
          }
          addItem(inventory, recipe.output.itemId, outQty);

          // 配方单条目专精经验
          const mGain = calculateMasteryExpGain(recipe.durationMs);
          masteryById = applyMasteryExpGain(masteryById, recipe.id, mGain).masteryById;

          // 玩家技能经验
          const skillState = playerSkills[wCat];
          const pExp = applyExpGain(
            skillState.level,
            skillState.exp,
            recipe.playerExpReward,
            MAX_PLAYER_SKILL_LEVEL,
          );
          playerSkills[wCat] = { ...skillState, level: pExp.level, exp: pExp.exp };

          // 驻场协助宝可梦经验与轻微饱食消耗
          if (wStats.activeAssistant) {
            const assistant = pokemonById[wStats.activeAssistant.uid];
            if (assistant) {
              const mods = collectPokemonTraitModifiers(assistant, wCat, nowMs);
              const aExp = applyExpGain(
                assistant.level,
                assistant.exp,
                recipe.assistantPokemonExpReward * (1 + mods.expGainPct / 100),
                MAX_POKEMON_LEVEL,
              );
              const satRes = deductSatietyWithAutoEat(
                { ...assistant, level: aExp.level, exp: aExp.exp },
                inventory,
                Math.max(0.5, 2 * (1 - mods.satietyReducePct / 100)),
                nowMs,
              );
              pokemonById[assistant.uid] = satRes.pokemon;
              inventory = satRes.inventory;
            }
          }

          if (remaining !== null) {
            remaining -= 1;
            if (remaining <= 0) {
              pushLog('craft', `已完成队列制作：${recipe.name}`);
              activeWorkshop = null;
              break;
            }
          }

          if (!hasRequiredItems(inventory, recipe.inputs)) {
            pushLog('craft', `${recipe.name} 所需原材料耗尽，制作队列已结束。`);
            activeWorkshop = null;
            break;
          }
        }

        if (activeWorkshop) {
          activeWorkshop = {
            ...activeWorkshop,
            progressMs,
            remainingCount: remaining,
          };
        }
      }
    } else if (wCat === 'construction') {
      const bDef = BUILDINGS_REGISTRY[activeWorkshop.targetId];
      const curLv = bDef ? getBuildingLevel(buildings, bDef.id) : 0;
      const costs = bDef?.costsByLevel[curLv];

      if (!bDef || curLv >= bDef.maxLevel || !costs || !hasRequiredItems(inventory, costs)) {
        activeWorkshop = null;
      } else {
        const baseBuildMs = bDef.baseBuildDurationMs * (curLv + 1);
        const wStats = calculateWorkshopStats(
          {
            playerSkills,
            buildings,
            workshopAssistants: state.workshopAssistants,
            pokemonById,
            partyUids: state.partyUids,
          },
          'construction',
          baseBuildMs,
          nowMs,
        );

        const nextProgress = activeWorkshop.progressMs + deltaMs;
        if (nextProgress >= wStats.effectiveDurationMs) {
          consumeItems(inventory, costs);
          const nextLv = curLv + 1;
          buildings[bDef.id] = { buildingId: bDef.id, level: nextLv };
          if (bDef.id === 'terraced_fields') {
            farmPlots = normalizeFarmPlots(farmPlots, getMaxFarmPlots(buildings));
          }

          const cSkill = playerSkills.construction;
          const expGain = bDef.playerExpPerLevel * nextLv;
          const pExp = applyExpGain(
            cSkill.level,
            cSkill.exp,
            expGain,
            MAX_PLAYER_SKILL_LEVEL,
          );
          playerSkills.construction = { ...cSkill, level: pExp.level, exp: pExp.exp };

          if (wStats.activeAssistant) {
            const assistant = pokemonById[wStats.activeAssistant.uid];
            if (assistant) {
              const aExp = applyExpGain(
                assistant.level,
                assistant.exp,
                expGain,
                MAX_POKEMON_LEVEL,
              );
              const satRes = deductSatietyWithAutoEat(
                { ...assistant, level: aExp.level, exp: aExp.exp },
                inventory,
                3,
                nowMs,
              );
              pokemonById[assistant.uid] = satRes.pokemon;
              inventory = satRes.inventory;
            }
          }

          pushLog('craft', `农场建设完成：${bDef.name} 升至 Lv.${nextLv}！`);
          activeWorkshop = null;
        } else {
          activeWorkshop = {
            ...activeWorkshop,
            progressMs: nextProgress,
          };
        }
      }
    }
  }

  const mergedLogs =
    newLogs.length > 0
      ? [...newLogs.reverse(), ...state.activityLogs].slice(0, MAX_ACTIVITY_LOGS)
      : state.activityLogs;

  return {
    ...state,
    lastSavedAtMs: nowMs,
    pokemonById,
    discoveredSpeciesIds: Array.from(discoveredSet),
    totalCapturedCount,
    inventory,
    playerSkills,
    masteryById,
    farmPlots,
    farmSupervisorUid,
    buildings,
    activeWorkSlots,
    activeExpeditions,
    activeWorkshop,
    activityLogs: mergedLogs,
  };
}
