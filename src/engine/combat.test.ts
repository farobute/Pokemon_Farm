import { describe, expect, it } from 'vitest';
import { calculateSquadCombatPower, canDefeatWildPokemon } from './combat';

describe('Exploration deterministic combat (Level x Type Effectiveness)', () => {
  it('allows a lower-level Grass starter to defeat a higher-level Water wild Pokémon via type advantage', () => {
    const bulbasaur = { level: 8, types: ['grass', 'poison'] as const };
    const wildPoliwag = { level: 11, types: ['water'] as const };

    // 8 * 1.5 = 12 >= 11
    expect(calculateSquadCombatPower([bulbasaur], wildPoliwag)).toBe(12);
    expect(canDefeatWildPokemon([bulbasaur], wildPoliwag)).toBe(true);
  });

  it('fails against a higher-level Fire wild Pokémon when disadvantaged alone, but succeeds with a Water teammate', () => {
    const bulbasaur = { level: 10, types: ['grass', 'poison'] as const };
    const wildGrowlithe = { level: 15, types: ['fire'] as const };

    // Poison hits Fire neutrally (1.0), so best advantage is 1.0 -> power 10 < 15
    expect(canDefeatWildPokemon([bulbasaur], wildGrowlithe)).toBe(false);

    // Add Lv.6 Water teammate (6 * 1.5 = 9) -> total 10 + 9 = 19 >= 15
    const squirtle = { level: 6, types: ['water'] as const };
    expect(canDefeatWildPokemon([bulbasaur, squirtle], wildGrowlithe)).toBe(true);
  });
});
