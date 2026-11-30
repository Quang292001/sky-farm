import { CROPS, CROP_IDS, ANIMALS, ANIMAL_IDS, ITEMS, ITEM_IDS, GRID, START_COINS, ORDER_BONUS } from './data.js';

const KEY = 'skyfarm-save-v1';

const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);

export function newState() {
  const plots = [];
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      plots.push({
        unlocked: r >= 1 && r <= 3 && c >= 1 && c <= 3,
        crop: null,
        plantedAt: 0,
        animal: null,
        fedAt: 0,
      });
    }
  }
  const inventory = {};
  ITEM_IDS.forEach((id) => (inventory[id] = 0));
  return {
    coins: START_COINS,
    level: 1,
    xp: 0,
    expansions: 0,
    inventory,
    plots,
    order: null,
    selected: 'carrot',
    tab: 'crops',
    daily: null,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return newState();
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.plots) || s.plots.length !== GRID * GRID) return newState();
    const base = newState();
    const plots = s.plots.map((p) => ({ animal: null, fedAt: 0, ...p }));
    return { ...base, ...s, plots, inventory: { ...base.inventory, ...s.inventory } };
  } catch {
    return newState();
  }
}

export function saveState(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable: game still works for this session */
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function makeOrder(level) {
  const pool = ITEM_IDS.filter((id) => ITEMS[id].level <= level);
  const shuffled = pool.slice().sort(() => Math.random() - 0.5);
  const kinds = rand(1, Math.min(3, pool.length));
  const items = shuffled
    .slice(0, kinds)
    .map((id) => {
      const sell = ITEMS[id].sell;
      const maxQ = sell >= 60 ? 2 : sell >= 30 ? 3 : Math.min(6, 2 + Math.floor(level / 2));
      return { id, qty: rand(1, maxQ) };
    })
    .sort((a, b) => ITEM_IDS.indexOf(a.id) - ITEM_IDS.indexOf(b.id));
  const value = items.reduce((a, it) => a + ITEMS[it.id].sell * it.qty, 0);
  const xp = items.reduce((a, it) => a + ITEMS[it.id].xp * it.qty, 0) + 2;
  return { items, coins: Math.round(value * ORDER_BONUS), xp };
}

// ---------------- Daily quests ----------------
export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function secondsToMidnight(d = new Date()) {
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return (next - d) / 1000;
}

const HARVEST_GOAL = { carrot: 10, wheat: 8, strawberry: 5, pumpkin: 3 };
const COLLECT_GOAL = { egg: 4, milk: 3, wool: 2 };

export function makeDailyQuests(level) {
  const crops = CROP_IDS.filter((id) => CROPS[id].level <= level);
  const animals = ANIMAL_IDS.filter((id) => ANIMALS[id].level <= level);
  const makers = {
    plant: () => ({ goal: 8 + level * 2, base: 30 }),
    harvest: () => {
      const target = pick(crops);
      return { target, goal: HARVEST_GOAL[target] + Math.floor(level / 3), base: 40 };
    },
    order: () => ({ goal: Math.min(5, 2 + Math.floor(level / 3)), base: 60 }),
    earn: () => ({ goal: round5(150 + level * 50), base: 50 }),
  };
  if (animals.length) {
    makers.collect = () => {
      const target = ANIMALS[pick(animals)].product;
      return { target, goal: COLLECT_GOAL[target], base: 60 };
    };
    makers.feed = () => ({ goal: 5 + level, base: 40 });
  }
  const types = Object.keys(makers).sort(() => Math.random() - 0.5).slice(0, 3);
  return types.map((type) => {
    const q = makers[type]();
    return {
      type,
      target: q.target || null,
      goal: q.goal,
      progress: 0,
      claimed: false,
      coins: round5(q.base * (1 + level * 0.15)),
      xp: 5 + level,
    };
  });
}

export function questText(q) {
  switch (q.type) {
    case 'plant':
      return `Gieo ${q.goal} hạt giống`;
    case 'harvest':
      return `Thu hoạch ${q.goal} ${CROPS[q.target].name}`;
    case 'collect':
      return `Thu ${q.goal} ${ITEMS[q.target].name}`;
    case 'feed':
      return `Cho thú ăn ${q.goal} lần`;
    case 'order':
      return `Giao ${q.goal} đơn hàng`;
    case 'earn':
      return `Kiếm ${q.goal} xu từ bán hàng`;
    default:
      return '';
  }
}
