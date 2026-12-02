import manifest from "./photos.generated.json";
import trainManifest from "./train.generated.json";
/**
 * ─────────────────────────────────────────────────────────────────────────
 *  EVERYTHING PERSONAL LIVES IN THIS FILE.
 *
 *  Search for "TODO(Poojan)" — every line marked with it is a placeholder or
 *  a draft written for you to replace with your own words, photos or dates.
 *  Nothing else in the codebase needs editing to personalise the site.
 * ─────────────────────────────────────────────────────────────────────────
 */

export const her = {
  name: "Kira",
  /** Tapping her name in the opening cycles through these (hidden easter egg). */
  nicknames: ["Kiru", "Kajukatli", "MINE", "Mommy"],
  /** 3 December 2004 → she turns 22 on 3 Dec 2026. */
  birthday: "2004-12-03",
  turning: 22,
};

/** Your name here is used everywhere: economics, letter signature, credits. */
export const me = {
  name: "Pinu",
  city: "Palanpur",
};

export const herCity = "Vapi";

/** The site stays locked behind a countdown until this moment (IST). */
export const unlockAt = "2026-12-03T00:00:00+05:30";



/* ── Photos ────────────────────────────────────────────────────────────────
 * You never list photos by hand. Put Kira's photos into the /photos folder
 * at the project root (next to package.json) and run `npm run dev`
 * (it prepares them automatically).
 *
 * A photo's number is its file name: photos/07.jpg is photo 7,
 * photos/41.jpeg is photo 41. Use these numbers below (exhibits, memories,
 * captions). Never put files into public/photos yourself.
 */
export type Photo = {
  /** the photo's number = its file name in /photos (07.jpg → 7) */
  n: number;
  thumb: string;
  md: string;
  full: string;
  w: number;
  h: number;
  color: string;
  caption: string;
};

/**
 * Optional captions by photo number (shown when a photo is opened full screen).
 * Anything not listed gets a caption from `defaultCaptions` below, in rotation.
 * TODO(Poojan): e.g. { 1: "first selfie", 41: "that Vapi evening" }
 */
const captions: Record<number, string> = {
  1: "My favourite kind of morning sunshine",
  2: "In aankhon mein kho jaana bhi sukoon hai",
  3: "Mari nani vandro, always adorable",
  4: "A little poetry in human form",
  5: "Itni simplicity mein itni khoobsurti!",
  6: "Tari same toh Navratri na rang pan fika pade",
  7: "Even your unposed moments are my favourites",
  8: "Yeh halki si smile uff meri jaan!",
  9: "Be cuties ek j frame ma",
  10: "Messy hair a smile worth a lifetime",
  11: "90s ki heroine mere dil ki queen",
  12: "Suraj dada pan tara fan chhe",
  13: "Some eyes deserve entire novels",
  14: "Nazar na lage meri favourite ladki ko",
  15: "Nanpan thi j attitude vah madam! 😂",
  16: "That little bindi my biggest weakness",
  17: "Khoobsurti ki bhi koi hadd hoti hai madam!",
  18: "Tari aa smile mate kai pan karu",
  19: "A thousand lights but you're my brightest",
  20: "Saree mein tum aur tum mein meri duniya",
  21: "Tari smile etle mara divas nu best notification ❤️",
  22: "cartoon banne ka talent free mein",
};


const defaultCaptions = [
  "cutie", "baddie", "pretty", "my love", "sunshine", "beautiful", "my girl",
  "queen", "angel", "sweetheart", "stunner", "darling", "mine", "kiru",
];

export const photos: Photo[] = manifest.map((m, i) => ({
  n: Number(m.id) || i + 1,
  thumb: m.thumb,
  md: m.md,
  full: m.full,
  w: m.w,
  h: m.h,
  color: m.color,
  caption: captions[Number(m.id) || i + 1] ?? defaultCaptions[i % defaultCaptions.length],
}));

/** Photo by its number (= its file name: photo(41) is photos/41.jpeg). */
export const photo = (n: number): Photo =>
  photos.find((p) => p.n === n) ?? photos[(n - 1 + photos.length) % photos.length];

/**
 * The photo train.
 *
 * Normally it uses its own photos, built from any folder on your computer by
 *   python scripts/train_photos.py "/path/to/folder"
 * (every unique photo in that folder and its sub-folders, cropped square with
 * the face centred). See README → "Photo train from a folder".
 *
 * Until you run that script, the train borrows `trainCarriages` photos,
 * picked evenly from the main /photos folder.
 */
export const trainCarriages = 22;

const trainCaptions: Record<string, string> = {
  1: "The sun was shining but clearly it had competition",  // 2026-11-29  1.jpeg
  2: "Even a teddy bear couldn't resist asking my cutie for a dance 🧸❤️",  // 2026-11-29  2.jpeg
  3: "That tiny bindi that subtle smile and there goes my ability to think straight ❤️",  // 2026-11-29  3.jpeg
  4: "Aakhi duniya green flag shodhe chhe ane mari toh green forest mali gyu 💚",  // 2026-11-29  4.jpeg
  5: "Laal rang toh bahanu chhe dil churavvani aadat toh pehlethi j chhe hein ne?",  // 2026-11-29  6.jpeg
  6: "Itna attitude? Madam aap pe achha lagta hein",  // 2026-11-29  8.jpeg
  7: "Phool toh ghana joya pan maru favourite phool toh aa j chhe 🌸",  // 2026-11-29  9.jpeg
  8: "Baarish se toh bach jaogi mere pyaar se kaise bachogi?",  // 2026-11-29  10.jpeg
  9: "Bhagwan pase su maangu jyare emni best blessing mari pase chhe? 🧿",  // 2026-11-29  11.jpeg
  10: "you fix your hair and I mess up my heartbeat",  // 2026-11-29  12.jpeg
  11: "The ocean is deep but have you measured my love for you? 🌊",  // 2026-11-29  13.jpeg
  12: "My strawberry-flavoured headache with unlimited sweetness 🍓",  // 2026-11-29  14.jpeg
  13: "Aa aankho ma khovai javanu pan ek alag j sukoon chhe",  // 2026-11-29  19.jpeg
  14: "Just a casual selfie for her a 15-minute staring session for me",  // 2026-11-29  20.jpeg
  15: "Meri favourite team Barcelona par meri favourite teammate tum",  // 2026-11-29  21.jpeg
  16: "Chashma pehru ke na pehru maru future toh tari sathe j dekhay chhe",  // 2026-11-29  22.jpeg
  17: "Who needs caffeine when my girlfriend already makes my heart race?",  // 2026-11-29  23.jpeg
  18: "Makeup skills under review cuteness already certified 😂",  // 2026-11-29  24.jpeg
  19: "Cake par candles eni pan wish mari aavi j rite hamesha mari sathe rahe",  // 2026-11-29  25.jpeg
  20: "Raat toh badha mate hati pan chand khali mara mate utaryo hato 🌙",  // 2026-11-29  28.jpeg
  21: "Nazar tumhari kahin aur aur meri duniya tum par atki hui hai",  // 2026-11-29  29.jpeg
  22: "Aam sharmaya na kar mane fari fari prem thai jay chhe ❤️",  // 2026-11-29  30.jpeg
  23: "If happiness had a sound it would be your laughter",  // 2026-11-29  31.jpeg
  24: "Zulfein sambhal rahi hai madam aur yahan mera dil out of control hai",  // 2026-11-29  34.jpeg
  25: "My favourite view without any sightseeing expenses",  // 2026-11-29  35.jpeg
  26: "Strawberry toh seasonal hai meri cutie saal bhar sweet hai 🍓",  // 2026-11-29  36.jpeg
  27: "If comfort were a person it would look exactly like you",  // 2026-11-29  37.jpeg
  28: "Chehro chupavathi sundarta ochhi nathi thai jati madam",  // 2026-11-29  38.jpeg
  29: "Even the wind is flirting with you now? Competition is getting serious",  // 2026-11-29  39.jpeg
  30: "Saadgi pan tane joine vicharti hase ke aatli sundar kevi rite?",  // 2026-11-29  40.jpeg
  31: "permanent owner of my heart",  // 2026-11-29  41.jpeg
  32: "Corporate look, strawberry software, cuteness unlimited",  // 2026-11-29  42.jpeg
  33: "Mask protects against viruses but what protects me from falling for those eyes?",  // 2026-11-29  43.jpeg
  34: "Aa chashma pachhal be aankho nathi mari aakhi duniya chhe",  // 2026-11-29  44.jpeg
  35: "No fancy background no dramatic pose just my favourite human",  // 2026-11-29  45.jpeg
  36: "Aa mo kari ne badhu manavi levani kala koi tari pase thi shikhe",  // 2026-11-29  46.jpeg
  37: "Little did this tiny drama queen know she'd grow up to rule my heart",  // 2026-11-29  47.jpeg
  38: "Kaan pachhal phool chhe ke phool ni baju ma biju phool chhe? 🌼",  // 2026-11-29  48.jpeg
  39: "Mari personal sunshine with occasional thunderstorms and unlimited nakhra",  // 2026-11-29  49.jpeg
  40: "Hello Kitty toh bahanu chhe asli cartoon toh mari girlfriend chhe ❤️",  // 2026-11-29  50.jpeg
  41: "My favourite little panda 🐼",  // 2026-11-29  51.jpeg
  42: "Your candid smile owns my heart",  // 2026-11-29  52.jpeg
  43: "Even the night envies your glow",  // 2026-11-29  53.jpeg
  44: "Beautiful without even trying",  // 2026-11-29  54.jpeg
  45: "My personal dose of sunshine",  // 2026-11-29  55.jpeg
  46: "Cuteness beyond the colour palette",  // 2026-11-29  56.jpeg
  47: "A flower admiring another flower",  // 2026-11-29  57.jpeg
  48: "Monochrome yet full of magic",  // 2026-11-29  58.jpeg
  49: "Unlimited drama unlimited love",  // 2026-11-29  59.jpeg
  50: "Even fairy lights seem ordinary beside you",  // 2026-11-29  60.jpeg
  51: "Elegance has never looked this adorable",  // 2026-11-29  61.jpeg
  52: "Sunshine wrapped in human form",  // 2026-11-29  62.jpeg
  53: "My favourite definition of peace",  // 2026-11-29  63.jpeg
  54: "Quiet moments endless admiration",  // 2026-11-29  64.jpeg
};

type TrainEntry = { n: number; thumb: string; full: string; w: number; h: number; color: string; taken?: string; source?: string };
const trainEntries = trainManifest as TrainEntry[];

export const trainPhotos: Photo[] = trainEntries.length
  ? trainEntries.map((m, i) => ({
      n: i + 1,
      thumb: m.thumb,
      md: m.full,
      full: m.full,
      w: m.w,
      h: m.h,
      color: m.color,
      caption:
        trainCaptions[m.source ?? ""] ??
        trainCaptions[String(i + 1)] ??
        defaultCaptions[i % defaultCaptions.length],
    }))
  : Array.from({ length: Math.min(trainCarriages, photos.length) }, (_, i) =>
      photos[Math.floor((i * photos.length) / Math.min(trainCarriages, photos.length))]
    );

/** Five favourites — written like gallery wall labels. */
export type Exhibit = {
  /** photo number = file name in /photos (19 → photos/19.jpg) */
  photo: number;
  title: string;
  medium: string;
  note: string;
};

export const exhibits: Exhibit[] = [
  // TODO(Poojan): rewrite title / medium / note so each one is about that exact picture.
  {
    photo: 19,
    title: "A girl beneath a thousand stars",
    medium: "Fairy lights pink hues, effortless charm",
    note: "A thousand lights above her, yet my eyes chose only one",
  },
  {
    photo: 9,
    title: "Beauty and the beast bestie edition",
    medium: "Mirror selfie peace signs shared brain cell",
    note: "Finally someone who matches your level of madness",
  },
  {
    photo: 6,
    title: "A little piece of heaven in human form",
    medium: "Vibrant embroidery silver bangles desi elegance",
    note: "Garba toh bahanu che tane jovu e asli festival che",
  },
  {
    photo: 12,
    title: "The sun's favourite girl",
    medium: "Golden rays mirror reflection effortless glow",
    note: "Suraj bhi sochta hoga itna glow toh mera bhi nahi hai",
  },
  {
    photo: 13,
    title: "A timeless kind of beautiful",
    medium: "Monochrome expressive eyes, quiet elegance",
    note: "Even without colours you colour my entire world",
  },
];

/** How we got here — only facts you've told me; fill the rest. */
export type Memory = {
  when: string;
  title: string;
  body: string;
  /** optional photo number = file name in /photos */
  photo?: number;
};

export const memories: Memory[] = [
  {
    when: "School", // TODO(Poojan): add the year / class
    title: "The new boy",
    body: "I changed schools of everything that came with that you are the only part that mattered now",
  },
  {
    when: "The quiet years",
    title: "Lost touch",
    body: "Life pulled us in different directions for a while even the universe needs an intermission for the greatest love story of all time",
  },
  {
    when: "Online", // TODO(Poojan): when did you reconnect?
    title: "Found you again",
    body: "One message and it was like no time had passed some people are written into your story in permanent ink just like you written in my luck",
  },
  {
    when: "15 March",
    title: "Officially us",
    body: "The day the most important ledger of my life opened its first entry",
  },
  {
    when: "Palanpur",
    title: "First time in person",
    body: "You came to my city and for once Palanpur felt like the centre of the world",
    // photo: 21, // TODO(Poojan): number of a photo from Palanpur (remove the // to turn it on)
  },
  {
    when: "Vapi",
    title: "Second time your city",
    body: "Two meetings in person every one of them replayed more times than any film I own",
    // photo: 34, // TODO(Poojan): number of a photo from Vapi (remove the // to turn it on)
  },
  {
    when: "3 December",
    title: "Today",
    body: "Twenty two years of you existing the best thing that ever happened to this planet and to me",
  },
];

/** The economics of loving you — accounting jokes. Roasts are deliberately gentle. */
export const ledger = {
  assets: [
    { label: "Her smile (unaudited, priceless)", value: Infinity },
    { label: "Goodnight texts, accumulated", value: Infinity },
    { label: "Inside jokes, non transferable", value: Infinity },
    { label: "Patience with my bad singing", value: Infinity },
  ],
  liabilities: [
    { label: "Lifetime commitment (a loving liability)", value: Infinity },
    { label: "Every “five more minutes” call", value: Infinity },
    { label: "Kajukatli owed on every visit", value: Infinity },
  ],
  pnl: [
    { label: "Revenue from her laugh", amount: 1_000_000 },
    { label: "Income from random “I miss you”s", amount: 750_000 },
    { label: "Cost of distance (Palanpur ↔ Vapi)", amount: -40_000 },
    { label: "Expenses: overthinking (mine)", amount: -12_000 },
  ],
  /** Revealed when she presses "Request the opinion". */
  audit: [
    "In our opinion this relationship presents a true and fair view of two people who chose each other in all material respects across every kilometre between Palanpur and Vapi",
    "No material misstatements were found one immaterial one: every time I said “last vc, please 5 min”", // TODO(Poojan): swap for a real inside joke
  ],
  /** Gentle roasts. TODO(Poojan): edit to your actual inside jokes. */
  footnotes: [
    "Note 1. Management (me) acknowledges that your study schedule takes precedence over all other agenda items including me.",
    "Note 2. Debits and credits were checked twice you would have checked three times",
    "Note 3. No provision has been made for future arguments as they are expected to be won by you",
  ],
};

/** Little things — each card hides one. */
export const littleThings: string[] = [
  "That you're Kira to the world and Kajukatli to me",
  "That you're becoming a successful and a very kind hearted personality",
  "That a few hundred kilometres between us has never once felt like distance",
  "That even after years apart you came back like you'd only stepped out for a minute",
  // TODO(Poojan): replace the four below with real little things only you know.
  "The way your voice changes when you're about to laugh",
  "How you remember the small things I forget I said",
  "That you make ordinary days feel like they were special",
  "That you're the first person I want to tell everything to",
];

/**
 * The letter.
 * TODO(Poojan): this is a DRAFT built only from things you've told me.
 * Rewrite it in your own voice — it should sound exactly like you.
 */
export const letter = {
  greeting: "My World Kira,",
  paragraphs: [
    "I've been trying to write this for days and every version ends up too small for what I actually feel",
    "We met when I was just the new boy at school then life gave us years of silence and somehow one day it gave you back to me I don't take that lightly some people get one chance at their favourite person I got two",
    "You live in Vapi I live in Palanpur and we've only been in the same city twice but you are in every single one of my days anyway: in the first message I send, in the last one I read in every small thing that makes me think “I have to tell her this”",
    "I'm so proud of you of how hard you work for your career of how kind you stay while doing it of the person you are when nobody's watching",
    "So today on your 22nd birthday I just want you to know you are loved completely and I understand you and I love THE KIRA personality THE KRISHI personality this whole little universe was made for you because you made mine",
  ],
  signOff: "Forever yours,",
  signature: me.name,
};

/** The end credits. */
export const credits = [
  { role: "Starring", name: her.name },
  { role: "Written & directed by", name: me.name },
  { role: "Filmed on location in", name: `${me.city} & ${herCity}` },
  { role: "Colour grading", name: "Our yellow" }, // the site itself is ivory + clay now; keep this as a nod to your colour, or change it
  { role: "Special thanks", name: "The school that made me the new boy" },
];

export const finalLine =
  "If I could choose my favourite person in every lifetime I would still look for you.";

/** Revealed only after she blows out all the candles. TODO(Poojan): make it yours. */
export const secretWish =
  "Your wish is already on its way mine came true the day you texted back I love youuuu Kira";