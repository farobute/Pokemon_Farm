import { describe, expect, it } from 'vitest';
import {
  BUILDINGS_REGISTRY,
  EXPLORATION_ZONES_REGISTRY,
  GATHERING_TASKS_REGISTRY,
  INNATE_TRAITS_REGISTRY,
  ITEMS_REGISTRY,
  RECIPES_REGISTRY,
  SPECIES_REGISTRY,
} from '@/data';

describe('Static game data referential integrity & anti-deadlock guarantees', () => {
  it('contains 30~45 curated ecological Pokémon species with valid evolutions and trait pools', () => {
    const speciesList = Object.values(SPECIES_REGISTRY);
    expect(speciesList.length).toBeGreaterThanOrEqual(30);
    expect(speciesList.length).toBeLessThanOrEqual(45);

    for (const sp of speciesList) {
      expect(sp.innateTraitPool.length).toBeGreaterThanOrEqual(4);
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
