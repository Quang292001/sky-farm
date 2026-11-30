import Phaser from 'phaser';
import {
  CROPS,
  CROP_IDS,
  ANIMALS,
  ANIMAL_IDS,
  ITEMS,
  ITEM_IDS,
  GRID,
  xpToNext,
  expandCost,
  fmtTime,
} from './data.js';
import { loadState, saveState, makeOrder, makeDailyQuests, todayKey, secondsToMidnight, questText } from './state.js';
import { makeTextures } from './textures.js';
import { txt, panel, makeButton, beep, vibrate, INK, MUTED } from './ui.js';

const W = 480;
const H = 800;
const TW = 72;
const TH = 36;
const ISO_X = 240;
const ISO_Y = 200;
const COIN_POS = { x: 36, y: 38 };
const INV_Y = 452;
const CARD_Y = 730;
const invX = (k) => 68 + k * 44;
const GATHER = { harvest: 'gather', collect: 'gather', place: 'place', feed: 'feed' };

export default class FarmScene extends Phaser.Scene {
  constructor() {
    super('Farm');
  }

  create() {
    makeTextures(this);
    this.s = loadState();
    if (!this.s.order) this.s.order = makeOrder(this.s.level);
    this.painting = false;
    this.lastToast = { msg: '', at: 0 };

    this.drawSky();
    this.buildIsland();
    this.addClouds(2, 390, 450, 0.85); // clouds drifting in front of the island base
    this.buildTopBar();
    this.buildInventory();
    this.buildOrder();
    this.buildShop();
    this.ensureDaily();
    this.refreshAll();

    const stopPaint = () => (this.painting = false);
    this.input.on('pointerup', stopPaint);
    this.input.on('pointerupoutside', stopPaint);
    this.input.on('gameout', stopPaint);
    this.time.addEvent({
      delay: 5000,
      loop: true,
      callback: () => {
        this.ensureDaily();
        this.save();
      },
    });

    if (this.s.xp === 0 && this.s.level === 1 && this.s.plots.every((p) => !p.crop)) {
      this.time.delayedCall(400, () => this.toast('Chọn hạt giống rồi chạm ô đất để gieo!', '#ffffff', 3200));
    }
  }

  // ---------------- Scene building ----------------
  drawSky() {
    const g = this.add.graphics();
    g.fillGradientStyle(0x6ec1ff, 0x6ec1ff, 0xd8f1ff, 0xd8f1ff, 1);
    g.fillRect(0, 0, W, H);
    this.clouds = [];
    this.addClouds(5, 70, 620, 0.55);
  }

  addClouds(n, yMin, yMax, alpha) {
    for (let i = 0; i < n; i++) {
      const cl = this.add
        .image(Phaser.Math.Between(-40, W + 40), Phaser.Math.Between(yMin, yMax), 'cloud')
        .setAlpha(alpha)
        .setScale(Phaser.Math.FloatBetween(0.6, 1.3));
      cl.speed = Phaser.Math.FloatBetween(5, 14);
      this.clouds.push(cl);
    }
  }

  buildIsland() {
    this.island = this.add.container(0, 0);
    this.tiles = [];
    const order = [];
    for (let r = 0; r < GRID; r++) for (let c = 0; c < GRID; c++) order.push({ r, c });
    order.sort((a, b) => a.r + a.c - (b.r + b.c) || a.r - b.r);

    // Back-to-front so nearer blocks overlap farther ones
    for (const { r, c } of order) {
      const i = r * GRID + c;
      const x = ISO_X + ((c - r) * TW) / 2;
      const y = ISO_Y + ((c + r) * TH) / 2;
      const tile = this.add.image(x, y, 'block').setOrigin(0.5, 1 / 3);
      const deco = this.add.image(x, y, 'fence').setOrigin(0.5, 31 / 40).setVisible(false);
      const sprite = this.add.image(x, y + 8, 'sprout0').setVisible(false);
      this.island.add([tile, deco, sprite]);
      const t = { i, r, c, x, y, tile, deco, sprite, stage: -1, bounce: null, hop: null };
      tile.setInteractive(new Phaser.Geom.Polygon([36, 0, 72, 18, 36, 36, 0, 18]), Phaser.Geom.Polygon.Contains);
      sprite.setInteractive(); // tapping a tall crop/animal counts as tapping its tile
      for (const obj of [tile, sprite]) {
        obj.on('pointerdown', () => this.onTileDown(t));
        obj.on('pointerover', (p) => {
          if (this.painting && p.isDown) this.onTilePaint(t);
        });
      }
      this.tiles[i] = t;
    }
    // Progress bars and status bubbles above everything on the island
    for (const t of this.tiles) {
      t.barBg = this.add.rectangle(t.x, t.y + 12, 36, 7, 0x1d2b45, 0.45).setVisible(false);
      t.bar = this.add.rectangle(t.x - 17, t.y + 12, 34, 5, 0x8ef06a).setOrigin(0, 0.5).setVisible(false);
      t.bubbleIcon = this.add.image(0, -4, 'icon_wheat').setScale(0.6);
      t.bubbleQty = txt(this, 15, 6, '', 11, INK).setOrigin(1, 0.5);
      t.bubble = this.add.container(t.x, t.y - 50, [this.add.image(0, 0, 'bubble'), t.bubbleIcon, t.bubbleQty]);
      t.bubble.setSize(36, 36).setInteractive().setVisible(false);
      t.bubble.on('pointerdown', () => this.onTileDown(t));
      this.island.add([t.barBg, t.bar, t.bubble]);
    }
    this.tweens.add({ targets: this.island, y: 6, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  buildTopBar() {
    panel(this, 12, 12, W - 24, 52);
    this.add.image(COIN_POS.x, COIN_POS.y, 'coin');
    this.coinText = txt(this, 54, 38, '', 22).setOrigin(0, 0.5);
    this.questBtn = makeButton(this, 200, 38, 112, 34, 'Nhiệm vụ', 0x7c5cff, () => this.openQuests(), 15);
    this.questBadge = this.add.image(252, 23, 'badge').setVisible(false);
    this.tweens.add({ targets: this.questBadge, scale: 1.25, duration: 500, yoyo: true, repeat: -1 });
    this.levelText = txt(this, W - 148, 38, '', 18).setOrigin(1, 0.5);
    this.add.rectangle(W - 136, 38, 112, 16, 0xdfe6f2).setOrigin(0, 0.5);
    this.xpBar = this.add.rectangle(W - 134, 38, 108, 12, 0xb9a8ff).setOrigin(0, 0.5);
    this.xpText = txt(this, W - 80, 38, '', 11, INK).setOrigin(0.5);
  }

  buildInventory() {
    panel(this, 12, INV_Y - 24, W - 24, 48);
    txt(this, 22, INV_Y, 'Kho', 14, MUTED).setOrigin(0, 0.5);
    this.invIcons = {};
    this.invTexts = {};
    ITEM_IDS.forEach((id, k) => {
      this.invIcons[id] = this.add.image(invX(k), INV_Y, `icon_${id}`).setScale(0.62);
      this.invTexts[id] = txt(this, invX(k) + 11, INV_Y + 4, '0', 14).setOrigin(0, 0.5);
    });
    this.sellBtn = makeButton(this, W - 56, INV_Y, 76, 34, 'Bán dư', 0xf39c33, () => this.sellSurplus(), 14);
  }

  buildOrder() {
    panel(this, 12, 488, W - 24, 136);
    txt(this, 28, 512, 'Đơn hàng', 18).setOrigin(0, 0.5);
    this.rewardText = txt(this, W - 28, 512, '', 15, MUTED).setOrigin(1, 0.5);
    this.rewardCoin = this.add.image(0, 512, 'coin').setScale(0.7);
    this.orderItems = this.add.container(0, 0);
    this.deliverBtn = makeButton(this, W - 82, 556, 120, 42, 'Giao hàng', 0x43a047, () => this.deliver(), 17);
    this.rerollBtn = makeButton(this, W - 82, 602, 120, 32, 'Đổi đơn', 0x7d8db0, () => this.reroll(), 14);
  }

  buildShop() {
    panel(this, 12, 636, W - 24, 152);
    this.tabs = {};
    [['crops', 'Hạt giống', 150], ['animals', 'Vật nuôi', 330]].forEach(([key, label, x]) => {
      const c = this.add.container(x, 657);
      const bg = this.add.graphics();
      const t = txt(this, 0, 0, label, 14).setOrigin(0.5);
      c.add([bg, t]).setSize(150, 28).setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => this.setTab(key));
      this.tabs[key] = { bg, t };
    });

    this.cards = {};
    CROP_IDS.forEach((id, k) => this.buildCard(id, 75 + k * 110, 'crop'));
    ANIMAL_IDS.forEach((id, k) => this.buildCard(id, 130 + k * 110, 'animal'));
  }

  buildCard(id, x, kind) {
    const def = kind === 'crop' ? CROPS[id] : ANIMALS[id];
    const c = this.add.container(x, CARD_Y);
    const bg = this.add.graphics();
    const icon = this.add.image(0, -22, kind === 'crop' ? `icon_${id}` : `animal_${id}`).setScale(kind === 'crop' ? 1.1 : 0.95);
    const name = txt(this, 0, 12, def.name, 15).setOrigin(0.5);
    const coin = this.add.image(-34, 36, 'coin').setScale(0.6);
    const cost = txt(this, -25, 36, String(def.cost), 15).setOrigin(0, 0.5);
    const parts = [bg, icon, name, coin, cost];
    if (kind === 'crop') {
      parts.push(txt(this, 44, 36, fmtTime(def.time), 13, MUTED, false).setOrigin(1, 0.5));
    } else {
      parts.push(
        this.add.image(17, 36, `icon_${def.feed.id}`).setScale(0.45),
        txt(this, 29, 36, '›', 15, MUTED).setOrigin(0.5),
        this.add.image(40, 36, `icon_${def.product}`).setScale(0.45)
      );
    }
    const lock = txt(this, 0, -22, '', 15, INK).setOrigin(0.5);
    parts.push(lock);
    c.add(parts);
    c.setSize(102, 104).setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => this.selectItem(id));
    this.cards[id] = { c, bg, icon, lock, kind, def };
  }

  // ---------------- Refresh ----------------
  refreshAll() {
    this.refreshTiles();
    this.refreshHud();
    this.refreshInventory();
    this.refreshShop();
    this.refreshQuestBadge();
    this.updatePlots(Date.now());
  }

  refreshTiles() {
    for (const t of this.tiles) {
      const p = this.s.plots[t.i];
      if (p.unlocked) {
        t.tile.setTexture(p.animal ? 'block_pen' : 'block').setOrigin(0.5, 1 / 3).setVisible(true);
      } else if (this.isBuyable(t)) {
        t.tile.setTexture('ghost').setOrigin(0.5, 0.5).setVisible(true);
      } else {
        t.tile.setVisible(false);
      }
      t.deco.setVisible(p.unlocked && !!p.animal);
      if (!p.crop && !p.animal) this.clearPlotVisual(t);
    }
  }

  refreshHud() {
    const s = this.s;
    const need = xpToNext(s.level);
    this.coinText.setText(String(s.coins));
    this.levelText.setText(`Cấp ${s.level}`);
    this.xpBar.scaleX = Phaser.Math.Clamp(s.xp / need, 0, 1);
    this.xpText.setText(`${s.xp}/${need} XP`);
  }

  refreshInventory() {
    ITEM_IDS.forEach((id) => {
      const locked = this.s.level < ITEMS[id].level;
      this.invIcons[id].setAlpha(locked ? 0.22 : 1);
      this.invTexts[id].setText(String(this.s.inventory[id])).setAlpha(locked ? 0.3 : 1);
    });
    this.refreshOrder();
  }

  refreshOrder() {
    const o = this.s.order;
    this.rewardText.setText(`+${o.coins}   +${o.xp} XP`);
    this.rewardCoin.x = this.rewardText.x - this.rewardText.width - 14;
    this.orderItems.removeAll(true);
    o.items.forEach((it, k) => {
      const x = 52 + k * 96;
      const have = this.s.inventory[it.id];
      const ok = have >= it.qty;
      this.orderItems.add(this.add.image(x, 568, `icon_${it.id}`));
      this.orderItems.add(txt(this, x + 22, 568, `${Math.min(have, it.qty)}/${it.qty}`, 17, ok ? '#2e9d3a' : INK).setOrigin(0, 0.5));
    });
    this.deliverBtn.setEnabled(this.canDeliver());
  }

  refreshShop() {
    const tab = this.s.tab;
    Object.entries(this.tabs).forEach(([key, { bg, t }]) => {
      const on = key === tab;
      bg.clear();
      bg.fillStyle(on ? 0xf5b82e : 0xe6ebf3, 1);
      bg.fillRoundedRect(-75, -14, 150, 28, 14);
      t.setColor(on ? '#ffffff' : MUTED);
    });
    Object.entries(this.cards).forEach(([id, { c, bg, icon, lock, kind, def }]) => {
      c.setVisible((kind === 'crop') === (tab === 'crops'));
      const locked = this.s.level < def.level;
      const sel = this.s.selected === id;
      bg.clear();
      bg.fillStyle(locked ? 0xd5dbe6 : sel ? 0xfff4cf : 0xf3f6fb, 1);
      bg.fillRoundedRect(-51, -52, 102, 104, 14);
      bg.lineStyle(sel ? 4 : 2, sel ? 0xf5b82e : 0xdfe5ef, 1);
      bg.strokeRoundedRect(-51, -52, 102, 104, 14);
      icon.setAlpha(locked ? 0.2 : 1);
      lock.setText(locked ? `Cấp ${def.level}` : '');
    });
  }

  setTab(tab) {
    if (this.s.tab === tab) return;
    this.s.tab = tab;
    beep(this, 400, 0.04);
    this.refreshShop();
    this.save();
  }

  // ---------------- Plots ----------------
  isRipe(p) {
    return p.crop && Date.now() - p.plantedAt >= CROPS[p.crop].time * 1000;
  }

  animalState(p) {
    if (!p.fedAt) return 'hungry';
    return Date.now() - p.fedAt >= ANIMALS[p.animal].time * 1000 ? 'ready' : 'busy';
  }

  isBuyable(t) {
    if (this.s.plots[t.i].unlocked) return false;
    return [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dr, dc]) => {
      const r = t.r + dr;
      const c = t.c + dc;
      return r >= 0 && r < GRID && c >= 0 && c < GRID && this.s.plots[r * GRID + c].unlocked;
    });
  }

  clearPlotVisual(t) {
    this.stopAnims(t);
    t.stage = -1;
    t.sprite.setVisible(false);
    t.barBg.setVisible(false);
    t.bar.setVisible(false);
  }

  stopAnims(t) {
    for (const k of ['bounce', 'hop']) {
      if (t[k]) {
        t[k].stop();
        t[k] = null;
      }
    }
    t.sprite.setScale(1);
    t.bubble.setVisible(false);
  }

  updatePlots(now) {
    for (const t of this.tiles) {
      const p = this.s.plots[t.i];
      if (!p.unlocked) continue;
      if (p.animal) this.updateAnimal(t, p, now);
      else if (p.crop) this.updateCrop(t, p, now);
    }
  }

  updateCrop(t, p, now) {
    const prog = Math.min(1, (now - p.plantedAt) / (CROPS[p.crop].time * 1000));
    const stage = prog >= 1 ? 2 : prog >= 0.5 ? 1 : 0;
    if (stage !== t.stage) {
      t.stage = stage;
      this.stopAnims(t);
      if (stage < 2) {
        t.sprite.setTexture(stage === 0 ? 'sprout0' : 'sprout1').setOrigin(0.5, 1).setPosition(t.x, t.y + 8);
      } else {
        t.sprite.setTexture(`icon_${p.crop}`).setOrigin(0.5, 0.9).setPosition(t.x, t.y + 6);
        t.bounce = this.tweens.add({
          targets: t.sprite,
          scaleY: 1.1,
          scaleX: 0.94,
          duration: 450,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.inOut',
        });
      }
      t.sprite.setVisible(true);
    }
    const growing = stage < 2;
    t.barBg.setVisible(growing);
    t.bar.setVisible(growing);
    if (growing) t.bar.scaleX = prog;
  }

  updateAnimal(t, p, now) {
    const a = ANIMALS[p.animal];
    const st = this.animalState(p);
    const prog = st === 'busy' ? (now - p.fedAt) / (a.time * 1000) : 0;
    if (st !== t.stage) {
      t.stage = st;
      this.stopAnims(t);
      t.sprite.setTexture(`animal_${p.animal}`).setOrigin(0.5, 0.9).setPosition(t.x, t.y + 6).setVisible(true);
      t.hop = this.tweens.add({
        targets: t.sprite,
        y: t.y + 1,
        duration: 150,
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 1500),
        repeatDelay: Phaser.Math.Between(1400, 2800),
      });
      if (st !== 'busy') {
        const hungry = st === 'hungry';
        t.bubbleIcon.setTexture(`icon_${hungry ? a.feed.id : a.product}`);
        t.bubbleQty.setText(hungry && a.feed.qty > 1 ? `x${a.feed.qty}` : '');
        t.bubble.setVisible(true).setAlpha(hungry ? 0.85 : 1);
        t.bubble.y = t.y - 50;
        t.bounce = this.tweens.add({ targets: t.bubble, y: t.y - 56, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
    }
    t.barBg.setVisible(st === 'busy');
    t.bar.setVisible(st === 'busy');
    if (st === 'busy') t.bar.scaleX = prog;
  }

  // ---------------- Interaction ----------------
  tileAction(p) {
    if (p.animal) {
      const st = this.animalState(p);
      return st === 'ready' ? 'collect' : st === 'hungry' ? 'feed' : 'wait';
    }
    if (p.crop) return this.isRipe(p) ? 'harvest' : 'wait';
    return 'place';
  }

  onTileDown(t) {
    const p = this.s.plots[t.i];
    if (!p.unlocked) {
      if (this.isBuyable(t)) this.askExpand(t);
      return;
    }
    this.painting = true;
    this.paintMode = GATHER[this.tileAction(p)] || null;
    this.actOn(t, true);
  }

  onTilePaint(t) {
    if (this.s.plots[t.i].unlocked) this.actOn(t, false);
  }

  actOn(t, explicit) {
    const p = this.s.plots[t.i];
    const action = this.tileAction(p);
    if (!explicit && GATHER[action] !== this.paintMode) return;
    if (action === 'harvest') this.harvest(t);
    else if (action === 'collect') this.collect(t);
    else if (action === 'feed') this.feed(t, explicit);
    else if (action === 'place') this.place(t, explicit);
    else if (explicit) {
      if (p.animal) {
        const a = ANIMALS[p.animal];
        this.toast(`${a.name} đang làm ${ITEMS[a.product].name}: còn ${fmtTime(a.time - (Date.now() - p.fedAt) / 1000)}`);
      } else {
        const left = CROPS[p.crop].time - (Date.now() - p.plantedAt) / 1000;
        this.toast(`${CROPS[p.crop].name}: còn ${fmtTime(left)}`);
      }
    }
  }

  place(t, explicit) {
    const id = this.s.selected;
    if (CROPS[id]) this.plant(t);
    else if (ANIMALS[id] && explicit) this.askBuyAnimal(t, id); // never buy animals by swiping
  }

  plant(t) {
    const id = this.s.selected;
    const def = CROPS[id];
    if (this.s.coins < def.cost) {
      this.toast('Không đủ tiền mua hạt giống', '#ffd1d1');
      this.checkStuck();
      return;
    }
    const p = this.s.plots[t.i];
    this.s.coins -= def.cost;
    p.crop = id;
    p.plantedAt = Date.now();
    this.updatePlots(Date.now());
    t.sprite.setScale(0.3);
    this.tweens.add({ targets: t.sprite, scale: 1, duration: 220, ease: 'Back.out' });
    beep(this, 520, 0.06, 'triangle');
    this.track('plant');
    this.refreshHud();
    this.save();
  }

  harvest(t) {
    const p = this.s.plots[t.i];
    const id = p.crop;
    p.crop = null;
    this.clearPlotVisual(t);
    this.gainItem(t, id, CROPS[id].xp);
    this.track('harvest', id);
    this.afterChange();
  }

  askBuyAnimal(t, id) {
    const a = ANIMALS[id];
    const enough = this.s.coins >= a.cost;
    const feed = ITEMS[a.feed.id].name;
    this.showDialog(
      `Mua ${a.name}`,
      `Đặt ${a.name} vào ô này với giá ${a.cost} xu?\nĂn ${a.feed.qty} ${feed}, cho ${ITEMS[a.product].name} sau ${fmtTime(a.time)}.${enough ? '' : '\nBạn chưa đủ tiền.'}`,
      'Mua',
      enough,
      () => {
        const p = this.s.plots[t.i];
        if (p.crop || p.animal) return;
        this.s.coins -= a.cost;
        p.animal = id;
        p.fedAt = 0;
        this.refreshTiles();
        this.updatePlots(Date.now());
        t.sprite.setScale(0.3);
        this.tweens.add({ targets: t.sprite, scale: 1, duration: 260, ease: 'Back.out' });
        beep(this, 392, 0.1, 'triangle');
        this.time.delayedCall(110, () => beep(this, 660, 0.12, 'triangle'));
        this.toast(`Chạm vào ${a.name} để cho ăn`, '#ffffff', 2200);
        this.refreshHud();
        this.save();
      }
    );
  }

  feed(t, explicit) {
    const p = this.s.plots[t.i];
    const a = ANIMALS[p.animal];
    const { id, qty } = a.feed;
    if (this.s.inventory[id] < qty) {
      if (explicit) this.toast(`Cần ${qty} ${ITEMS[id].name} để cho ${a.name} ăn`, '#ffd1d1');
      return false;
    }
    this.s.inventory[id] -= qty;
    p.fedAt = Date.now();
    this.updatePlots(Date.now());
    this.tweens.add({ targets: t.sprite, scaleX: 1.15, scaleY: 0.9, duration: 90, yoyo: true });
    beep(this, 300, 0.07, 'triangle');
    this.time.delayedCall(80, () => beep(this, 450, 0.07, 'triangle'));
    this.track('feed');
    this.afterChange();
    return true;
  }

  collect(t) {
    const p = this.s.plots[t.i];
    const a = ANIMALS[p.animal];
    p.fedAt = 0;
    t.stage = -1;
    this.gainItem(t, a.product, a.xp);
    this.track('collect', a.product);
    this.updatePlots(Date.now());
    this.feed(t, false); // auto-refeed when there is food in the barn
    this.afterChange();
  }

  gainItem(t, id, xp) {
    this.s.inventory[id] += 1;
    this.s.xp += xp;
    const k = ITEM_IDS.indexOf(id);
    const fly = this.add.image(t.x, t.y + this.island.y - 14, `icon_${id}`).setDepth(50);
    this.tweens.add({
      targets: fly,
      x: invX(k),
      y: INV_Y,
      scale: 0.62,
      duration: 450,
      ease: 'Cubic.in',
      onComplete: () => {
        fly.destroy();
        this.tweens.add({ targets: this.invIcons[id], scale: 0.8, duration: 80, yoyo: true });
      },
    });
    this.floatText(t.x, t.y + this.island.y - 34, `+${xp} XP`, '#7c5cff');
    beep(this, 760, 0.08, 'triangle');
    vibrate(10);
    this.checkLevel();
  }

  afterChange() {
    this.refreshHud();
    this.refreshInventory();
    this.save();
  }

  selectItem(id) {
    const def = CROPS[id] || ANIMALS[id];
    if (this.s.level < def.level) {
      this.toast(`${def.name} mở khóa ở cấp ${def.level}`);
      return;
    }
    this.s.selected = id;
    beep(this, 440, 0.04);
    this.refreshShop();
    if (ANIMALS[id]) this.toast(`Chạm ô đất trống để đặt ${def.name}`);
    this.save();
  }

  askExpand(t) {
    const cost = expandCost(this.s.expansions);
    const enough = this.s.coins >= cost;
    this.showDialog(
      'Mở rộng đảo',
      `Mua thêm một ô đất với giá ${cost} xu?${enough ? '' : '\nBạn chưa đủ tiền.'}`,
      'Mua',
      enough,
      () => {
        this.s.coins -= cost;
        this.s.plots[t.i].unlocked = true;
        this.s.expansions += 1;
        this.refreshTiles();
        t.tile.setScale(0.5);
        this.tweens.add({ targets: t.tile, scale: 1, duration: 300, ease: 'Back.out' });
        beep(this, 392, 0.1, 'triangle');
        this.time.delayedCall(100, () => beep(this, 587, 0.15, 'triangle'));
        this.refreshHud();
        this.save();
      }
    );
  }

  // ---------------- Economy ----------------
  orderNeed(id) {
    const it = this.s.order.items.find((x) => x.id === id);
    return it ? it.qty : 0;
  }

  canDeliver() {
    return this.s.order.items.every((it) => this.s.inventory[it.id] >= it.qty);
  }

  deliver() {
    if (!this.canDeliver()) return;
    const o = this.s.order;
    o.items.forEach((it) => (this.s.inventory[it.id] -= it.qty));
    this.s.coins += o.coins;
    this.s.xp += o.xp;
    this.flyCoins(W - 82, 556, 6);
    this.toast(`Giao hàng thành công! +${o.coins} xu`, '#d6ffd1');
    [523, 659, 784].forEach((f, i) => this.time.delayedCall(i * 90, () => beep(this, f, 0.12, 'triangle')));
    this.s.order = makeOrder(this.s.level);
    this.track('order');
    this.track('earn', null, o.coins);
    this.checkLevel();
    this.afterChange();
  }

  reroll() {
    this.s.order = makeOrder(this.s.level);
    beep(this, 330, 0.05);
    this.refreshOrder();
    this.save();
  }

  sellSurplus() {
    let earned = 0;
    ITEM_IDS.forEach((id) => {
      const extra = this.s.inventory[id] - this.orderNeed(id) - this.feedReserve(id);
      if (extra > 0) {
        earned += extra * ITEMS[id].sell;
        this.s.inventory[id] -= extra;
      }
    });
    if (earned === 0) {
      this.toast('Không có nông sản dư để bán');
      this.checkStuck();
      return;
    }
    this.s.coins += earned;
    this.flyCoins(W - 56, INV_Y, 4);
    this.toast(`Đã bán được ${earned} xu`, '#fff3c4');
    beep(this, 620, 0.08, 'triangle');
    this.track('earn', null, earned);
    this.afterChange();
  }

  // Keep one meal in the barn for every animal that eats this item
  feedReserve(id) {
    return this.s.plots.reduce((n, p) => {
      if (!p.animal) return n;
      const f = ANIMALS[p.animal].feed;
      return f.id === id ? n + f.qty : n;
    }, 0);
  }

  checkLevel() {
    let need = xpToNext(this.s.level);
    while (this.s.xp >= need) {
      this.s.xp -= need;
      this.s.level += 1;
      need = xpToNext(this.s.level);
      const unlocked = [...CROP_IDS.map((id) => CROPS[id]), ...ANIMAL_IDS.map((id) => ANIMALS[id])]
        .filter((d) => d.level === this.s.level)
        .map((d) => d.name);
      this.toast(`Lên cấp ${this.s.level}!${unlocked.length ? ` Mở khóa ${unlocked.join(', ')}` : ''}`, '#ffe066', 2600);
      [523, 659, 784, 1047].forEach((f, i) => this.time.delayedCall(i * 110, () => beep(this, f, 0.15, 'triangle')));
      this.refreshShop();
    }
  }

  // Never leave the player with no way to continue
  checkStuck() {
    const s = this.s;
    const cheapest = Math.min(...CROP_IDS.filter((id) => CROPS[id].level <= s.level).map((id) => CROPS[id].cost));
    const growing = s.plots.some((p) => p.crop || (p.animal && p.fedAt));
    const hasStock = ITEM_IDS.some((id) => s.inventory[id] > 0);
    if (s.coins < cheapest && !growing && !hasStock) {
      s.coins += 10;
      this.toast('Gió trời mang tới 10 xu!', '#fff3c4');
      this.refreshHud();
      this.save();
    }
  }

  // ---------------- Daily quests ----------------
  ensureDaily() {
    const today = todayKey();
    if (this.s.daily && this.s.daily.date === today) return;
    const isNewDay = !!this.s.daily;
    this.s.daily = { date: today, quests: makeDailyQuests(this.s.level) };
    this.refreshQuestBadge();
    if (isNewDay) this.toast('Nhiệm vụ hằng ngày mới!', '#e3dbff', 2200);
    this.save();
  }

  track(type, target = null, amount = 1) {
    if (!this.s.daily) return;
    for (const q of this.s.daily.quests) {
      if (q.claimed || q.type !== type || q.progress >= q.goal) continue;
      if (q.target && q.target !== target) continue;
      q.progress = Math.min(q.goal, q.progress + amount);
      if (q.progress >= q.goal) {
        this.toast(`Xong nhiệm vụ: ${questText(q)}`, '#e3dbff', 2000);
        beep(this, 880, 0.12, 'triangle');
      }
    }
    this.refreshQuestBadge();
  }

  refreshQuestBadge() {
    if (!this.questBadge) return;
    const ready = this.s.daily && this.s.daily.quests.some((q) => !q.claimed && q.progress >= q.goal);
    this.questBadge.setVisible(!!ready);
  }

  openQuests() {
    this.ensureDaily();
    if (this.questModal) this.questModal.destroy();
    const c = this.add.container(0, 0).setDepth(100);
    this.questModal = c;
    const close = () => {
      c.destroy();
      this.questModal = null;
    };
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x0b1d33, 0.45).setInteractive();
    dim.on('pointerdown', close);
    const box = panel(this, W / 2 - 200, 150, 400, 474, 0xffffff, 1, 20);
    const block = this.add.zone(W / 2, 387, 400, 474).setInteractive();
    c.add([dim, box, block]);
    c.add(txt(this, W / 2, 184, 'Nhiệm vụ hằng ngày', 22).setOrigin(0.5));
    c.add(txt(this, W / 2, 212, `Làm mới sau ${fmtTime(secondsToMidnight())}`, 14, MUTED, false).setOrigin(0.5));

    this.s.daily.quests.forEach((q, k) => {
      const y0 = 236 + k * 110;
      const done = q.progress >= q.goal;
      const row = this.add.graphics();
      row.fillStyle(q.claimed ? 0xeef7ee : 0xf3f6fb, 1).fillRoundedRect(W / 2 - 180, y0, 360, 98, 14);
      c.add(row);
      c.add(txt(this, W / 2 - 164, y0 + 22, questText(q), 16).setOrigin(0, 0.5));
      c.add(this.add.image(W / 2 - 156, y0 + 50, 'coin').setScale(0.6));
      c.add(txt(this, W / 2 - 144, y0 + 50, `+${q.coins}   +${q.xp} XP`, 14, MUTED).setOrigin(0, 0.5));
      c.add(this.add.rectangle(W / 2 - 164, y0 + 76, 190, 10, 0xdfe6f2).setOrigin(0, 0.5));
      c.add(this.add.rectangle(W / 2 - 164, y0 + 76, 190 * (q.progress / q.goal), 10, done ? 0x43a047 : 0x7c5cff).setOrigin(0, 0.5));
      c.add(txt(this, W / 2 + 34, y0 + 76, `${q.progress}/${q.goal}`, 13, INK).setOrigin(0, 0.5));
      const label = q.claimed ? 'Đã nhận' : done ? 'Nhận' : 'Đang làm';
      const btn = makeButton(this, W / 2 + 118, y0 + 50, 100, 40, label, 0x43a047, () => this.claimQuest(q), 15);
      btn.setEnabled(done && !q.claimed);
      c.add(btn);
    });

    c.add(makeButton(this, W / 2, 588, 150, 44, 'Đóng', 0x7d8db0, close, 16));
  }

  claimQuest(q) {
    if (q.claimed || q.progress < q.goal) return;
    q.claimed = true;
    this.s.coins += q.coins;
    this.s.xp += q.xp;
    [659, 784, 988].forEach((f, i) => this.time.delayedCall(i * 90, () => beep(this, f, 0.12, 'triangle')));
    this.flyCoins(W / 2 + 118, 300, 6);
    this.checkLevel();
    this.refreshQuestBadge();
    this.afterChange();
    this.openQuests();
  }

  // ---------------- Effects / UI helpers ----------------
  toast(msg, color = '#ffffff', duration = 1600) {
    const now = this.time.now;
    if (msg === this.lastToast.msg && now - this.lastToast.at < 900) return;
    this.lastToast = { msg, at: now };
    // Newest toast on top; older ones slide down, at most 3 on screen
    this.toastList = (this.toastList || []).filter((t) => t.active);
    while (this.toastList.length >= 3) this.toastList.shift().destroy();
    this.toastList.forEach((t, i) => {
      t.slot = this.toastList.length - i;
      this.tweens.add({ targets: t, y: 92 + t.slot * 34, duration: 150 });
    });
    const t = txt(this, W / 2, 92, msg, 17, color).setOrigin(0.5).setDepth(150);
    t.setStroke('#1d2b45', 5).setAlpha(0);
    this.toastList.push(t);
    this.tweens.add({ targets: t, alpha: 1, duration: 160 });
    this.tweens.add({
      targets: t,
      alpha: 0,
      delay: duration,
      duration: 300,
      onComplete: () => t.destroy(),
    });
  }

  floatText(x, y, msg, color) {
    const t = txt(this, x, y, msg, 15, color).setOrigin(0.5).setDepth(60).setStroke('#ffffff', 4);
    this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 800, onComplete: () => t.destroy() });
  }

  flyCoins(x, y, n) {
    for (let i = 0; i < n; i++) {
      const c = this.add.image(x + Phaser.Math.Between(-20, 20), y + Phaser.Math.Between(-10, 10), 'coin').setDepth(140);
      this.tweens.add({
        targets: c,
        x: COIN_POS.x,
        y: COIN_POS.y,
        delay: i * 60,
        duration: 500,
        ease: 'Cubic.in',
        onComplete: () => c.destroy(),
      });
    }
    this.time.delayedCall(500 + n * 60, () => this.tweens.add({ targets: this.coinText, scale: 1.15, duration: 90, yoyo: true }));
  }

  showDialog(title, body, okLabel, okEnabled, onOk) {
    const c = this.add.container(0, 0).setDepth(100);
    const close = () => c.destroy();
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x0b1d33, 0.45).setInteractive();
    dim.on('pointerdown', close);
    const box = panel(this, W / 2 - 180, H / 2 - 120, 360, 240, 0xffffff, 1, 20);
    const block = this.add.zone(W / 2, H / 2, 360, 240).setInteractive(); // taps on the box don't close it
    const t1 = txt(this, W / 2, H / 2 - 82, title, 22).setOrigin(0.5);
    const t2 = txt(this, W / 2, H / 2 - 20, body, 15, MUTED, false).setOrigin(0.5).setAlign('center');
    t2.setWordWrapWidth(320);
    const cancel = makeButton(this, W / 2 - 78, H / 2 + 68, 130, 46, 'Hủy', 0x8a96ad, close);
    const ok = makeButton(this, W / 2 + 78, H / 2 + 68, 130, 46, okLabel, 0x43a047, () => {
      close();
      onOk();
    }).setEnabled(okEnabled);
    c.add([dim, box, block, t1, t2, cancel, ok]);
  }

  save() {
    saveState(this.s);
  }

  update(time, delta) {
    const dt = delta / 1000;
    for (const cl of this.clouds) {
      cl.x += cl.speed * dt;
      if (cl.x > W + 90) {
        cl.x = -90;
        cl.y += Phaser.Math.Between(-20, 20);
      }
    }
    this.updatePlots(Date.now());
  }
}
