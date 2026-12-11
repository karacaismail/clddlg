/**
 * Konfeti yağmuru. Parçalar kalp ve yıldız çeşitleridir, irili ufaklıdır.
 * Tuval kartın arkasındadır. Konfeti kartı kapatmaz, kartın çevresinde görünür.
 * Parçalar ekranın kenarlarından içeri doğru gelir.
 * Bu dosya iki formda da aynıdır.
 */
import confetti from "canvas-confetti";

export interface Shower {
  /** Yanlardan ve alt köşelerden içeri doğru atış. `power` parça miktarıdır. */
  edges(power: number): void;
  /** Üst kenardan aşağı yağmur. */
  rain(power: number): void;
  /** Kenarlardan sırayla patlayan havai fişek. */
  fireworks(durationMs: number): void;
}

const EMOJI = ["💖", "💕", "💗", "💘", "❤️", "⭐", "🌟", "✨", "💫"];
const SIZES = [0.6, 1, 1.5, 2.2];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function shower(colors: string[], heartPath: string, starPath: string): Shower {
  const canvas = document.createElement("canvas");
  canvas.className = "fx-under";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  // İşçi kapalıdır. Sayfa kuralı blob işçisine izin vermez.
  const fire = confetti.create(canvas, { resize: true, useWorker: false });
  const shapes = [
    confetti.shapeFromPath({ path: heartPath }),
    confetti.shapeFromPath({ path: starPath }),
    ...EMOJI.map((text) => confetti.shapeFromText({ text, scalar: 2 })),
  ];
  /** Aynı yönden dört boyda parça atar. */
  const shot = (count: number, opts: confetti.Options) => {
    for (const scalar of SIZES)
      void fire({
        particleCount: Math.max(1, Math.round(count / SIZES.length)),
        shapes,
        colors,
        scalar,
        ticks: 260,
        gravity: rand(0.6, 1),
        drift: rand(-0.4, 0.4),
        ...opts,
      });
  };
  const edges = (power: number) => {
    const n = 24 * power;
    const y = rand(0.35, 0.8);
    shot(n, { origin: { x: -0.05, y }, angle: rand(30, 55), spread: 45, startVelocity: rand(40, 55) });
    shot(n, { origin: { x: 1.05, y }, angle: rand(125, 150), spread: 45, startVelocity: rand(40, 55) });
    if (power >= 2) {
      shot(n / 2, { origin: { x: 0.1, y: 1.05 }, angle: 70, spread: 40, startVelocity: 55 });
      shot(n / 2, { origin: { x: 0.9, y: 1.05 }, angle: 110, spread: 40, startVelocity: 55 });
    }
  };
  const rain = (power: number) => {
    for (let i = 0; i < 3; i++)
      shot(20 * power, { origin: { x: rand(0.05, 0.95), y: -0.1 }, angle: 270, spread: 80, startVelocity: 18 });
  };
  const fireworks = (durationMs: number) => {
    const end = performance.now() + durationMs;
    const tick = () => {
      edges(2);
      rain(1);
      if (performance.now() < end) setTimeout(tick, 450);
    };
    tick();
  };
  return { edges, rain, fireworks };
}
