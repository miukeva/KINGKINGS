import type { BuildingId } from '../../../data/buildings';
import { makeCanvas } from '../primitives';
import type { BuildingSprite } from '../types';

import { drawChapel, drawMarket, drawPlaza, drawWatchtower } from './civic';
import { drawBakery, drawKitchen, drawMill, drawSmokehouse, drawWell } from './food';
import { drawSawmill, drawWoodcutter, drawWorkshop } from './industry';
import { drawCottage, drawHouse, drawLonghouse, drawManor } from './residential';
import { drawCellar, drawGranary, drawSilo, drawStorehouse } from './storage';

/**
 * Bangunan isometrik 3/4 dengan bahasa bentuk yang seragam:
 * alas batu, dinding dua sisi, rangka kayu, dan atap limas/jurai.
 * Semua bangunan digambar dari arah kamera yang sama sehingga tidak ada
 * sprite yang "menghadap" arah berbeda.
 */
export function createBuildingSprites(): Record<BuildingId, BuildingSprite> {
  return {
    house: drawHouse(),
    cottage: drawCottage(),
    longhouse: drawLonghouse(),
    manor: drawManor(),
    farm: { canvas: makeCanvas(32, 16).canvas, meta: {} },
    orchard: { canvas: makeCanvas(32, 16).canvas, meta: {} },
    garden: { canvas: makeCanvas(32, 16).canvas, meta: {} },
    mill: drawMill(),
    bakery: drawBakery(),
    kitchen: drawKitchen(),
    smokehouse: drawSmokehouse(),
    storehouse: drawStorehouse(),
    granary: drawGranary(),
    sawmill: drawSawmill(),
    workshop: drawWorkshop(),
    silo: drawSilo(),
    cellar: drawCellar(),
    woodcutter: drawWoodcutter(),
    well: drawWell(),
    plaza: drawPlaza(),
    chapel: drawChapel(),
    market: drawMarket(),
    watchtower: drawWatchtower(),
    road: { canvas: makeCanvas(32, 16).canvas, meta: {} },
  };
}
