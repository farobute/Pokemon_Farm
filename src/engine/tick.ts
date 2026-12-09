import { SPECIAL_COLLECTIONS_REGISTRY } from '@/data/auras';
import { BUILDINGS_REGISTRY } from '@/data/buildings';
import { COMMISSIONS_REGISTRY } from '@/data/commissions';
import { ITEMS_REGISTRY } from '@/data/items';
import { PSYCHIC_SCHOOLS_REGISTRY } from '@/data/psychic';
import { RECIPES_REGISTRY } from '@/data/recipes';
import { SCAVENGING_SITES_REGISTRY } from '@/data/scavenging';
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
  calculateCommissionStats,
} from './commission';
import {
  calculatePassiveFarmPlotStats,
  normalizeFarmPlots,
} from './farming';
import { getGlobalBonusSummary } from './globalBonuses';
import {
  applyMasteryExpGain,
  calculateMasteryExpGain,
  getMasteryEntry,
} from './mastery';
import { calculateScavengingStats } from './scavenging';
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
  const nextActiveCommissions: typeof state.activeCommissions = [];
  let activeWorkshop = state.activeWorkshop ? { ...state.activeWorkshop } : null;
  let farmPlots = normalizeFarmPlots(state.farmPlots, getMaxFarmPlots(buildings));
  let farmSupervisorUid =
    state.farmSupervisorUid &&
    state.partyUids.includes(state.farmSupervisorUid) &&
    pokemonById[state.farmSupervisorUid]
      ? state.farmSupervisorUid
      : null;
  const discoveredSet = new Set(state.discoveredSpeciesIds);
  const collectedSpecialSet = new Set(state.collectedSpecialIds);
  let ecologyPoints = state.ecologyPoints;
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

  // ================= 1. 野外生产 / 超能力 / 拾荒工作槽位推进 =================
  for (const slotId of Object.keys(activeWorkSlots)) {
    const slot = activeWorkSlots[slotId];
    if (!slot) continue;

    const worker = pokemonById[slot.assignedPokemonUid];
    if (!worker || !state.partyUids.includes(worker.uid)) {
      delete activeWorkSlots[slotId];
      continue;
    }

    const gatherTask =
      slot.category !== 'psychic' && slot.category !== 'scavenging'
        ? GATHERING_TASKS_REGISTRY[slot.taskId]
        : undefined;
    const psychicSchool =
      slot.category === 'psychic' ? PSYCHIC_SCHOOLS_REGISTRY[slot.taskId] : undefined;
    const scavSite =
      slot.category === 'scavenging' ? SCAVENGING_SITES_REGISTRY[slot.taskId] : undefined;

    if (!gatherTask && !psychicSchool && !scavSite) {
      delete activeWorkSlots[slotId];
      continue;
    }

    const taskMeta = (gatherTask ?? psychicSchool ?? scavSite)!;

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
        stunRemainingMs: undefined,
        pausedReason: 'starving',
      };
      continue;
    }

    let stunRemainingMs = slot.stunRemainingMs ?? 0;
    let effectiveDelta = deltaMs;
    if (stunRemainingMs > 0) {
      if (effectiveDelta <= stunRemainingMs) {
        activeWorkSlots[slotId] = {
          ...slot,
          stunRemainingMs: stunRemainingMs - effectiveDelta,
          pausedReason: undefined,
        };
        continue;
      }
      effectiveDelta -= stunRemainingMs;
      stunRemainingMs = 0;
    }

    let progressMs = slot.progressMs + effectiveDelta;
    let pausedReason: 'starving' | undefined = undefined;
    let safetySteps = 0;

    while (safetySteps < 50) {
      const skillState = playerSkills[slot.category];
      const masteryEntry = getMasteryEntry(masteryById, slot.taskId);
      const gBonuses = getGlobalBonusSummary(
        {
          partyUids: state.partyUids,
          pokemonById,
          collectedSpecialIds: Array.from(collectedSpecialSet),
          psychicSchools: state.psychicSchools,
        },
        slot.category,
      );

      const stats = scavSite
        ? calculateScavengingStats(
            scavSite,
            currentWorker,
            nowMs,
            skillState.level,
            masteryEntry.level,
            buildings,
            gBonuses,
          )
        : calculatePokemonWorkStats(
            currentWorker,
            slot.category,
            taskMeta.baseDurationMs,
            taskMeta.satietyCostPerAction,
            nowMs,
            skillState.level,
            buildings,
            masteryEntry.level,
            gBonuses,
          );

      if (progressMs < stats.effectiveDurationMs) break;
      progressMs -= stats.effectiveDurationMs;
      safetySteps += 1;

      if (gatherTask) {
        // 常规采集/伐木/采矿/钓鱼掉落
        rollDropTable(gatherTask.drops, stats.doubleDropChance, inventory, rng);

        // 工作奇遇免球获宠判定
        if ('workEncounters' in stats) {
          for (const enc of stats.workEncounters) {
            if (rng() <= enc.chance && enc.speciesIds.length > 0) {
              const pickedIdx = Math.min(
                enc.speciesIds.length - 1,
                Math.floor(rng() * enc.speciesIds.length),
              );
              const spId = enc.speciesIds[pickedIdx]!;
              const spDef = SPECIES_REGISTRY[spId];
              const maxTotalCap =
                getMaxPartyCapacity(buildings) +
                getMaxWarehouseCapacity(buildings, state.ecologyWarehouseExpansions);

              if (Object.keys(pokemonById).length >= maxTotalCap) {
                ecologyPoints += 12;
                pushLog(
                  'capture',
                  `✨ 工作奇遇！${spDef?.name ?? spId} 前来亲近，因仓库已满转化为 +12 生态研究点数！`,
                );
              } else {
                const wildLv = 1 + Math.floor(rng() * 3);
                const uid = `enc-${nowMs}-${totalCapturedCount + 1}-${Math.floor(rng() * 100000)}`;
                const newPoke = createWildPokemonInstance(spId, wildLv, uid, rng);
                if (newPoke) {
                  pokemonById = { ...pokemonById, [newPoke.uid]: newPoke };
                  discoveredSet.add(spId);
                  totalCapturedCount += 1;
                  pushLog(
                    'capture',
                    `✨ 工作奇遇免球获宠！${spDef?.name ?? spId} (Lv.${wildLv}) 主动加入了你的农场！`,
                  );
                }
              }
            }
          }
        }
      } else if (psychicSchool) {
        // 超能力共鸣产出灵能碎片
        const [minS, maxS] = psychicSchool.shardQtyRange;
        const span = Math.max(0, maxS - minS);
        let qty = minS + (span > 0 ? Math.floor(rng() * (span + 1)) : 0);
        if (stats.doubleDropChance > 0 && rng() < stats.doubleDropChance) {
          qty *= 2;
        }
        addItem(inventory, psychicSchool.shardItemId, qty);
      } else if (scavSite && 'successRate' in stats) {
        // 拾荒成功率判定：成功得物资与极低概率独有神物；失败无伤但触发惊扰冷却
        if (rng() <= stats.successRate) {
          rollDropTable(scavSite.drops, stats.doubleDropChance, inventory, rng);
          for (const uEntry of scavSite.uniqueLoot) {
            if (rng() <= uEntry.chance) {
              addItem(inventory, uEntry.itemId, uEntry.minQty);
              const uItem = ITEMS_REGISTRY[uEntry.itemId];
              pushLog(
                'capture',
                `🗝️ 拾荒奇迹！在${scavSite.name}发掘到了独有神物【${uItem?.name ?? uEntry.itemId}】！`,
              );
            }
          }
        } else {
          stunRemainingMs = scavSite.stunDurationMs;
          // 失败仍扣减少量饱食度后进入短暂冷却
          const failSat = deductSatietyWithAutoEat(
            currentWorker,
            inventory,
            Math.max(0.5, Number((stats.effectiveSatietyCost * 0.5).toFixed(2))),
            nowMs,
          );
          currentWorker = failSat.pokemon;
          inventory = failSat.inventory;
          if (failSat.isStarving) {
            pausedReason = 'starving';
            progressMs = 0;
            stunRemainingMs = 0;
          }
          break;
        }
      }

      // 单条目专精经验与升级（随当前专精等级、高效精通特性与藏品/超能力全局加成提升）
      const masteryGain = calculateMasteryExpGain(
        taskMeta.baseDurationMs,
        stats.masteryExpBonusPct,
        masteryEntry.level,
      );
      const masteryRes = applyMasteryExpGain(masteryById, slot.taskId, masteryGain);
      masteryById = masteryRes.masteryById;

      // 宝可梦经验与升级
      const pokeExpRes = applyExpGain(
        currentWorker.level,
        currentWorker.exp,
        taskMeta.pokemonExpReward * stats.expMultiplier,
        MAX_POKEMON_LEVEL,
      );
      if (pokeExpRes.levelsGained > 0) {
        const spName = SPECIES_REGISTRY[currentWorker.speciesId]?.name ?? currentWorker.speciesId;
        pushLog('levelup', `${spName} 在${taskMeta.name}中升到了 Lv.${pokeExpRes.level}！`);
      }
      currentWorker = {
        ...currentWorker,
        level: pokeExpRes.level,
        exp: pokeExpRes.exp,
      };

      // 玩家技能经验与升级（受条目专精工作经验加成）
      const playerExpRes = applyExpGain(
        skillState.level,
        skillState.exp,
        taskMeta.playerExpReward * stats.playerExpMultiplier,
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
      stunRemainingMs: stunRemainingMs > 0 ? stunRemainingMs : undefined,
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
      const farmGlobal = getGlobalBonusSummary(
        {
          partyUids: state.partyUids,
          pokemonById,
          collectedSpecialIds: Array.from(collectedSpecialSet),
          psychicSchools: state.psychicSchools,
        },
        'farming',
      );
      const stats = calculatePassiveFarmPlotStats(
        cropTask,
        supervisor,
        nowMs,
        playerSkills.farming.level,
        masteryEntry.level,
        buildings,
        farmGlobal,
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
          cropTask.playerExpReward * stats.playerExpMultiplier,
          MAX_PLAYER_SKILL_LEVEL,
        );
        playerSkills.farming = { ...fSkill, level: pExp.level, exp: pExp.exp };

        const mGain = calculateMasteryExpGain(
          cropTask.baseDurationMs,
          stats.masteryExpBonusPct,
          masteryEntry.level,
        );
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
      const expGlobal = getGlobalBonusSummary(
        {
          partyUids: state.partyUids,
          pokemonById,
          collectedSpecialIds: Array.from(collectedSpecialSet),
          psychicSchools: state.psychicSchools,
        },
        'exploration',
      );
      const totalSpeedPct =
        avgMemberSpeed +
        (explorationSkill.level - 1) * 1.5 +
        getGlobalBuildingSpeedBonusPct(buildings) +
        expGlobal.speedBonusPct;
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
        const squadPower = calculateSquadCombatPower(
          squadSpecs,
          wildSpec,
          expGlobal.explorationPowerBonusPct,
        );
        const defeated = canDefeatWildPokemon(
          squadSpecs,
          wildSpec,
          expGlobal.explorationPowerBonusPct,
        );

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

          // 特殊藏品种：若已收录则不耗球，直接转化为生态点数与珍稀精华
          if (wildSpecies.isCollectionOnly && collectedSpecialSet.has(wildSpecies.id)) {
            const colDef = SPECIAL_COLLECTIONS_REGISTRY[wildSpecies.id];
            const bonusPts = colDef?.repeatEncounterEcologyPoints ?? 20;
            ecologyPoints += bonusPts;
            addItem(inventory, 'vital_essence', 1);
            pushLog(
              'battle',
              `再次击败已收录藏品 ${wildSpecies.name}，未消耗精灵球，获赠生态精华 ×1 与 +${bonusPts} 生态点数！`,
            );
          } else {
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
                  collectedSpecialIds: Array.from(collectedSpecialSet),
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
                  expGlobal.catchRateBonusPct,
                );

                if (rng() <= catchProb) {
                  if (wildSpecies.isCollectionOnly) {
                    collectedSpecialSet.add(wildSpecies.id);
                    discoveredSet.add(wildSpecies.id);
                    totalCapturedCount += 1;
                    pushLog(
                      'capture',
                      `🌟 奇迹收服特殊藏品【${wildSpecies.name}】！已录入图鉴特殊藏品馆（不占仓库），永久全局增益已激活！`,
                    );
                  } else {
                    pokemonById = { ...pokemonById, [candidate.uid]: candidate };
                    discoveredSet.add(candidate.speciesId);
                    totalCapturedCount += 1;
                    pushLog(
                      'capture',
                      `成功收服 Lv.${wildLevel} ${wildSpecies.name}（先天特性品级：${primaryTier}）！`,
                    );
                  }
                } else {
                  pushLog(
                    'battle',
                    `击败了 Lv.${wildLevel} ${wildSpecies.name}，但它挣脱了${ballDef?.name ?? '精灵球'}。`,
                  );
                }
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

  // ================= 2.5 野生宝可梦委托（约30分钟长途派遣） =================
  for (const comm of state.activeCommissions) {
    const tpl = COMMISSIONS_REGISTRY[comm.templateId];
    let courier = pokemonById[comm.assignedPokemonUid];

    if (!tpl || !courier || !state.partyUids.includes(courier.uid)) {
      continue;
    }

    if (courier.currentSatiety <= 0) {
      const eatRes = tryAutoEat(courier, inventory, nowMs);
      courier = eatRes.pokemon;
      inventory = eatRes.inventory;
      pokemonById[courier.uid] = courier;
    }

    if (courier.currentSatiety <= 0) {
      nextActiveCommissions.push({
        ...comm,
        pausedReason: 'starving',
      });
      continue;
    }

    const commSkill = playerSkills.commission;
    const masteryEntry = getMasteryEntry(masteryById, tpl.id);
    const commGlobal = getGlobalBonusSummary(
      {
        partyUids: state.partyUids,
        pokemonById,
        collectedSpecialIds: Array.from(collectedSpecialSet),
        psychicSchools: state.psychicSchools,
      },
      'commission',
    );
    const stats = calculateCommissionStats(
      tpl,
      courier,
      nowMs,
      commSkill.level,
      masteryEntry.level,
      buildings,
      commGlobal,
    );

    const nextProgress = comm.progressMs + deltaMs;
    if (nextProgress >= stats.effectiveDurationMs) {
      // 委托完成结算
      ecologyPoints += tpl.rewardEcologyPoints;
      rollDropTable(tpl.rewardItems, 0, inventory, rng);

      const pExp = applyExpGain(
        commSkill.level,
        commSkill.exp,
        tpl.rewardPlayerExp * stats.playerExpMultiplier,
        MAX_PLAYER_SKILL_LEVEL,
      );
      playerSkills.commission = { ...commSkill, level: pExp.level, exp: pExp.exp };

      const mGain = calculateMasteryExpGain(
        tpl.baseDurationMs,
        stats.masteryExpBonusPct,
        masteryEntry.level,
      );
      masteryById = applyMasteryExpGain(masteryById, tpl.id, mGain).masteryById;

      const pokeExp = applyExpGain(
        courier.level,
        courier.exp,
        tpl.rewardPokemonExp * stats.expMultiplier,
        MAX_POKEMON_LEVEL,
      );
      const satRes = deductSatietyWithAutoEat(
        {
          ...courier,
          level: pokeExp.level,
          exp: pokeExp.exp,
          assignedSlotId:
            courier.assignedSlotId === `commission:${comm.commissionId}`
              ? null
              : courier.assignedSlotId,
        },
        inventory,
        stats.effectiveSatietyCost,
        nowMs,
      );
      pokemonById[courier.uid] = satRes.pokemon;
      inventory = satRes.inventory;

      const spName = SPECIES_REGISTRY[courier.speciesId]?.name ?? courier.speciesId;
      pushLog(
        'craft',
        `🕊️ ${spName} 完成了委托【${tpl.title}】，带回 +${tpl.rewardEcologyPoints} 生态点数与丰厚报酬！`,
      );
    } else {
      nextActiveCommissions.push({
        ...comm,
        progressMs: nextProgress,
        pausedReason: undefined,
      });
    }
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
          const wGlobal = getGlobalBonusSummary(
            {
              partyUids: state.partyUids,
              pokemonById,
              collectedSpecialIds: Array.from(collectedSpecialSet),
              psychicSchools: state.psychicSchools,
            },
            wCat,
          );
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
            wGlobal,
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
          const mGain = calculateMasteryExpGain(
            recipe.durationMs,
            wStats.masteryExpBonusPct,
            recipeMastery.level,
          );
          masteryById = applyMasteryExpGain(masteryById, recipe.id, mGain).masteryById;

          // 玩家技能经验
          const skillState = playerSkills[wCat];
          const pExp = applyExpGain(
            skillState.level,
            skillState.exp,
            recipe.playerExpReward * wStats.workExpMultiplier,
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
                recipe.assistantPokemonExpReward *
                  (1 + mods.expGainPct / 100) *
                  wStats.workExpMultiplier,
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
    collectedSpecialIds: Array.from(collectedSpecialSet),
    totalCapturedCount,
    inventory,
    ecologyPoints,
    playerSkills,
    masteryById,
    farmPlots,
    farmSupervisorUid,
    buildings,
    activeWorkSlots,
    activeExpeditions,
    activeCommissions: nextActiveCommissions,
    activeWorkshop,
    activityLogs: mergedLogs,
  };
}
