/**
 * detect.ts
 * Rol formunun karar motoru. Sürüm 2.
 *
 * MOTOR NE YAPAR?
 * Motor 19 konuyu ölçer. Her konunun 3 cümlesi vardır. Kişi her cümleye "Evet" ya da "Hayır" der.
 * Bir konuda en az 2 "Evet" varsa o konu "belirgin" sayılır.
 * Motor belirgin konulardan rol adaylarını çıkarır. Aynı cevaplar her zaman aynı sonucu verir.
 *
 * SÜRÜM 1'E GÖRE NE DEĞİŞTİ? (Gelen eleştirilerden alınan kararlar)
 *  1. Her konu 3 cümleyle ölçülür. Tek cümleyle rol verilmez.
 *     Dayanak: kısa alt ölçeklerin tutarlılığı düşüktür (Markey ve Markey 2009).
 *  2. Veren ve alan yönler ayrı ölçülür. Kişi tek dala kapatılmaz.
 *     Dayanak: SMCL her etkinliği iki yönden sorar (Weierstall ve Giebel 2016).
 *     Örnek: kişi hem "Submissive" hem "Top" çıkabilir.
 *  3. Sonuç üç katmanlıdır: taban, tarz ve etkinlik. Katmanlar birbiriyle yarışmaz.
 *  4. Bir rol için bütün şartlar ayrı ayrı sağlanmalıdır. Yüksek bir konu eksik konuyu kapatmaz.
 *  5. "Şu konu düşük olmalı" şartı yoktur. Örnek: emir almayı seven kişi karşı gelmeyi de sevebilir.
 *  6. Hiçbir konu belirgin değilse rol çıkmaz. Motor varsayılan rol atamaz.
 *  7. Listede karşılığı olmayan istekler ayrı adla gösterilir. Örnek: zorlanmayı seven kişi "Masochist" notu alır.
 *     Böylece kişi yanlış role itilmez.
 *  8. Motor her aday için "gerçekte de ister misiniz" diye sorar. Hayal ile gerçek ayrı tutulur.
 *     Dayanak: SMCL ilgiyi ve deneyimi ayrı sorar.
 *  9. Sonuç, her adayın hangi cevaplardan çıktığını gösterir.
 * 10. Motor ana rol belli olunca "Bu sizi en çok neden çeker?" diye sorar.
 *     Dayanak: AMORE aynı davranışın arkasındaki güdüleri ayırır (Hill ve Preston 1996).
 *     Bu cevap rolü değiştirmez. Cevap yalnız sonuç ekranında gösterilir.
 *
 * CODEX ÇALIŞMASINDAN ALINANLAR
 * 11. Birleşik rollerde motor "bu istekleri aynı ilişkide birlikte ister misiniz" diye sorar.
 *     Bu roller "Slave", "Daddy Dom" ve "Switch" adlarıdır. Kişi "Hayır" derse ad aday olmaz.
 * 12. "little girl" için kararı bırakma şartı kalktı. Kollanma ve küçük olma isteği yeter.
 * 13. Tam mod vardır. Tam modda motor hiçbir cümleyi atlamaz. Bu mod araştırma içindir.
 * 14. Her konunun dayandığı kaynak VEC_SOURCE tablosunda yazılıdır.
 *
 * KISA YOL NASIL ÇALIŞIR? (olay, koşul, iş)
 *  - Olay: kişi bir cevap verir.
 *  - Koşul: motor hangi konuların sonucu hâlâ değiştirebileceğine bakar.
 *  - İş: motor yalnız gerekli soruyu sorar.
 *  İki kural soru sayısını azaltır:
 *   a) Bir konuda 2 "Evet" ya da 2 "Hayır" toplanınca üçüncü cümle sorulmaz. Sonuç değişemez.
 *   b) Bir rolün ön şartı düşmüşse o rolün konusu hiç sorulmaz.
 *      Örnek: kişi kararı bırakmak istemiyorsa "emir alma" konusu sorulmaz.
 *  detect.check.ts dosyası kısa yolu tam formla karşılaştırır.
 *
 * SINIRLAR
 *  - Cümleler özgün taslaktır. Hiçbir ölçekten çevrilmedi.
 *  - "En az 2 Evet" eşiği bir deneme ayarıdır. Gerçek kişilerle sınanmadı.
 *  - Bu sürümde konu başına 3 ikili cevap vardır. Güçlü bir ölçek için bu veri hâlâ azdır.
 *  - Kaynakları Codex 11 Aralık 2026 Cuma günü denetledi. Ayrıntı KAYNAKLAR.md dosyasındadır.
 *    Bu dosyayı yazan ajan kaynakları kendisi yeniden açmadı.
 */

export type Role =
  | 'Top' | 'Dominant' | 'Sadist' | 'Brat Tamer' | 'Daddy Dom'
  | 'Bottom' | 'Submissive' | 'Obedient' | 'Slave' | 'Brat' | 'little girl' | 'Rope Bunny' | 'Degradee';

/** Hedef listede olmayan ama yanlış atamayı önleyen adlar. */
export type BufferRole = 'Switch' | 'Masochist' | 'Rigger' | 'Degrader' | 'Master / Owner' | 'Caregiver';

export type Layer = 'base' | 'style' | 'activity';

/** AMORE'dan esinlenen dört güdü: güç, bakım, rahatlama ve yakınlık. */
export type Motive = 'power' | 'care' | 'relief' | 'closeness';

export type Vec =
  | 'giveAuth' | 'recAuth' | 'giveAct' | 'recAct'
  | 'taming' | 'careGive' | 'paternal' | 'ownGive'
  | 'instruction' | 'belonging' | 'defiance' | 'careRec' | 'ageRole'
  | 'painGive' | 'bondageGive' | 'humGive'
  | 'painRec' | 'bondageRec' | 'humRec';

export type Answers = Readonly<Record<string, number>>;

export interface Option { readonly value: number; readonly label: string }

export interface Question {
  readonly id: string;
  /** 'scale' sorusu Evet ve Hayır ile cevaplanır. 'choice' sorusunda kişi bir cümle seçer. */
  readonly kind: 'scale' | 'choice';
  readonly text: string;
  readonly hint: string;
  readonly options: readonly Option[];
}

export interface Evidence { readonly id: string; readonly text: string; readonly answer: string }

export interface Candidate {
  readonly role: Role;
  readonly layer: Layer;
  /** Bu adayı çıkaran konular. */
  readonly axes: readonly Vec[];
  /** 'fantasy' değeri, kişinin bunu yalnız hayal ettiğini gösterir. */
  readonly plane: 'real' | 'fantasy' | 'unknown';
  readonly evidence: readonly Evidence[];
}

export interface AxisReport {
  /** 'skipped' değeri, konunun ön şart düştüğü için sorulmadığını gösterir. */
  readonly status: 'yes' | 'no' | 'skipped';
  readonly yes: number;
  readonly asked: number;
}

export interface Result {
  /** Tek ana rol. Hiçbir konu belirgin değilse null olur. */
  readonly primary: Role | null;
  /** Birden çok aday varsa ana rolü kişi kendisi seçer. */
  readonly decidedByChoice: boolean;
  readonly candidates: readonly Candidate[];
  readonly buffers: readonly { readonly role: BufferRole; readonly axes: readonly Vec[] }[];
  readonly axes: Readonly<Record<Vec, AxisReport>>;
  /** Kişinin 1 kez "Evet" dediği ama belirgin olmayan konular. */
  readonly partial: readonly Vec[];
  /** Kişinin seçtiği güdü. Ana rol yoksa null olur. Güdü rolü değiştirmez. */
  readonly motive: { readonly key: Motive; readonly label: string } | null;
  readonly straightLine: boolean;
  readonly reliable: boolean;
  readonly answeredCount: number;
}

export type Step =
  | { readonly type: 'question'; readonly question: Question; readonly answeredCount: number; readonly remainingMax: number }
  | { readonly type: 'result'; readonly result: Result };

// ---------------------------------------------------------------------------
// Metinler
// ---------------------------------------------------------------------------

export const ROLE_TEXT: Readonly<Record<Role, string>> = {
  Top: 'İşi kendi elimle uygulamayı tercih ederim.',
  Dominant: 'Kuralları koymayı ve yönetmeyi tercih ederim.',
  Sadist: 'Ekibimi, kabul ettikleri kadar zorlamayı tercih ederim.',
  'Brat Tamer': 'Yaramazlık yapan çalışanı yola getirmeyi tercih ederim.',
  'Daddy Dom': 'Ekibimi yönetirim, kollarım ve şımartırım.',
  Bottom: 'İşin bana uygulanmasını tercih ederim.',
  Submissive: 'Yönetilmeyi tercih ederim.',
  Obedient: 'Emir almayı tercih ederim.',
  Slave: 'Kendimi mesai dışında da yöneticime bağlı sayarım.',
  Brat: 'Yaramazlık yaparım.',
  'little girl': 'Yöneticim tarafından kollanmak ve şımartılmak isterim.',
  'Rope Bunny': 'Sıkı biçimde kısıtlanmayı tercih ederim.',
  Degradee: 'Sert biçimde eleştirilmeyi tercih ederim.',
};

export const BUFFER_TEXT: Readonly<Record<BufferRole, string>> = {
  Switch: 'Bazen yönetmeyi, bazen yönetilmeyi tercih ederim.',
  Masochist: 'Kabul ettiğim kadar zorlanmayı tercih ederim.',
  Rigger: 'Çalışanımı sıkı biçimde kısıtlamayı tercih ederim.',
  Degrader: 'Sert biçimde eleştirmeyi tercih ederim.',
  'Master / Owner': 'Çalışanımın mesai dışında da bana bağlı olmasını isterim.',
  Caregiver: 'Ekibimi yönetirim ve kollarım. Koruyucu büyük rolünü istemem.',
};

export const VEC_TEXT: Readonly<Record<Vec, string>> = {
  giveAuth: 'Kural koyma',
  recAuth: 'Kararı bırakma',
  giveAct: 'İşi uygulama',
  recAct: 'İşin uygulandığı kişi olma',
  taming: 'Yaramazlığı yola getirme',
  careGive: 'Kollama',
  paternal: 'Koruyucu büyük olma',
  ownGive: 'Mesai dışında da yönetme',
  instruction: 'Emir alma',
  belonging: 'Mesai dışında da bağlı olma',
  defiance: 'Yaramazlık yapma',
  careRec: 'Kollanma',
  ageRole: 'Ekibin küçüğü olma',
  painGive: 'Zorlama',
  bondageGive: 'Kısıtlama',
  humGive: 'Sert eleştirme',
  painRec: 'Zorlanma',
  bondageRec: 'Kısıtlanma',
  humRec: 'Sert eleştirilme',
};

const GIVE_ROLES: ReadonlySet<Role> = new Set<Role>(['Top', 'Dominant', 'Sadist', 'Brat Tamer', 'Daddy Dom']);
const MOTIVE_KEYS: readonly Motive[] = ['power', 'care', 'relief', 'closeness'];

/** Güdü seçenekleri. Metin, ana rolün veren ya da alan tarafta olmasına göre değişir. */
const MOTIVE_LABEL: Readonly<Record<'give' | 'receive', Readonly<Record<Motive, string>>>> = {
  give: {
    power: 'Kendimi güçlü hissederim.',
    care: 'Karşımdaki kişiye iyi bakmış olurum.',
    relief: 'Kafam boşalır ve rahatlarım.',
    closeness: 'Karşımdaki kişiye yakın hissederim.',
  },
  receive: {
    power: 'Yöneticimin gücünü hissederim.',
    care: 'Bana iyi bakıldığını hissederim.',
    relief: 'Kafam boşalır ve rahatlarım.',
    closeness: 'Yöneticime yakın hissederim.',
  },
};

/** Her konunun fikir kaynağı. Kaynak, cümlenin geçerli olduğunu göstermez. */
export const VEC_SOURCE: Readonly<Record<Vec, readonly string[]>> = {
  giveAuth: ['AMORE'], recAuth: ['AMORE'], giveAct: ['SMCL'], recAct: ['SMCL'],
  taming: ['taslak'], careGive: ['AMORE'], paternal: ['taslak'], ownGive: ['taslak'],
  instruction: ['taslak'], belonging: ['taslak'], defiance: ['taslak'], careRec: ['AMORE'], ageRole: ['taslak'],
  painGive: ['SMCL'], bondageGive: ['SMCL'], humGive: ['SMCL'],
  painRec: ['SMCL'], bondageRec: ['SMCL'], humRec: ['SMCL'],
};

type JointKey = 'Slave' | 'Daddy Dom' | 'Switch';

/** Birleşim onayı. Kişi iki ya da üç isteği aynı ilişkide birlikte istemelidir. */
const JOINT: Readonly<Record<JointKey, { readonly text: string; readonly hint: string }>> = {
  Slave: {
    text: 'İki isteğiniz var: kararı yöneticinize bırakmak ve mesai dışında da ona bağlı olmak.',
    hint: 'Bu ikisini aynı ilişkide birlikte ister misiniz?',
  },
  'Daddy Dom': {
    text: 'Üç isteğiniz var: yönetmek, kollamak ve koruyucu büyük olmak.',
    hint: 'Bu üçünü aynı ilişkide birlikte ister misiniz?',
  },
  Switch: {
    text: 'İki isteğiniz var: kuralları koymak ve kuralları yöneticinize bırakmak.',
    hint: 'Farklı zamanlarda bu ikisi arasında geçmek ister misiniz?',
  },
};
const JOINT_KEYS = Object.keys(JOINT) as JointKey[];

const YES_NO: readonly Option[] = [
  { value: 1, label: 'Evet' },
  { value: 0, label: 'Hayır' },
];

interface Gate {
  readonly id: string;
  readonly text: string;
  readonly labels: readonly string[];
  readonly vecs: readonly [Vec, Vec];
  /** Her seçeneğin iki konuya yazdığı ilk cevap. */
  readonly sets: readonly (readonly [number, number])[];
}

const GATES: readonly Gate[] = [
  {
    id: 'gate:auth',
    text: 'İşte kuralları kim koysun?',
    labels: ['Kuralları ben koyayım.', 'Kuralları yöneticim koysun.', 'Kural olmasın.'],
    vecs: ['giveAuth', 'recAuth'],
    sets: [[1, 0], [0, 1], [0, 0]],
  },
  {
    id: 'gate:act',
    text: 'İşi kim uygulasın?',
    labels: ['İşi ben uygulayayım.', 'İş bana uygulansın.', 'İkisi de olsun.'],
    vecs: ['giveAct', 'recAct'],
    sets: [[1, 0], [0, 1], [1, 1]],
  },
];

interface Item { readonly n: 1 | 2 | 3; readonly text: string; readonly reverse?: true }

/**
 * Cümle havuzu. Taban konuların 1. cevabı kapı sorusundan gelir.
 * `reverse` cümlesinde "Evet" cevabı konuya karşı sayılır.
 */
const ITEMS: Readonly<Record<Vec, readonly Item[]>> = {
  giveAuth: [
    { n: 2, text: 'Toplantıdan önce planı ben yapmak isterim.' },
    { n: 3, text: 'İşi başkası uygularken de son sözü ben söylemek isterim.' },
  ],
  recAuth: [
    { n: 2, text: 'Sıradaki adımı yöneticimin söylemesini isterim.' },
    { n: 3, text: 'İşi ben uygularken de kararı yöneticime bırakmak isterim.' },
  ],
  giveAct: [
    { n: 2, text: 'Planı başkası yapsa da işi kendi elimle yapmak isterim.' },
    { n: 3, text: 'Kararları birlikte alsak da uygulayan kişi olmak isterim.' },
  ],
  recAct: [
    { n: 2, text: 'Planı ben yapsam da işin bana uygulanmasını isterim.' },
    { n: 3, text: 'Kararları birlikte alsak da işin uygulandığı kişi olmak isterim.' },
  ],
  taming: [
    { n: 1, text: 'Yaramazlık yapan çalışanı yola getirmek hoşuma gider.' },
    { n: 2, text: 'Çalışanım hemen “peki” derse iş bana sıkıcı gelir.' },
    { n: 3, text: 'Çalışanım bana şakayla karşı gelince keyif alırım.' },
  ],
  careGive: [
    { n: 1, text: 'Ekibimi kollamak ve korumak isterim.' },
    { n: 2, text: 'Ekibimin kendi başının çaresine bakmasını isterim.', reverse: true },
    { n: 3, text: 'Çalışanımı şımartmak hoşuma gider.' },
  ],
  paternal: [
    { n: 1, text: 'Çalışanımın beni koruyucu bir büyük gibi görmesini isterim.' },
    { n: 2, text: 'Çalışanıma bir büyüğü gibi yol göstermek isterim.' },
    { n: 3, text: 'Çalışanım yanımda çocuksu davranınca bundan hoşlanırım.' },
  ],
  ownGive: [
    { n: 1, text: 'Sözümün mesai dışında da geçmesini isterim.' },
    { n: 2, text: 'Çalışanımın kendini bana ait saymasını isterim.' },
    { n: 3, text: 'Çalışanımın bütün kararlarını bana bırakmasını isterim.' },
  ],
  instruction: [
    { n: 1, text: 'Emir almayı tercih ederim.' },
    { n: 2, text: 'Açık emir almak beni rahatsız eder.', reverse: true },
    { n: 3, text: 'Ne yapacağımı bilsem de yöneticimin emir vermesini isterim.' },
  ],
  belonging: [
    { n: 1, text: 'Yöneticimin sözünün mesai dışında da geçmesini isterim.' },
    { n: 2, text: 'Mesai bitince yöneticimle bağımın bitmesini isterim.', reverse: true },
    { n: 3, text: 'Kendimi yöneticime ait saymak isterim.' },
  ],
  defiance: [
    { n: 1, text: 'Yöneticim “yap” deyince önce “yapmam” demek hoşuma gider.' },
    { n: 2, text: 'Yöneticime şakayla karşı gelmeyi severim.' },
    { n: 3, text: 'Yaramazlık yapınca yöneticimin beni yola getirmesini isterim.' },
  ],
  careRec: [
    { n: 1, text: 'Yöneticim tarafından kollanmak ve korunmak isterim.' },
    { n: 2, text: 'Yöneticim tarafından şımartılmak isterim.' },
    { n: 3, text: 'Zor bir günde yöneticimin benimle ilgilenmesini isterim.' },
  ],
  ageRole: [
    { n: 1, text: 'Yöneticimin yanında çocuksu ve oyuncu davranmak isterim.' },
    { n: 2, text: 'Kendimi ekibin küçüğü gibi hissetmek isterim.' },
    { n: 3, text: 'Yöneticimin bana küçük biri gibi davranmasını isterim.' },
  ],
  painGive: [
    { n: 1, text: 'Ekibimi, kabul ettikleri kadar zorlamayı tercih ederim.' },
    { n: 2, text: 'Çalışanım isterse onu sınırına kadar zorlamak hoşuma gider.' },
    { n: 3, text: 'Kendi isteyen çalışanın zorlandığını görmek bana keyif verir.' },
  ],
  bondageGive: [
    { n: 1, text: 'Çalışanımın hareket alanını sıkı biçimde kısıtlamayı tercih ederim.' },
    { n: 2, text: 'Kendi isteyen çalışanın elini kolunu bağlamak hoşuma gider.' },
    { n: 3, text: 'Kararı başkası verse de kısıtlayan kişi olmak isterim.' },
  ],
  humGive: [
    { n: 1, text: 'Kendi isteyen çalışanı sert sözle eleştirmeyi tercih ederim.' },
    { n: 2, text: 'Önceden anlaştıysak çalışanımı küçük düşürmek hoşuma gider.' },
    { n: 3, text: 'Kendi isteyen çalışana tepeden bakmak hoşuma gider.' },
  ],
  painRec: [
    { n: 1, text: 'Kabul ettiğim kadar zorlanmayı tercih ederim.' },
    { n: 2, text: 'Sınırıma kadar zorlanmak hoşuma gider.' },
    { n: 3, text: 'Zor ve acı veren iş bana keyif verir.' },
  ],
  bondageRec: [
    { n: 1, text: 'Hareket alanımın sıkı biçimde kısıtlanmasını tercih ederim.' },
    { n: 2, text: 'Elimin kolumun bağlı kalması hoşuma gider.' },
    { n: 3, text: 'Kararları ben alsam da kısıtlanan kişi olmak isterim.' },
  ],
  humRec: [
    { n: 1, text: 'Yöneticimin beni sert sözle eleştirmesini tercih ederim.' },
    { n: 2, text: 'Önceden anlaştıysak küçük düşürülmek hoşuma gider.' },
    { n: 3, text: 'Yöneticimin bana tepeden bakması hoşuma gider.' },
  ],
};

const VECS = Object.keys(ITEMS) as Vec[];

/** Bir konunun sorulması için bu konulardan en az biri belirgin olmalıdır. */
const NEEDS: Readonly<Partial<Record<Vec, readonly Vec[]>>> = {
  taming: ['giveAuth'],
  careGive: ['giveAuth'],
  paternal: ['careGive'],
  ownGive: ['giveAuth'],
  instruction: ['recAuth'],
  belonging: ['recAuth'],
  defiance: ['recAuth'],
  careRec: ['recAuth', 'recAct'],
  ageRole: ['careRec'],
  painGive: ['giveAct'],
  bondageGive: ['giveAct'],
  humGive: ['giveAuth', 'giveAct'],
  painRec: ['recAct'],
  bondageRec: ['recAct'],
  humRec: ['recAuth', 'recAct'],
};

interface Rule { readonly layer: Layer; readonly all: readonly Vec[]; readonly any?: readonly Vec[] }

/** Karar matrisi. `all` içindeki her konu belirgin olmalıdır. `any` içinden biri yeter. */
export const RULES: Readonly<Record<Role, Rule>> = {
  Dominant: { layer: 'base', all: ['giveAuth'] },
  Submissive: { layer: 'base', all: ['recAuth'] },
  Top: { layer: 'base', all: ['giveAct'] },
  Bottom: { layer: 'base', all: ['recAct'] },
  'Brat Tamer': { layer: 'style', all: ['giveAuth', 'taming'] },
  'Daddy Dom': { layer: 'style', all: ['giveAuth', 'careGive', 'paternal'] },
  Obedient: { layer: 'style', all: ['recAuth', 'instruction'] },
  Slave: { layer: 'style', all: ['recAuth', 'belonging'] },
  Brat: { layer: 'style', all: ['recAuth', 'defiance'] },
  'little girl': { layer: 'style', all: ['careRec', 'ageRole'] },
  Sadist: { layer: 'activity', all: ['giveAct', 'painGive'] },
  'Rope Bunny': { layer: 'activity', all: ['recAct', 'bondageRec'] },
  Degradee: { layer: 'activity', all: ['humRec'], any: ['recAuth', 'recAct'] },
};

const BUFFER_RULES: Readonly<Record<BufferRole, Rule>> = {
  Switch: { layer: 'base', all: ['giveAuth', 'recAuth'] },
  'Master / Owner': { layer: 'style', all: ['giveAuth', 'ownGive'] },
  Caregiver: { layer: 'style', all: ['giveAuth', 'careGive'] },
  Masochist: { layer: 'activity', all: ['recAct', 'painRec'] },
  Rigger: { layer: 'activity', all: ['giveAct', 'bondageGive'] },
  Degrader: { layer: 'activity', all: ['humGive'], any: ['giveAuth', 'giveAct'] },
};

/** Adayların ekranda ve seçim sorusunda görünme sırası. */
const ROLE_ORDER: readonly Role[] = [
  'Slave', 'little girl', 'Obedient', 'Brat', 'Daddy Dom', 'Brat Tamer',
  'Degradee', 'Rope Bunny', 'Sadist',
  'Submissive', 'Dominant', 'Bottom', 'Top',
];

export const THRESHOLDS = {
  /** Bir konu en az bu kadar "Evet" ile belirgin sayılır. */
  yesNeeded: 2,
  itemsPerAxis: 3,
  /** Kişi en az bu kadar cümleye hep aynı cevabı verdiyse sonuç güvenilmez sayılır. */
  straightLineMin: 8,
} as const;

/** Test ve simülasyon için cümle kimlikleri. */
export const ITEM_IDS = {
  all: VECS.flatMap((v) => ITEMS[v].map((i) => `${v}${i.n}`)),
  reverse: new Set(VECS.flatMap((v) => ITEMS[v].filter((i) => i.reverse).map((i) => `${v}${i.n}`))),
} as const;

// ---------------------------------------------------------------------------
// Hesap
// ---------------------------------------------------------------------------

/** Bir konunun 3 cevabı. Cevap 1 ise konudan yana, 0 ise konuya karşıdır. */
function slots(v: Vec, a: Answers): (number | undefined)[] {
  const out: (number | undefined)[] = [undefined, undefined, undefined];
  for (const g of GATES) {
    const k = g.vecs.indexOf(v);
    const picked = a[g.id];
    if (k >= 0 && picked !== undefined) out[0] = g.sets[picked]?.[k];
  }
  for (const item of ITEMS[v]) {
    const raw = a[`${v}${item.n}`];
    if (raw !== undefined) out[item.n - 1] = item.reverse ? 1 - raw : raw;
  }
  return out;
}

type Verdict = 'yes' | 'no' | 'open';

function tally(v: Vec, a: Answers): { yes: number; no: number; asked: number; verdict: Verdict } {
  const s = slots(v, a);
  const yes = s.filter((x) => x === 1).length;
  const no = s.filter((x) => x === 0).length;
  const verdict: Verdict = yes >= THRESHOLDS.yesNeeded ? 'yes' : no > THRESHOLDS.itemsPerAxis - THRESHOLDS.yesNeeded ? 'no' : 'open';
  return { yes, no, asked: yes + no, verdict };
}

/** Konu sorulabilir mi? 'wait' değeri, ön şartın henüz belli olmadığını gösterir. */
function access(v: Vec, a: Answers): 'go' | 'blocked' | 'wait' {
  const needs = NEEDS[v];
  if (!needs) return 'go';
  const states = needs.map((n) => resolved(n, a));
  if (states.includes('yes')) return 'go';
  return states.every((s) => s === 'no') ? 'blocked' : 'wait';
}

/** Konunun son hükmü. Ön şartı düşen konu 'no' sayılır. */
function resolved(v: Vec, a: Answers): Verdict {
  const acc = access(v, a);
  if (acc === 'blocked') return 'no';
  if (acc === 'wait') return 'open';
  return tally(v, a).verdict;
}

function matches(rule: Rule, a: Answers): boolean {
  return rule.all.every((v) => resolved(v, a) === 'yes') && (!rule.any || rule.any.some((v) => resolved(v, a) === 'yes'));
}

function ruledOut(rule: Rule, a: Answers): boolean {
  return rule.all.some((v) => resolved(v, a) === 'no') || (!!rule.any && rule.any.every((v) => resolved(v, a) === 'no'));
}

/** Tohumla karıştırma. Aynı tohum aynı sırayı verir. */
function shuffled<T>(list: readonly T[], seed: number): T[] {
  const out = [...list];
  let x = (seed | 0) || 0x9e3779b9;
  for (let i = out.length - 1; i > 0; i--) {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    const j = (x >>> 0) % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function evidenceFor(axes: readonly Vec[], a: Answers): Evidence[] {
  const out: Evidence[] = [];
  for (const v of axes) {
    for (const g of GATES) {
      const picked = a[g.id];
      if (g.vecs.includes(v) && picked !== undefined && !out.some((e) => e.id === g.id)) {
        out.push({ id: g.id, text: g.text, answer: g.labels[picked] ?? '' });
      }
    }
    for (const item of ITEMS[v]) {
      const raw = a[`${v}${item.n}`];
      if (raw !== undefined) out.push({ id: `${v}${item.n}`, text: item.text, answer: raw === 1 ? 'Evet' : 'Hayır' });
    }
  }
  return out;
}

const ITEM_HINT = 'Bu cümle size uyuyor mu?';

/**
 * Motorun tek karar işlevi. Cevapları alır. Sıradaki soruyu ya da sonucu verir.
 * İşlev gizli durum tutmaz.
 */
export function step(input: Answers, seed = 0, opts: { readonly full?: boolean } = {}): Step {
  const a = input;
  const full = opts.full === true;
  const answeredCount = Object.keys(a).length;

  // Kalan en çok soru sayısı. Bu sayı bir üst sınırdır.
  const remaining = (): number => {
    let n = GATES.filter((g) => a[g.id] === undefined).length;
    for (const v of VECS) {
      if (!full && (access(v, a) === 'blocked' || tally(v, a).verdict !== 'open')) continue;
      n += ITEMS[v].filter((i) => a[`${v}${i.n}`] === undefined).length;
    }
    for (const r of ROLE_ORDER) {
      if (RULES[r].layer !== 'base' && !ruledOut(RULES[r], a) && a[`plane:${r}`] === undefined) n++;
    }
    for (const k of JOINT_KEYS) {
      const rule = k === 'Switch' ? BUFFER_RULES.Switch : RULES[k];
      if (!ruledOut(rule, a) && a[`joint:${k}`] === undefined) n++;
    }
    return n + 2;
  };
  const ask = (question: Question): Step => ({ type: 'question', question, answeredCount, remainingMax: remaining() });

  // 1. Kapı soruları. Dört taban konunun ilk cevabını verirler.
  for (const g of GATES) {
    if (a[g.id] === undefined) {
      return ask({ id: g.id, kind: 'choice', text: g.text, hint: 'Yalnız birini seçin.', options: g.labels.map((label, value) => ({ value, label })) });
    }
  }

  // 2. Konu cümleleri. Sıra tohumla karışır. Böylece aynı konunun cümleleri yan yana gelmez.
  const order = shuffled(VECS, seed);
  for (const n of [1, 2, 3] as const) {
    for (const v of order) {
      if (!full && (access(v, a) !== 'go' || tally(v, a).verdict !== 'open')) continue;
      const item = ITEMS[v].find((i) => i.n === n);
      if (item && a[`${v}${n}`] === undefined) {
        return ask({ id: `${v}${n}`, kind: 'scale', text: item.text, hint: ITEM_HINT, options: YES_NO });
      }
    }
  }

  // 3. Birleşim onayı. Motor birleşik adın şartları sağlanınca bir kez sorar.
  for (const k of JOINT_KEYS) {
    const rule = k === 'Switch' ? BUFFER_RULES.Switch : RULES[k];
    if (matches(rule, a) && a[`joint:${k}`] === undefined) {
      return ask({ id: `joint:${k}`, kind: 'scale', text: JOINT[k].text, hint: JOINT[k].hint, options: YES_NO });
    }
  }
  const jointOk = (k: string): boolean => !(k in JOINT) || a[`joint:${k}`] === 1;

  // Adaylar. Her şartı ayrı ayrı sağlayan rol aday olur.
  const matched = ROLE_ORDER.filter((r) => matches(RULES[r], a) && jointOk(r));
  const specific = matched.filter((r) => RULES[r].layer !== 'base');

  // 4. Hayal mi, gerçek mi? Motor her özel aday için bir kez sorar.
  for (const r of specific) {
    if (a[`plane:${r}`] === undefined) {
      return ask({
        id: `plane:${r}`,
        kind: 'scale',
        text: `Cevaplarınız şu cümleye uyuyor: “${ROLE_TEXT[r]}”`,
        hint: 'Bunu gerçek hayatta da ister misiniz?',
        options: YES_NO,
      });
    }
  }

  // 5. Ana rol. Özel aday varsa ana rol özel adaylardan seçilir. Birden çok aday varsa kişi seçer.
  const pool = specific.length > 0 ? specific : matched;
  let primary: Role | null = pool[0] ?? null;
  let decidedByChoice = false;
  if (pool.length > 1) {
    const id = `pick:${[...pool].sort().join('|')}`;
    const picked = a[id];
    if (picked === undefined) {
      return ask({
        id,
        kind: 'choice',
        text: 'Hangi cümle size en çok uyar?',
        hint: 'Yalnız birini seçin.',
        options: pool.map((r, value) => ({ value, label: ROLE_TEXT[r] })),
      });
    }
    primary = pool[picked] ?? null;
    decidedByChoice = true;
  }

  // 6. Güdü. Motor ana rol varsa bir kez sorar. Cevap rolü değiştirmez.
  let motive: Result['motive'] = null;
  if (primary !== null) {
    const labels = MOTIVE_LABEL[GIVE_ROLES.has(primary) ? 'give' : 'receive'];
    const picked = a['motive'];
    if (picked === undefined) {
      return ask({
        id: 'motive',
        kind: 'choice',
        text: 'Bu sizi en çok neden çeker?',
        hint: `Şu cümleyi düşünün: “${ROLE_TEXT[primary]}” Yalnız birini seçin.`,
        options: MOTIVE_KEYS.map((key, value) => ({ value, label: labels[key] })),
      });
    }
    const key = MOTIVE_KEYS[picked];
    if (key) motive = { key, label: labels[key] };
  }

  // 7. Sonuç.
  const candidates: Candidate[] = matched.map((role) => {
    const rule = RULES[role];
    const axes = [...rule.all, ...(rule.any ?? []).filter((v) => resolved(v, a) === 'yes')];
    const p = a[`plane:${role}`];
    return { role, layer: rule.layer, axes, plane: p === undefined ? 'unknown' : p === 1 ? 'real' : 'fantasy', evidence: evidenceFor(axes, a) };
  });

  const buffers = (Object.keys(BUFFER_RULES) as BufferRole[])
    .filter((b) => matches(BUFFER_RULES[b], a) && jointOk(b))
    // Koruyucu büyük rolünü de isteyen kişi zaten "Daddy Dom" adayıdır.
    .filter((b) => b !== 'Caregiver' || !matched.includes('Daddy Dom'))
    .map((role) => ({ role, axes: [...BUFFER_RULES[role].all, ...(BUFFER_RULES[role].any ?? []).filter((v) => resolved(v, a) === 'yes')] }));

  const axes = Object.fromEntries(
    VECS.map((v) => {
      const t = tally(v, a);
      const status = access(v, a) === 'blocked' ? 'skipped' : t.verdict === 'yes' ? 'yes' : 'no';
      return [v, { status, yes: t.yes, asked: t.asked } satisfies AxisReport];
    }),
  ) as Record<Vec, AxisReport>;

  const raw = ITEM_IDS.all.map((id) => a[id]).filter((x): x is number => x !== undefined);
  const straightLine = raw.length >= THRESHOLDS.straightLineMin && raw.every((x) => x === raw[0]);

  return {
    type: 'result',
    result: {
      primary,
      decidedByChoice,
      candidates,
      buffers,
      axes,
      partial: VECS.filter((v) => axes[v].status === 'no' && axes[v].yes > 0),
      motive,
      straightLine,
      reliable: !straightLine,
      answeredCount,
    },
  };
}

/** Ekranın kullandığı sınıf. Cevapları tutar, geri almayı sağlar. */
export class DetectEngine {
  private answers: Record<string, number>;
  private history: string[] = [];
  private readonly seed: number;
  private readonly full: boolean;

  constructor(initial?: Answers, seed = 0, full = false) {
    this.answers = { ...(initial ?? {}) };
    this.seed = seed;
    this.full = full;
  }

  current(): Step {
    return step(this.answers, this.seed, { full: this.full });
  }

  answer(id: string, value: number): Step {
    const now = this.current();
    if (now.type !== 'question' || now.question.id !== id) throw new Error(`Beklenmeyen soru: ${id}`);
    if (!now.question.options.some((o) => o.value === value)) throw new Error(`Geçersiz cevap: ${id}=${value}`);
    this.answers[id] = value;
    this.history.push(id);
    return this.current();
  }

  back(): Step {
    const last = this.history.pop();
    if (last !== undefined) delete this.answers[last];
    return this.current();
  }

  snapshot(): Answers {
    return { ...this.answers };
  }
}
