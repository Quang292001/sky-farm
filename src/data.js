// Crops: cost = seed price, sell = base sell price, time = grow time in seconds
export const CROPS = {
  carrot: { name: 'Cà rốt', cost: 5, sell: 9, time: 15, xp: 1, level: 1 },
  wheat: { name: 'Lúa mì', cost: 8, sell: 16, time: 30, xp: 2, level: 2 },
  strawberry: { name: 'Dâu tây', cost: 15, sell: 32, time: 60, xp: 3, level: 3 },
  pumpkin: { name: 'Bí ngô', cost: 30, sell: 70, time: 120, xp: 5, level: 5 },
};

// Animals: cost = purchase price, feed = what one meal costs, time = seconds to make one product
export const ANIMALS = {
  chicken: { name: 'Gà', cost: 40, level: 2, feed: { id: 'wheat', qty: 1 }, product: 'egg', time: 45, xp: 2 },
  cow: { name: 'Bò', cost: 120, level: 4, feed: { id: 'carrot', qty: 2 }, product: 'milk', time: 90, xp: 4 },
  sheep: { name: 'Cừu', cost: 200, level: 6, feed: { id: 'strawberry', qty: 1 }, product: 'wool', time: 120, xp: 5 },
};

export const PRODUCTS = {
  egg: { name: 'Trứng', sell: 30, xp: 2, level: 2 },
  milk: { name: 'Sữa', sell: 60, xp: 4, level: 4 },
  wool: { name: 'Len', sell: 80, xp: 5, level: 6 },
};

export const CROP_IDS = Object.keys(CROPS);
export const ANIMAL_IDS = Object.keys(ANIMALS);
export const PRODUCT_IDS = Object.keys(PRODUCTS);

// Everything that can sit in the barn and appear in orders
export const ITEMS = { ...CROPS, ...PRODUCTS };
export const ITEM_IDS = [...CROP_IDS, ...PRODUCT_IDS];

export const GRID = 6;
export const START_COINS = 30;
export const ORDER_BONUS = 1.6;

export const xpToNext = (level) => 10 + (level - 1) * 12;
export const expandCost = (n) => Math.round((30 * Math.pow(1.35, n)) / 5) * 5;

export function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  if (sec < 60) return `${sec}s`;
  if (sec < 3600) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return s ? `${m} phút ${s}s` : `${m} phút`;
  }
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h} giờ ${m} phút`;
}
