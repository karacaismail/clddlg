/**
 * Arka plan: yavaşça yükselen kalp ve yıldız çeşitleri. Parçalar irili ufaklıdır.
 * Bu dosya en ağır parçadır. Yalnız en az 4 çekirdekli cihazda iner.
 * Renkler formun kendi palet tokenlarından gelir.
 */
import { tsParticles } from "@tsparticles/engine";
import { loadSlim } from "@tsparticles/slim";

const PALETTE = ["--color-fx-1", "--color-fx-2", "--color-fx-3", "--color-fx-4"];
const EMOJI = ["💖", "💕", "💗", "💘", "💞", "🌟", "⭐", "✨", "💫"];

const css = getComputedStyle(document.documentElement);

await loadSlim(tsParticles);
await tsParticles.load({
  id: "fx-bg",
  options: {
    fullScreen: { enable: true, zIndex: 0 },
    background: { color: { value: "transparent" } },
    style: { pointerEvents: "none" },
    fpsLimit: 30,
    pauseOnBlur: true,
    pauseOnOutsideViewport: true,
    detectRetina: true,
    particles: {
      number: { value: 80, density: { enable: true } },
      paint: {
        fill: {
          enable: true,
          color: { value: PALETTE.map((name) => css.getPropertyValue(name).trim()) },
        },
      },
      shape: {
        type: ["star", "emoji", "emoji"],
        options: { emoji: { value: EMOJI }, star: { sides: 5 } },
      },
      opacity: {
        value: { min: 0.15, max: 0.6 },
        animation: { enable: true, speed: 0.5, sync: false },
      },
      size: { value: { min: 3, max: 14 } },
      rotate: {
        value: { min: 0, max: 360 },
        animation: { enable: true, speed: 2, sync: false },
      },
      move: {
        enable: true,
        direction: "top",
        speed: { min: 0.2, max: 1 },
        outModes: "out",
      },
    },
  },
});
