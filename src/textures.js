// All art is generated at runtime, so the game needs no image files.

const diamond = (cx, cy, hw, hh) => [
  { x: cx, y: cy - hh },
  { x: cx + hw, y: cy },
  { x: cx, y: cy + hh },
  { x: cx - hw, y: cy },
];

export function makeTextures(scene) {
  if (scene.textures.exists('block')) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });

  // Island block: 72x36 diamond top + 18px earth sides
  g.fillStyle(0x8a5a3b).fillPoints([{ x: 0, y: 18 }, { x: 36, y: 36 }, { x: 36, y: 54 }, { x: 0, y: 36 }], true);
  g.fillStyle(0x6e4630).fillPoints([{ x: 36, y: 36 }, { x: 72, y: 18 }, { x: 72, y: 36 }, { x: 36, y: 54 }], true);
  g.fillStyle(0x5fb34a).fillPoints([{ x: 0, y: 18 }, { x: 36, y: 36 }, { x: 36, y: 41 }, { x: 0, y: 23 }], true);
  g.fillStyle(0x4c9a3b).fillPoints([{ x: 36, y: 36 }, { x: 72, y: 18 }, { x: 72, y: 23 }, { x: 36, y: 41 }], true);
  g.fillStyle(0x7ccf5a).fillPoints(diamond(36, 18, 36, 18), true);
  g.fillStyle(0x9b6a43).fillPoints(diamond(36, 18, 27, 13.5), true);
  // furrows
  const L = { x: 9, y: 18 }, T = { x: 36, y: 4.5 }, R = { x: 63, y: 18 }, B = { x: 36, y: 31.5 };
  g.lineStyle(2, 0x82553a, 1);
  for (const t of [0.25, 0.5, 0.75]) {
    const a = { x: L.x + (B.x - L.x) * t, y: L.y + (B.y - L.y) * t };
    const b = { x: T.x + (R.x - T.x) * t, y: T.y + (R.y - T.y) * t };
    g.lineBetween(a.x + 4, a.y - 2, b.x - 4, b.y + 2);
  }
  g.generateTexture('block', 72, 54);

  // Buyable ghost tile with a plus sign
  g.clear();
  g.fillStyle(0xffffff, 0.2).fillPoints(diamond(36, 18, 35, 17.5), true);
  g.lineStyle(2, 0xffffff, 0.8).strokePoints(diamond(36, 18, 35, 17.5), true, true);
  g.lineStyle(3, 0xffffff, 0.95);
  g.lineBetween(29, 18, 43, 18);
  g.lineBetween(36, 12, 36, 24);
  g.generateTexture('ghost', 72, 36);

  // Sprouts
  g.clear();
  g.lineStyle(2, 0x3f8f2f).lineBetween(12, 23, 12, 14);
  g.fillStyle(0x6fd05a).fillEllipse(8, 13, 9, 5).fillEllipse(16, 13, 9, 5);
  g.generateTexture('sprout0', 24, 24);

  g.clear();
  g.lineStyle(3, 0x3f8f2f).lineBetween(16, 35, 16, 12);
  g.fillStyle(0x5cc24a).fillEllipse(9, 24, 13, 7).fillEllipse(23, 24, 13, 7);
  g.fillStyle(0x6fd05a).fillEllipse(10, 15, 11, 6).fillEllipse(22, 15, 11, 6).fillEllipse(16, 8, 7, 11);
  g.generateTexture('sprout1', 32, 36);

  // Carrot
  g.clear();
  g.fillStyle(0x4fb33c).fillTriangle(12, 10, 15, 0, 18, 10).fillTriangle(16, 10, 20, -1, 22, 10).fillTriangle(20, 10, 26, 2, 25, 11);
  g.fillStyle(0xff8c2a).fillEllipse(18, 12, 20, 8).fillTriangle(8, 12, 28, 12, 18, 35);
  g.lineStyle(2, 0xd96b12).lineBetween(13, 18, 17, 18).lineBetween(19, 24, 22, 24).lineBetween(15, 28, 18, 28);
  g.generateTexture('icon_carrot', 36, 36);

  // Wheat
  g.clear();
  g.lineStyle(2, 0xc79a2e);
  const tips = [{ x: 9, y: 5 }, { x: 18, y: 2 }, { x: 27, y: 5 }];
  tips.forEach((p) => g.lineBetween(18, 35, p.x, p.y));
  g.fillStyle(0xf2c94c);
  tips.forEach((p) => {
    for (const t of [0.12, 0.3, 0.48]) {
      g.fillEllipse(p.x + (18 - p.x) * t, p.y + (35 - p.y) * t, 7, 10);
    }
  });
  g.fillStyle(0xa0522d).fillRect(13, 25, 10, 4);
  g.generateTexture('icon_wheat', 36, 36);

  // Strawberry
  g.clear();
  g.fillStyle(0xff4d6d).fillCircle(18, 18, 11).fillTriangle(7.5, 21, 28.5, 21, 18, 34);
  g.fillStyle(0xffe08a);
  [[13, 15], [20, 13], [24, 19], [16, 22], [21, 26], [12, 21], [18, 30]].forEach(([x, y]) => g.fillCircle(x, y, 1.3));
  g.fillStyle(0x3fa535).fillEllipse(18, 8, 18, 6).fillTriangle(10, 8, 14, 13, 17, 8).fillTriangle(19, 8, 22, 13, 26, 8);
  g.fillRect(17, 1, 2, 7);
  g.generateTexture('icon_strawberry', 36, 36);

  // Pumpkin
  g.clear();
  g.fillStyle(0xd9741a).fillEllipse(11, 22, 15, 21).fillEllipse(25, 22, 15, 21);
  g.fillStyle(0xff9f1c).fillEllipse(18, 22, 15, 23);
  g.lineStyle(1.5, 0xc4650f).lineBetween(14, 14, 14, 30).lineBetween(22, 14, 22, 30);
  g.fillStyle(0x7a4a24).fillRect(16, 5, 4, 8);
  g.fillStyle(0x4fb33c).fillEllipse(25, 8, 10, 5);
  g.generateTexture('icon_pumpkin', 36, 36);

  // Coin
  g.clear();
  g.fillStyle(0xe0a21b).fillCircle(12, 12, 11);
  g.fillStyle(0xffd34d).fillCircle(12, 11, 9);
  g.fillStyle(0xfff0a8).fillRoundedRect(10, 6, 4, 10, 2);
  g.generateTexture('coin', 24, 24);

  // Cloud
  g.clear();
  g.fillStyle(0xffffff);
  [[32, 44, 22], [60, 34, 28], [92, 42, 22], [76, 50, 18], [46, 52, 18], [108, 50, 14]].forEach(([x, y, r]) => g.fillCircle(x, y, r));
  g.generateTexture('cloud', 128, 72);

  // Pen block: same shape as 'block' but grass with straw instead of soil
  g.clear();
  g.fillStyle(0x8a5a3b).fillPoints([{ x: 0, y: 18 }, { x: 36, y: 36 }, { x: 36, y: 54 }, { x: 0, y: 36 }], true);
  g.fillStyle(0x6e4630).fillPoints([{ x: 36, y: 36 }, { x: 72, y: 18 }, { x: 72, y: 36 }, { x: 36, y: 54 }], true);
  g.fillStyle(0x5fb34a).fillPoints([{ x: 0, y: 18 }, { x: 36, y: 36 }, { x: 36, y: 41 }, { x: 0, y: 23 }], true);
  g.fillStyle(0x4c9a3b).fillPoints([{ x: 36, y: 36 }, { x: 72, y: 18 }, { x: 72, y: 23 }, { x: 36, y: 41 }], true);
  g.fillStyle(0x8fdc6a).fillPoints(diamond(36, 18, 36, 18), true);
  g.fillStyle(0xe8cf7a).fillPoints(diamond(36, 20, 20, 9), true);
  g.lineStyle(1.5, 0xc9a94e);
  [[24, 18, 32, 16], [36, 23, 44, 21], [30, 22, 34, 25], [40, 17, 46, 19]].forEach(([a, b, c, d]) => g.lineBetween(a, b, c, d));
  g.generateTexture('block_pen', 72, 54);

  // Fence along the two back edges; tile centre maps to (36, 31)
  g.clear();
  const fL = { x: 2, y: 30 }, fT = { x: 36, y: 13 }, fR = { x: 70, y: 30 };
  const posts = [fL, { x: 19, y: 21.5 }, fT, { x: 53, y: 21.5 }, fR];
  g.lineStyle(3, 0x9c6b3f);
  g.lineBetween(fL.x, fL.y - 6, fT.x, fT.y - 6).lineBetween(fT.x, fT.y - 6, fR.x, fR.y - 6);
  g.lineStyle(2, 0xb7834f);
  g.lineBetween(fL.x, fL.y - 11, fT.x, fT.y - 11).lineBetween(fT.x, fT.y - 11, fR.x, fR.y - 11);
  g.lineStyle(3.5, 0x7d5230);
  posts.forEach((p) => g.lineBetween(p.x, p.y, p.x, p.y - 13));
  g.generateTexture('fence', 72, 40);

  // Speech bubble for animal status
  g.clear();
  g.fillStyle(0x1d2b45, 0.15).fillRoundedRect(1, 2, 34, 28, 10);
  g.fillStyle(0xffffff).fillRoundedRect(0, 0, 34, 28, 10).fillTriangle(12, 27, 22, 27, 17, 34);
  g.generateTexture('bubble', 36, 36);

  // Chicken
  g.clear();
  g.lineStyle(2, 0xf0a028).lineBetween(16, 32, 15, 38).lineBetween(23, 32, 24, 38);
  g.fillStyle(0xf2f2f2).fillTriangle(4, 14, 10, 24, 4, 28);
  g.fillStyle(0xffffff).fillEllipse(19, 25, 26, 19);
  g.fillStyle(0xe9e9e9).fillEllipse(17, 26, 12, 8);
  g.fillStyle(0xffffff).fillCircle(28, 14, 8);
  g.fillStyle(0xff4d4d).fillCircle(26, 6, 3).fillCircle(30, 6.5, 3).fillCircle(29, 21, 2.5);
  g.fillStyle(0xffb020).fillTriangle(35, 12, 40, 15, 35, 17);
  g.fillStyle(0x1d2b45).fillCircle(31, 12.5, 1.6);
  g.generateTexture('animal_chicken', 42, 40);

  // Cow
  g.clear();
  g.fillStyle(0x3b3b3b).fillRect(11, 30, 5, 9).fillRect(32, 30, 5, 9);
  g.fillStyle(0xffffff).fillEllipse(23, 24, 34, 20);
  g.fillStyle(0x2f2f2f).fillEllipse(16, 21, 10, 8).fillEllipse(28, 28, 8, 6).fillEllipse(30, 18, 6, 5);
  g.fillStyle(0xd9c3a5).fillTriangle(37, 7, 39, 1, 41, 8).fillTriangle(45, 8, 47, 1, 49, 8);
  g.fillStyle(0xffffff).fillEllipse(43, 15, 15, 15);
  g.fillStyle(0x2f2f2f).fillEllipse(37, 11, 6, 4).fillEllipse(49, 11, 6, 4);
  g.fillStyle(0xffb3b3).fillEllipse(43, 21, 13, 8);
  g.fillStyle(0x1d2b45).fillCircle(40, 14, 1.5).fillCircle(46, 14, 1.5);
  g.fillStyle(0x2f2f2f).fillTriangle(6, 18, 4, 28, 8, 26);
  g.generateTexture('animal_cow', 52, 40);

  // Sheep
  g.clear();
  g.fillStyle(0x3b3b3b).fillRect(12, 29, 4, 10).fillRect(27, 29, 4, 10);
  g.fillStyle(0xf6f3ea);
  [[10, 22, 8], [18, 16, 9], [27, 17, 8], [14, 28, 7], [24, 27, 8], [32, 24, 6]].forEach(([x, y, r]) => g.fillCircle(x, y, r));
  g.fillStyle(0x4a4a4a).fillEllipse(37, 19, 12, 14);
  g.fillStyle(0xf6f3ea).fillCircle(36, 11, 4);
  g.fillStyle(0xffffff).fillCircle(35, 18, 1.8).fillCircle(40, 18, 1.8);
  g.fillStyle(0x1d2b45).fillCircle(35.5, 18, 0.9).fillCircle(40.5, 18, 0.9);
  g.generateTexture('animal_sheep', 46, 40);

  // Egg
  g.clear();
  g.fillStyle(0xf3e3c3).fillEllipse(18, 20, 22, 28);
  g.fillStyle(0xfff6e4).fillEllipse(14, 14, 7, 10);
  g.generateTexture('icon_egg', 36, 36);

  // Milk bottle
  g.clear();
  g.fillStyle(0x4a90e2).fillRoundedRect(13, 2, 10, 6, 2);
  g.fillStyle(0xf7fbff).fillRect(14, 8, 8, 6).fillRoundedRect(9, 12, 18, 22, 5);
  g.lineStyle(1.5, 0xc9d8ea).strokeRoundedRect(9, 12, 18, 22, 5);
  g.fillStyle(0x4a90e2).fillRect(9, 20, 18, 7);
  g.generateTexture('icon_milk', 36, 36);

  // Wool ball
  g.clear();
  g.fillStyle(0xf28cb8).fillCircle(18, 18, 13);
  g.lineStyle(2, 0xc9568a);
  g.beginPath(); g.arc(18, 18, 9, 3.4, 5.9); g.strokePath();
  g.beginPath(); g.arc(18, 18, 5, 0.3, 2.8); g.strokePath();
  g.lineBetween(10, 26, 26, 10);
  g.lineStyle(2.5, 0xf28cb8).lineBetween(27, 27, 34, 33);
  g.fillStyle(0xffd6e8).fillEllipse(13, 12, 6, 4);
  g.generateTexture('icon_wool', 36, 36);

  // Small red badge
  g.clear();
  g.fillStyle(0xffffff).fillCircle(9, 9, 9);
  g.fillStyle(0xff4757).fillCircle(9, 9, 7);
  g.generateTexture('badge', 18, 18);

  g.destroy();
}
