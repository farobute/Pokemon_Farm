import {
  BASE_FARM_PLOTS,
  BASE_PARTY_CAPACITY,
  BASE_WAREHOUSE_CAPACITY,
  BUILDINGS_REGISTRY,
} from '@/data/buildings';
import type { BuildingState } from '@/types';

export function getBuildingLevel(
  buildings: Readonly<Record<string, BuildingState>>,
  buildingId: string,
): number {
  return buildings[buildingId]?.level ?? 0;
}

export function getMaxPartyCapacity(
  buildings: Readonly<Record<string, BuildingState>>,
): number {
  const def = BUILDINGS_REGISTRY['camp_tents'];
  const lv = getBuildingLevel(buildings, 'camp_tents');
  return Math.min(6, BASE_PARTY_CAPACITY + lv * (def?.effectValuePerLevel ?? 1));
}

export function getMaxFarmPlots(
  buildings: Readonly<Record<string, BuildingState>>,
): number {
  const def = BUILDINGS_REGISTRY['terraced_fields'];
  const lv = getBuildingLevel(buildings, 'terraced_fields');
  return BASE_FARM_PLOTS + lv * (def?.effectValuePerLevel ?? 1);
}

export function getMaxWarehouseCapacity(
  buildings: Readonly<Record<string, BuildingState>>,
): number {
  const def = BUILDINGS_REGISTRY['ecological_pasture'];
  const lv = getBuildingLevel(buildings, 'ecological_pasture');
  return BASE_WAREHOUSE_CAPACITY + lv * (def?.effectValuePerLevel ?? 25);
}

export function getGlobalBuildingSpeedBonusPct(
  buildings: Readonly<Record<string, BuildingState>>,
): number {
  const def = BUILDINGS_REGISTRY['harmony_windmill'];
  const lv = getBuildingLevel(buildings, 'harmony_windmill');
  return lv * (def?.effectValuePerLevel ?? 8);
}
