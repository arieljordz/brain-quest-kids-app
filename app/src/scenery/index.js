import atlasIsles from './atlasIsles';
import hearthvale from './hearthvale';
import letterwood from './letterwood';
import numeria from './numeria';
import sproutspire from './sproutspire';

/**
 * Worlds drawn as real places (Phase 6.9a). A world that isn't here keeps the plain map and card.
 * Each has:
 * - `Card`: fills the world's card on Choose a world (a drawing, or an `<Image>`)
 * - `draw({ width, height, points, colors })`: what's on its map, back to front, for SceneMap
 * - `palettes`: the map's colors in the morning, at sunset and at night
 * - `road`: the path's colors; `planks` makes it a bridge
 */
const SCENERY = {
  numeria,
  letterwood,
  sproutspire,
  'atlas-isles': atlasIsles,
  hearthvale,
};

export const sceneryOf = (worldId) => SCENERY[worldId] ?? null;
