export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const INK = '#23324d';
export const MUTED = '#5b6b88';

export function txt(scene, x, y, str, size = 16, color = INK, bold = true) {
  return scene.add.text(x, y, str, {
    fontFamily: FONT,
    fontSize: `${size}px`,
    fontStyle: bold ? 'bold' : 'normal',
    color,
    resolution: 2,
  });
}

export function panel(scene, x, y, w, h, color = 0xffffff, alpha = 0.97, radius = 16) {
  const g = scene.add.graphics();
  g.fillStyle(0x0b2545, 0.12);
  g.fillRoundedRect(x, y + 4, w, h, radius);
  g.fillStyle(color, alpha);
  g.fillRoundedRect(x, y, w, h, radius);
  return g;
}

export function makeButton(scene, x, y, w, h, label, color, onClick, size = 18) {
  const c = scene.add.container(x, y);
  const bg = scene.add.graphics();
  const draw = (col) => {
    bg.clear();
    bg.fillStyle(0x0b2545, 0.18);
    bg.fillRoundedRect(-w / 2, -h / 2 + 3, w, h, 12);
    bg.fillStyle(col, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
  };
  draw(color);
  const t = txt(scene, 0, 0, label, size, '#ffffff').setOrigin(0.5);
  c.add([bg, t]);
  c.setSize(w, h).setInteractive({ useHandCursor: true });
  c.enabled = true;
  c.on('pointerdown', () => {
    if (!c.enabled) return;
    scene.tweens.add({ targets: c, scale: 0.94, duration: 60, yoyo: true });
    onClick();
  });
  c.setEnabled = (v) => {
    c.enabled = v;
    draw(v ? color : 0xa3adbf);
    return c;
  };
  c.setLabel = (s) => {
    t.setText(s);
    return c;
  };
  return c;
}

export function beep(scene, freq, dur, type = 'sine', vol = 0.05) {
  const ctx = scene.sound && scene.sound.context;
  if (!ctx) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  } catch {
    /* ignore */
  }
}

export function vibrate(ms) {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch {
    /* ignore */
  }
}
