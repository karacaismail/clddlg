/**
 * Oyun efektleri. Bu dosya ayrı iner ve yalnız hareket isteyen cihazda yüklenir.
 * Efektler süstür. Ekran okuyucu efektleri duymaz. Form efektsiz de aynı çalışır.
 * Efektler cevabın değerini bilmez. Yalnız ilerleme olayını alır.
 *
 * Kütüphaneler:
 * - anime.js zaman çizelgelerini ve sıralı animasyonları oynatır.
 * - canvas-confetti konfeti ve havai fişek atar.
 * - ZzFX oyun seslerini üretir.
 * - tsParticles arka plan yıldızlarını çizer. Bu parça ayrı dosyadır.
 *
 * Renkler formun kendi oyun paletinden gelir: nane, lila, şeftali ve tereyağı sarısı.
 */
import { animate, cleanInlineStyles, createTimeline, cubicBezier, stagger } from 'animejs';
import confetti from 'canvas-confetti';
import { FX_EVENT, type FxEvent } from './events.ts';
import { fanfare, play, soundToggle } from './sound.ts';

// Hareket tokenları CSS dosyasından okunur. Eğri ve süre tek yerden gelir.
const root = getComputedStyle(document.documentElement);
const [x1 = 0.65, y1 = 0, x2 = 0.35, y2 = 1] = root.getPropertyValue('--motion-ease').match(/[\d.]+/g)?.map(Number) ?? [];
const ease = cubicBezier(x1, y1, x2, y2);
const base = Number.parseFloat(root.getPropertyValue('--motion-duration')) || 200;
const ms = (factor: number) => Math.round(base * factor);
const colors = ['--color-fx-1', '--color-fx-2', '--color-fx-3', '--color-fx-4', '--color-accent'].map((v) => root.getPropertyValue(v).trim());

const CSS = `
#root{position:relative;z-index:1}
body{padding-bottom:4.5rem}
.screen,.badge-new{animation:none!important}
.fx-layer{position:fixed;inset:0;pointer-events:none;z-index:50;overflow:hidden}
.fx-layer canvas{position:absolute;inset:0;width:100%;height:100%}
.fx-float{position:absolute;left:0;top:0;padding:.25rem .75rem;border-radius:var(--radius-pill);background:var(--color-fx-1);
 color:var(--color-fx-ink);font-weight:600;font-size:var(--text-md);white-space:nowrap;box-shadow:var(--shadow-raised)}
.fx-banner{position:absolute;left:0;right:0;top:36%;display:grid;justify-items:center;gap:.25rem;padding:1rem;
 background:linear-gradient(90deg,transparent,var(--color-fx-2) 15%,var(--color-fx-3) 50%,var(--color-fx-4) 85%,transparent);
 color:var(--color-fx-ink);text-align:center;box-shadow:var(--shadow-raised)}
.fx-banner b{font-size:var(--text-lg);line-height:1.1}
.fx-banner span{font-size:var(--text-sm);font-weight:600;letter-spacing:.08em}
.fx-level{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:.5rem;text-align:center;
 background:radial-gradient(circle,color-mix(in srgb,var(--color-fx-2) 55%,transparent),transparent 70%)}
.fx-level b{display:flex;flex-wrap:wrap;justify-content:center;font-size:var(--text-xl);line-height:1.1;color:var(--color-ink)}
.fx-level b i{display:inline-block;font-style:normal;white-space:pre}
.fx-level b i:nth-child(4n+1){color:var(--color-fx-1)}
.fx-level b i:nth-child(4n+2){color:var(--color-fx-2)}
.fx-level b i:nth-child(4n+3){color:var(--color-fx-3)}
.fx-level span{padding:.25rem 1rem;border-radius:var(--radius-pill);background:var(--color-fx-4);color:var(--color-fx-ink);
 font-size:var(--text-lg);font-weight:600}
.fx-combo{position:absolute;right:1rem;top:4.5rem;padding:.375rem 1rem;border-radius:var(--radius-pill);background:var(--color-fx-3);
 color:var(--color-fx-ink);font-weight:600;font-size:var(--text-md);box-shadow:var(--shadow-raised)}
.fx-sound{position:fixed;right:max(1rem,env(safe-area-inset-right));bottom:max(1rem,env(safe-area-inset-bottom));z-index:60;
 min-height:var(--hit-min);padding:.5rem 1rem;border:0;border-radius:var(--radius-pill);background:var(--color-surface);
 color:var(--color-ink);font:inherit;font-size:var(--text-sm);font-weight:600;box-shadow:var(--shadow-raised)}
.fx-sound[aria-pressed="true"]{background:var(--color-fx-1);color:var(--color-fx-ink)}
.bar-fill{background-image:linear-gradient(90deg,var(--color-fx-1),var(--color-fx-2),var(--color-fx-3),var(--color-fx-4));
 background-size:200% 100%;animation:fx-flow 3s var(--motion-ease) infinite alternate}
@keyframes fx-flow{to{background-position:100% 0}}
.stars .icon:not(.stars-empty){color:var(--color-fx-4)}
.icon-hero{animation:fx-bob 2.4s var(--motion-ease) infinite alternate}
@keyframes fx-bob{to{transform:translateY(-4px) rotate(-5deg)}}
`;

const style = document.createElement('style');
style.textContent = CSS;
document.head.append(style);
const layer = document.createElement('div');
layer.className = 'fx-layer';
layer.setAttribute('aria-hidden', 'true');
const canvas = document.createElement('canvas');
layer.append(canvas);
document.body.append(layer, soundToggle());
// Kendi tuvalimizi kullanırız. Böylece konfeti ayrı bir işçi dosyası açmaz.
const boom = confetti.create(canvas, { resize: true, useWorker: false });

type Point = { x: number; y: number };
const center = (sel: string): Point | null => {
  const r = document.querySelector(sel)?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
};
const origin = (p: Point) => ({ x: p.x / innerWidth, y: p.y / innerHeight });

/** Animasyon biter, satır içi stiller temizlenir. Düğmelerin kendi stili bozulmaz. */
function tween(sel: string, params: Parameters<typeof animate>[1]) {
  const found = [...document.querySelectorAll(sel)];
  if (found.length) animate(found, { ease, ...params, onComplete: (a) => cleanInlineStyles(a) });
}

/** Geçici yazı. İş bitince silinir. */
function overlay(cls: string, ...lines: string[]): HTMLElement {
  const e = document.createElement('div');
  e.className = cls;
  for (const [i, t] of lines.entries()) {
    const line = document.createElement(i ? 'span' : 'b');
    line.textContent = t;
    e.append(line);
  }
  layer.append(e);
  return e;
}

/** Başlığı harflere böler. Yazı süstür ve ekran okuyucudan gizlidir. */
function letters(e: HTMLElement): HTMLElement[] {
  const b = e.querySelector('b');
  if (!b) return [];
  const chars = [...(b.textContent ?? '')].map((c) => Object.assign(document.createElement('i'), { textContent: c }));
  b.replaceChildren(...chars);
  return chars;
}

/** Yeni soru kartı gibi gelir. Önce kart, sonra yazı, sonra düğmeler. */
function deal(from: 'left' | 'below'): void {
  const left = from === 'left';
  tween('.screen', { x: [left ? -innerWidth * 0.5 : 0, 0], y: [left ? 0 : 36, 0], rotate: [left ? -8 : -3, 0], scale: [0.9, 1], opacity: [0, 1], duration: ms(2.4) });
  tween('.screen .title, .screen .hint', { x: [-14, 0], opacity: [0, 1], delay: stagger(ms(0.4), { start: ms(0.8) }), duration: ms(2) });
  tween('.screen .opt', { y: [18, 0], scale: [0.92, 1], opacity: [0, 1], delay: stagger(ms(0.3), { start: ms(1.1) }), duration: ms(2) });
}

/** Düğmelerden yıldız satırına uçan yıldızlar ve yükselen puan yazısı. */
function reward(e: FxEvent): void {
  const from = center('.options') ?? { x: innerWidth / 2, y: innerHeight / 2 };
  const to = center('.stars') ?? { x: from.x, y: 0 };
  boom({ particleCount: 18, spread: 70, startVelocity: 30, scalar: 0.8, shapes: ['star'], colors, origin: origin(from), ticks: 90 });
  const tier = e.streak >= 10 ? 3 : e.streak >= 5 ? 2 : 1;
  const xp = overlay('fx-float', `+${10 * tier} XP${tier > 1 ? ` ×${tier}` : ''}`);
  animate(xp, { x: [from.x - 50, to.x - 50], y: [from.y, to.y], scale: [0.6, 1.25, 1], opacity: [0, 1, 0], duration: ms(5), ease, onComplete: () => xp.remove() });
  setTimeout(() => {
    tween('.stars .icon:not(.stars-empty)', { scale: [1, 1.5, 1], rotate: [0, 25, 0], delay: stagger(ms(0.12), { from: 'last' }), duration: ms(2.4) });
    tween('.bar', { scaleY: [1, 1.8, 1], duration: ms(2) });
  }, ms(2.4));
  play('star');
}

function combo(n: number): void {
  const c = overlay('fx-combo', `Seri ×${n}!`);
  createTimeline({ onComplete: () => c.remove() })
    .add(c, { scale: [0.2, 1.3], rotate: [-20, 6], opacity: [0, 1], duration: ms(2), ease })
    .add(c, { scale: 1, rotate: 0, duration: ms(1.2), ease })
    .add(c, { y: -24, opacity: 0, duration: ms(2), ease }, `+=${ms(4)}`);
  boom({ particleCount: 30, angle: 220, spread: 50, origin: origin({ x: innerWidth - 60, y: 90 }), colors, scalar: 0.7 });
  play('combo');
}

function levelUp(e: FxEvent): void {
  const o = overlay('fx-level', 'SEVİYE ATLADINIZ!', e.text);
  createTimeline({ onComplete: () => o.remove() })
    .add(o, { opacity: [0, 1], duration: ms(1), ease })
    .add(letters(o), { y: [-60, 0], rotate: [-25, 0], opacity: [0, 1], scale: [2, 1], delay: stagger(ms(0.15)), duration: ms(2.4), ease })
    .add(o.querySelector('span') ?? o, { scale: [0, 1.2, 1], opacity: [0, 1], duration: ms(2), ease }, '-=100')
    .add(o, { opacity: 0, scale: 1.1, duration: ms(2), ease }, `+=${ms(5)}`);
  const sides = () => {
    boom({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors });
    boom({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors });
  };
  sides();
  setTimeout(sides, ms(2.5));
  tween('.form', { x: [0, -10, 9, -7, 5, -3, 0], duration: ms(3) });
  play('level');
}

function banner(title: string, sub: string): void {
  const o = overlay('fx-banner', title, sub);
  createTimeline({ onComplete: () => o.remove() })
    .add(o, { x: ['-110%', '0%'], skewX: [-14, 0], opacity: [0, 1], duration: ms(2.2), ease })
    .add(o.children[0] ?? o, { scale: [0.6, 1.15, 1], duration: ms(1.8), ease }, '-=120')
    .add(o, { x: '110%', skewX: 14, opacity: 0, duration: ms(2.2), ease }, `+=${ms(4.5)}`);
  boom({ particleCount: 40, spread: 100, startVelocity: 28, origin: { x: 0.5, y: 0.4 }, colors, shapes: ['star', 'circle'], scalar: 0.9 });
  play('world');
}

/** Bitiş: kupa düşer, sayılar sayar, rozetler döner, havai fişekler patlar. */
function finale(): void {
  const end = performance.now() + 3200;
  const fireworks = () => {
    boom({ particleCount: 70, spread: 360, startVelocity: 30, ticks: 80, colors, origin: { x: Math.random() * 0.8 + 0.1, y: Math.random() * 0.4 + 0.1 } });
    if (performance.now() < end) setTimeout(fireworks, 380);
  };
  fireworks();
  createTimeline()
    .add('.finish-trophy', { y: [-160, 0], rotate: [-40, 0], scale: [0.3, 1.25, 1], duration: ms(5), ease })
    .add('.finish-title', { scale: [0.5, 1.1, 1], opacity: [0, 1], duration: ms(2.4), ease }, '-=200')
    .add('.finish-tile', { y: [30, 0], rotateX: [-90, 0], opacity: [0, 1], delay: stagger(ms(0.8)), duration: ms(2.4), ease })
    .add('.badges .badge', { scale: [0, 1.15, 1], rotate: [-20, 0], opacity: [0, 1], delay: stagger(ms(0.5)), duration: ms(2.2), ease }, '-=150');
  for (const el of document.querySelectorAll<HTMLElement>('[data-count]')) {
    const counter = { v: 0 };
    animate(counter, {
      v: Number(el.dataset.count),
      duration: ms(7),
      delay: ms(4),
      ease,
      onUpdate: () => {
        el.textContent = `${Math.round(counter.v)}`;
      },
    });
  }
  setTimeout(() => tween('.finish-trophy', { rotate: [0, -12, 12, -6, 0], scale: [1, 1.1, 1], duration: ms(4), loop: 2 }), ms(9));
  fanfare();
}

const STREAKS = new Set([3, 5, 10, 15, 20, 30, 40, 50]);

document.addEventListener(FX_EVENT, (event) => {
  const e = (event as CustomEvent<FxEvent>).detail;
  if (e.kind === 'finish') return finale();
  if (e.kind === 'back') {
    deal('left');
    return play('back');
  }
  deal('below');
  if (e.kind === 'stage') return banner(e.text, e.sub ?? '');
  reward(e);
  if (e.kind === 'world') banner(e.text, e.sub ?? '');
  if (e.kind === 'level') levelUp(e);
  if (STREAKS.has(e.streak)) combo(e.streak);
});

// Güçlü cihazda arka plan yıldızları da iner. Bilgi yoksa inmez.
if ((navigator.hardwareConcurrency ?? 0) >= 4) void import('./background.ts').catch(() => undefined);
