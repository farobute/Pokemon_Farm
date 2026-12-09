import { describe, expect, it } from 'vitest';
import {
  BUILDINGS_REGISTRY,
  COMMISSIONS_REGISTRY,
  EXPLORATION_ZONES_REGISTRY,
  GATHERING_TASKS_REGISTRY,
  INNATE_TRAITS_REGISTRY,
  ITEMS_REGISTRY,
  PSYCHIC_SCHOOLS_REGISTRY,
  RECIPES_REGISTRY,
  SCAVENGING_SITES_REGISTRY,
  SPECIAL_COLLECTIONS_REGISTRY,
  SPECIES_REGISTRY,
  TEAM_AURAS_REGISTRY,
} from '@/data';

describe('Static game data referential integrity & anti-deadlock guarantees', () => {
  it('contains curated regular working species and special collection species with valid evolutions, auras, and trait pools', () => {
    const speciesList = Object.values(SPECIES_REGISTRY);
    const regularSpecies = speciesList.filter((s) => !s.isCollectionOnly);
    const specialSpecies = speciesList.filter((s) => s.isCollectionOnly);

    expect(regularSpecies.length).toBeGreaterThanOrEqual(40);
    expect(specialSpecies.length).toBeGreaterThanOrEqual(8);

    for (const sp of speciesList) {
      if (!sp.isCollectionOnly) {
        expect(sp.innateTraitPool.length).toBeGreaterThanOrEqual(4);
      }
      if (sp.teamAuraId) {
        expect(TEAM_AURAS_REGISTRY[sp.teamAuraId]).toBeDefined();
      }
      if (sp.isCollectionOnly) {
        expect(SPECIAL_COLLECTIONS_REGISTRY[sp.id]).toBeDefined();
      }
      for (const traitId of sp.innateTraitPool) {
        expect(INNATE_TRAITS_REGISTRY[traitId]).toBeDefined();
      }
      for (const evo of sp.evolutions) {
        expect(SPECIES_REGISTRY[evo.targetSpeciesId]).toBeDefined();
        expect(evo.requiredLevel).toBeGreaterThan(1);
      }
    }
  });

  it('has valid item references across gathering tasks, recipes, zones, and buildings', () => {
    for (const task of Object.values(GATHERING_TASKS_REGISTRY)) {
      expect(task.drops.length).toBeGreaterThan(0);
      for (const drop of task.drops) {
        expect(ITEMS_REGISTRY[drop.itemId]).toBeDefined();
      }
    }

    for (const recipe of Object.values(RECIPES_REGISTRY)) {
      expect(ITEMS_REGISTRY[recipe.output.itemId]).toBeDefined();
      for (const input of recipe.inputs) {
        expect(ITEMS_REGISTRY[input.itemId]).toBeDefined();
      }
      if (recipe.requiredBuildingId) {
        expect(BUILDINGS_REGISTRY[recipe.requiredBuildingId]).toBeDefined();
      }
    }

    for (const zone of Object.values(EXPLORATION_ZONES_REGISTRY)) {
      expect(zone.encounters.length).toBeGreaterThan(0);
      for (const enc of zone.encounters) {
        expect(SPECIES_REGISTRY[enc.speciesId]).toBeDefined();
      }
      for (const drop of zone.bonusDrops) {
        expect(ITEMS_REGISTRY[drop.itemId]).toBeDefined();
      }
    }

    for (const bld of Object.values(BUILDINGS_REGISTRY)) {
      expect(bld.costsByLevel.length).toBe(bld.maxLevel);
      for (const levelCosts of bld.costsByLevel) {
        for (const stack of levelCosts) {
          expect(ITEMS_REGISTRY[stack.itemId]).toBeDefined();
        }
      }
    }

    for (const school of Object.values(PSYCHIC_SCHOOLS_REGISTRY)) {
      expect(ITEMS_REGISTRY[school.shardItemId]).toBeDefined();
      expect(school.modifierSlots.length).toBe(3);
    }

    for (const site of Object.values(SCAVENGING_SITES_REGISTRY)) {
      for (const drop of [...site.drops, ...site.uniqueLoot]) {
        expect(ITEMS_REGISTRY[drop.itemId]).toBeDefined();
      }
    }

    for (const comm of Object.values(COMMISSIONS_REGISTRY)) {
      for (const req of comm.requiredItems) {
        expect(ITEMS_REGISTRY[req.itemId]).toBeDefined();
      }
      for (const rew of comm.rewardItems) {
        expect(ITEMS_REGISTRY[rew.itemId]).toBeDefined();
      }
    }
  });

  it('guarantees a deadlock-free starter progression loop with only Lv.1 Bulbasaur', () => {
    const bulbasaur = SPECIES_REGISTRY['bulbasaur']!;
    expect(bulbasaur.workCapabilities).toContain('foraging');
    expect(bulbasaur.workCapabilities).toContain('exploration');

    const starterForage = GATHERING_TASKS_REGISTRY['forage_edge_grove']!;
    expect(starterForage.requiredPlayerLevel).toBe(1);
    const dropIds = starterForage.drops.map((d) => d.itemId);
    expect(dropIds).toContain('red_apricorn');
    expect(dropIds).toContain('oran_berry');

    const pokeballRecipe = RECIPES_REGISTRY['craft_poke_ball']!;
    expect(pokeballRecipe.requiredPlayerLevel).toBe(1);
    expect(pokeballRecipe.requiredBuildingId).toBeUndefined();
    expect(pokeballRecipe.inputs.every((i) => dropIds.includes(i.itemId))).toBe(true);
  });
});
