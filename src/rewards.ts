/**
 * rewards.ts
 * Formun ödül kuralı. Ödül yalnız cevap sayısına bakar.
 * Ödül cevabın ne olduğuna bakmaz. Böylece ödül kişiyi bir cevaba yöneltmez.
 * Ödül rol sonucunu değiştirmez.
 */

import type { IconName } from './icons.ts';

export interface Badge { readonly at: number; readonly name: string; readonly text: string; readonly icon: IconName }

/** Rozetler. `at` değeri, rozetin kaçıncı cevapta kazanıldığını gösterir. */
export const BADGES: readonly Badge[] = [
  { at: 1, name: 'İlk yıldız', text: 'İlk soruyu cevapladınız.', icon: 'star-fill' },
  { at: 10, name: 'Uslu başlangıç', text: '10 soruyu cevapladınız.', icon: 'heart-fill' },
  { at: 20, name: 'Söz dinleyen', text: '20 soruyu cevapladınız.', icon: 'seal-check' },
  { at: 30, name: 'Sabırlı', text: '30 soruyu cevapladınız.', icon: 'moon-stars' },
  { at: 45, name: 'Çok çalışkan', text: '45 soruyu cevapladınız.', icon: 'medal' },
];

/** Formu bitiren herkes bu rozeti alır. */
export const FINISH_BADGE: Badge = { at: 0, name: 'Bitiş kurdelesi', text: 'Formu bitirdiniz.', icon: 'certificate' };

const PRAISE: readonly string[] = [
  'Aferin.',
  'Çok güzel gidiyorsunuz.',
  'Bir yıldız daha kazandınız.',
  'Böyle devam edin.',
  'Yöneticiniz sizinle gurur duyuyor.',
];

/** Seviye adları. Kişi her 10 yıldızda bir seviye atlar. */
const LEVELS: readonly string[] = ['Minik adım', 'Uslu', 'Meraklı', 'Sabırlı', 'Parlayan', 'Yıldız'];

/** Bir satırdaki yıldız yuvası sayısı. */
export const ROW = 10;

export interface Rewards {
  /** Toplam yıldız. Her cevap bir yıldızdır. */
  readonly stars: number;
  /** Açık satırdaki dolu yıldız sayısı. 0 ile 10 arasındadır. */
  readonly rowFilled: number;
  readonly badges: readonly Badge[];
  /** Son cevapla kazanılan rozet. Yoksa null olur. */
  readonly newBadge: Badge | null;
  /** Övgü cümlesi. Henüz cevap yoksa null olur. */
  readonly praise: string | null;
  /** Seviye. İlk seviye 1'dir. */
  readonly level: { readonly n: number; readonly name: string };
  /** Sıradaki rozet ve kalan cevap sayısı. Rozet kalmadıysa null olur. */
  readonly next: { readonly name: string; readonly remaining: number } | null;
}

export function rewards(answeredCount: number, finished = false): Rewards {
  const stars = Math.max(0, Math.floor(answeredCount));
  const earned = BADGES.filter((b) => stars >= b.at);
  const rest = stars % ROW;
  const levelIndex = Math.min(Math.floor(stars / ROW), LEVELS.length - 1);
  const upcoming = BADGES.find((b) => b.at > stars);
  return {
    stars,
    rowFilled: stars > 0 && rest === 0 ? ROW : rest,
    badges: finished ? [...earned, FINISH_BADGE] : earned,
    newBadge: BADGES.find((b) => b.at === stars) ?? null,
    praise: stars > 0 ? PRAISE[(stars - 1) % PRAISE.length]! : null,
    level: { n: levelIndex + 1, name: LEVELS[levelIndex]! },
    next: upcoming ? { name: upcoming.name, remaining: upcoming.at - stars } : null,
  };
}
