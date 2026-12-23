import numeria from './numeria';

/**
 * Worlds drawn as real places (Phase 6.9a). A world that isn't here keeps the plain map and card.
 * Each has:
 * - `Card`: fills the world's card on Choose a world (a drawing, or an `<Image>`)
 * - `draw({ width, height, points, colors })`: what's on its map, back to front, for SceneMap
 * - `palettes`: the map's colors in the morning, at sunset and at night
 * - `road`: the path's colors
 */
const SCENERY = { numeria };

export const sceneryOf = (worldId) => SCENERY[worldId] ?? null;
