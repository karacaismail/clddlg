/**
 * Oyun sesleri. ZzFX sesleri kodla üretir. Ses dosyası inmez.
 * Ses kapalı başlar. Kişi sağ alttaki düğmeyle sesi açar.
 */
import { ZZFX, zzfx } from "zzfx";

type Params = (number | undefined)[];
const SOUNDS = {
  star: [1.1, , 1675, , 0.06, 0.24, 1, 1.82, , , 837, 0.06],
  swipe: [0.5, 0.2, 180, , 0.04, 0.12, 4, , -12, , , , , 0.4],
  back: [0.7, , 320, , 0.05, 0.14, 2, , -24],
  combo: [1, , 880, 0.01, 0.08, 0.2, 1, 1.6, , , 440, 0.05, 0.04],
  world: [1, , 523, 0.04, 0.16, 0.3, 1, 1.4, , , 262, 0.1],
  level: [
    1.4,
    ,
    392,
    0.02,
    0.28,
    0.5,
    ,
    1.5,
    ,
    ,
    196,
    0.08,
    0.1,
    ,
    ,
    ,
    ,
    0.8,
    0.2,
  ],
} satisfies Record<string, Params>;
export type Sound = keyof typeof SOUNDS;

let on = false;

export function play(name: Sound): void {
  if (on) zzfx(...SOUNDS[name]);
}

/** Bitiş müziği: dört notalık yükselen dizi. */
export function fanfare(): void {
  if (!on) return;
  for (const [i, f] of [523, 659, 784, 1047].entries())
    setTimeout(() => zzfx(...[1, , f, 0.02, 0.18, 0.35, 1, 1.4]), i * 140);
}

/** Ses düğmesi. Formun dışında durur. Ekran yenilenince kaybolmaz. */
export function soundToggle(): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "fx-sound";
  const sync = () => {
    b.textContent = on ? "♪ Ses açık" : "♪ Ses kapalı";
    b.setAttribute("aria-pressed", String(on));
  };
  b.addEventListener("click", () => {
    on = !on;
    void ZZFX.audioContext.resume();
    sync();
    play("combo");
  });
  sync();
  return b;
}
