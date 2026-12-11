/**
 * rewards.ts
 * Formun ödül kuralı. Ödül yalnız cevap sayısına bakar.
 * Ödül cevabın ne olduğuna bakmaz. Böylece ödül kişiyi bir cevaba yöneltmez.
 * Ödül rol sonucunu değiştirmez.
 */

export interface Badge { readonly at: number; readonly name: string; readonly text: string }

/** Rozetler. `at` değeri, rozetin kaçıncı cevapta kazanıldığını gösterir. */
export const BADGES: readonly Badge[] = [
  { at: 1, name: 'İlk yıldız', text: 'İlk soruyu cevapladınız.' },
  { at: 10, name: 'Uslu başlangıç', text: '10 soruyu cevapladınız.' },
  { at: 20, name: 'Söz dinleyen', text: '20 soruyu cevapladınız.' },
  { at: 30, name: 'Sabırlı', text: '30 soruyu cevapladınız.' },
  { at: 45, name: 'Çok çalışkan', text: '45 soruyu cevapladınız.' },
];

/** Formu bitiren herkes bu rozeti alır. */
export const FINISH_BADGE: Badge = { at: 0, name: 'Bitiş kurdelesi', text: 'Formu bitirdiniz.' };

const PRAISE: readonly string[] = [
  'Aferin.',
  'Çok güzel gidiyorsunuz.',
  'Bir yıldız daha kazandınız.',
  'Böyle devam edin.',
  'Yöneticiniz sizinle gurur duyuyor.',
];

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
}

export function rewards(answeredCount: number, finished = false): Rewards {
  const stars = Math.max(0, Math.floor(answeredCount));
  const earned = BADGES.filter((b) => stars >= b.at);
  const rest = stars % ROW;
  return {
    stars,
    rowFilled: stars > 0 && rest === 0 ? ROW : rest,
    badges: finished ? [...earned, FINISH_BADGE] : earned,
    newBadge: BADGES.find((b) => b.at === stars) ?? null,
    praise: stars > 0 ? PRAISE[(stars - 1) % PRAISE.length]! : null,
  };
}
