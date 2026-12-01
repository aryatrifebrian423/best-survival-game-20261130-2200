// Emberfall Isle — crafting and building. One job: the seven recipes, what they
// cost, what they do, and where campfires and shelters may stand.
import { RECIPES } from './config.js';

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([res, n]) => (inv[res] || 0) >= n);
}

export function payCost(inv, cost) {
  for (const [res, n] of Object.entries(cost)) inv[res] -= n;
}

/**
 * Craft (or place, or eat) a recipe. Returns a short result string for the log,
 * or null when it cannot be done. Stew is eaten at once; campfire/shelter are
 * placed at the player's feet; the rest are kept.
 */
export function craft(state, recipeId) {
  const p = state.player;
  const recipe = recipeById(recipeId);
  if (!recipe) return null;
  if (recipeId === 'spear' && p.hasSpear) return 'Spear already crafted.';
  if (recipeId === 'axe' && p.hasAxe) return 'Stone Axe already crafted.';
  if (recipeId === 'torch' && p.hasTorch) return 'Torch already lit.';
  if (recipeId === 'charm' && p.hasCharm) return 'Ember Charm already worn.';
  if (!canAfford(p.inv, recipe.cost)) return `Need ${costText(recipe.cost)}.`;
  payCost(p.inv, recipe.cost);

  if (recipeId === 'campfire') {
    state.world.addStructure('campfire', p.x + 40 * p.facing, p.y + 30);
    state.crafted.push('campfire');
    state.stats.crafted += 1;
    if (state.sfx) state.sfx.build();
    return 'Campfire built — its light holds the dark back.';
  }
  if (recipeId === 'shelter') {
    state.world.addStructure('shelter', p.x - 50 * p.facing, p.y - 40);
    state.crafted.push('shelter');
    state.stats.crafted += 1;
    if (state.sfx) state.sfx.build();
    return 'Shelter raised — rest inside to mend wounds.';
  }
  if (recipeId === 'stew') {
    p.hunger = Math.min(100, p.hunger + 45);
    p.hp = Math.min(100, p.hp + 18);
    state.crafted.push('stew');
    state.stats.crafted += 1;
    state.floats.push({ x: p.x, y: p.y - 26, text: '+45 HUNGER  +18 HP', color: '#ff9ab0', t: 1.4, max: 1.4 });
    if (state.sfx) state.sfx.eat();
    return 'Berry Stew eaten — warm, sweet, mending.';
  }
  if (recipeId === 'spear') p.hasSpear = true;
  if (recipeId === 'axe') p.hasAxe = true;
  if (recipeId === 'torch') p.hasTorch = true;
  if (recipeId === 'charm') p.hasCharm = true;
  state.crafted.push(recipeId);
  state.stats.crafted += 1;
  if (state.sfx) state.sfx.craft();
  return `${recipe.name} crafted — ${recipe.effect}`;
}

export function costText(cost) {
  return Object.entries(cost).map(([res, n]) => `${n} ${res}`).join(' + ');
}

/** How many of the seven recipes the player has made (for the HUD + title). */
export function craftedCount(state) {
  return new Set(state.crafted).size;
}
