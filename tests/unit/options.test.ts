import { describe, expect, test } from 'vitest';
import { drinkGroups, parseOptionsText, validateChoices } from '@/lib/options';

const pick = (group: string, choice: string, price = 0) => ({ group, choice, price });

describe('options', () => {
  test('parseOptionsText', () => {
    expect(parseOptionsText('Milk*: Regular, Oat +8000\n\nExtra: Shot +5000')).toEqual([
      { name: 'Milk', required: true, choices: [{ name: 'Regular', price: 0 }, { name: 'Oat', price: 8000 }] },
      { name: 'Extra', required: false, choices: [{ name: 'Shot', price: 5000 }] },
    ]);
  });
  test('drinkGroups full', () => {
    const g = drinkGroups({ temps: 'both', sugar: true, ice: true, milk: true }, 9000);
    expect(g.map((x) => x.name)).toEqual(['Temperature', 'Sweetness', 'Ice', 'Milk']);
    expect(g.every((x) => x.required)).toBe(true);
    expect(g.map((x) => x.default)).toEqual(['Iced', 'Regular Sugar', 'Regular Ice', 'Regular Milk']);
    expect(g[2].choices.map((c) => c.name)).toEqual(['Regular Ice', 'Less Ice', 'No Ice']);
    expect(g[3].choices).toEqual([{ name: 'Regular Milk', price: 0 }, { name: 'Oat Milk', price: 9000 }]);
  });
  test('drinkGroups omits Temperature unless both', () => {
    expect(drinkGroups({ temps: 'hot', sugar: false, ice: false, milk: false }, 9000)).toEqual([]);
    expect(drinkGroups({ temps: 'iced', sugar: true, ice: false, milk: false }, 9000).map((x) => x.name)).toEqual(['Sweetness']);
  });
  test('validateChoices', () => {
    const groups = drinkGroups({ temps: 'both', sugar: true, ice: true, milk: true }, 9000);
    expect(validateChoices(groups, [pick('Temperature', 'Hot'), pick('Ice', 'Less Ice')])).toBe('Ice is not available for hot drinks');
    expect(validateChoices(groups, [pick('Temperature', 'Iced'), pick('Sweetness', 'Less Sugar'), pick('Ice', 'No Ice')])).toBe('Pick a Milk');
    expect(validateChoices(groups, [pick('Temperature', 'Iced'), pick('Sweetness', 'Less Sugar'), pick('Ice', 'No Ice'), pick('Milk', 'Soy')])).toBe('Invalid choice for Milk');
    expect(validateChoices(groups, [pick('Temperature', 'Hot'), pick('Sweetness', 'Less Sugar'), pick('Milk', 'Oat Milk', 9000)])).toBeNull();
  });
  test('validateChoices rejects tampered, duplicate and unknown picks', () => {
    const groups = drinkGroups({ temps: 'iced', sugar: false, ice: false, milk: true }, 9000);
    expect(validateChoices(groups, [pick('Milk', 'Oat Milk', 0)])).toBe('Invalid choice for Milk');
    expect(validateChoices(groups, [pick('Milk', 'Regular Milk'), pick('Milk', 'Regular Milk')])).toBe('Invalid choice for Milk');
    expect(validateChoices(groups, [pick('Milk', 'Regular Milk'), pick('Toppings', 'Pearl')])).toBe('Invalid choice for Toppings');
  });
});
