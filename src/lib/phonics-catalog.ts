export interface PhonicsPatternItem {
  id: string;
  stage: string;
  label: string;
  description: string;
  allowedPatterns: string[];
  defaultSightWords: string[];
  exampleWords: string[];
}

export interface PhonicsStageGroup {
  stage: string;
  items: PhonicsPatternItem[];
}

export const PHONICS_CATALOG: PhonicsPatternItem[] = [
  // Etapa 1: Vocales cortas (CVC)
  {
    id: "cvc-short-a",
    stage: "Etapa 1 · Vocales cortas (CVC)",
    label: "CVC Short A",
    description: "Palabras consonante-vocal-consonante con vocal corta /æ/.",
    allowedPatterns: ["CVC", "Short A", "m, s, t, p, c, n, r, b, d, f, g, h"],
    defaultSightWords: ["the", "is", "a", "on"],
    exampleWords: ["cat", "mat", "sat", "pan", "tap", "hat"],
  },
  {
    id: "cvc-short-i",
    stage: "Etapa 1 · Vocales cortas (CVC)",
    label: "CVC Short I",
    description: "Palabras CVC con vocal corta /ɪ/ y consonantes simples.",
    allowedPatterns: ["CVC", "Short I", "p, b, d, g, t, n, s, f, m, w"],
    defaultSightWords: ["the", "is", "in", "a", "has"],
    exampleWords: ["pig", "sit", "bin", "dig", "fin", "tip"],
  },
  {
    id: "cvc-short-o",
    stage: "Etapa 1 · Vocales cortas (CVC)",
    label: "CVC Short O",
    description: "Palabras CVC con vocal corta /ɒ/.",
    allowedPatterns: ["CVC", "Short O", "d, g, h, p, t, m, c, l, r, b"],
    defaultSightWords: ["the", "is", "on", "a", "to"],
    exampleWords: ["dog", "hop", "pot", "top", "mop", "log"],
  },
  {
    id: "cvc-short-u",
    stage: "Etapa 1 · Vocales cortas (CVC)",
    label: "CVC Short U",
    description: "Palabras CVC con vocal corta /ʌ/.",
    allowedPatterns: ["CVC", "Short U", "b, g, s, n, m, d, p, r, t, c"],
    defaultSightWords: ["the", "is", "in", "a", "and"],
    exampleWords: ["bug", "sun", "mud", "pup", "tub", "run"],
  },
  {
    id: "cvc-short-e",
    stage: "Etapa 1 · Vocales cortas (CVC)",
    label: "CVC Short E",
    description: "Palabras CVC con vocal corta /ɛ/.",
    allowedPatterns: ["CVC", "Short E", "b, d, r, h, n, p, t, w, j, l"],
    defaultSightWords: ["the", "is", "a", "was", "to"],
    exampleWords: ["bed", "red", "hen", "net", "pet", "web"],
  },
  {
    id: "cvc-mixed",
    stage: "Etapa 1 · Vocales cortas (CVC)",
    label: "CVC Vocales cortas mixtas (a, e, i, o, u)",
    description: "Consolidación de las cinco vocales cortas en estructura CVC.",
    allowedPatterns: ["CVC", "Short A", "Short E", "Short I", "Short O", "Short U"],
    defaultSightWords: ["the", "is", "a", "in", "on", "and", "to"],
    exampleWords: ["cat", "hen", "pig", "dog", "pup", "sun"],
  },

  // Etapa 2: Regla FLSZ y -ck
  {
    id: "flsz-ck",
    stage: "Etapa 2 · Doble consonante y -ck",
    label: "FLSZ & -ck (ff, ll, ss, zz, ck)",
    description: "Consonantes finales dobles tras vocal corta y dígrafo final -ck.",
    allowedPatterns: ["CVC", "ff", "ll", "ss", "zz", "ck"],
    defaultSightWords: ["the", "is", "a", "was", "of", "to"],
    exampleWords: ["bell", "duck", "puff", "miss", "buzz", "rock"],
  },

  // Etapa 3: Dígrafos consonánticos
  {
    id: "digraphs-sh-ch-th",
    stage: "Etapa 3 · Dígrafos consonánticos",
    label: "Digraphs (sh, ch, th)",
    description: "Dos consonantes que representan un único fonema: sh, ch, th.",
    allowedPatterns: ["CVC", "sh", "ch", "th"],
    defaultSightWords: ["the", "is", "was", "to", "and", "said"],
    exampleWords: ["ship", "chat", "thin", "path", "fish", "much"],
  },
  {
    id: "digraphs-wh-ng-nk",
    stage: "Etapa 3 · Dígrafos consonánticos",
    label: "Digraphs & Nasals (wh, ng, nk)",
    description: "Dígrafo inicial wh y terminaciones nasales ng / nk.",
    allowedPatterns: ["CVC", "sh, ch, th", "wh", "ng", "nk"],
    defaultSightWords: ["the", "is", "was", "they", "said", "you"],
    exampleWords: ["when", "ring", "song", "pink", "tank", "whip"],
  },

  // Etapa 4: Mezclas consonánticas (Blends)
  {
    id: "blends-initial",
    stage: "Etapa 4 · Mezclas consonánticas (Blends)",
    label: "Initial Consonant Blends (bl, cl, fl, st, tr, sp)",
    description: "Grupos consonánticos iniciales manteniendo vocales cortas.",
    allowedPatterns: ["CVC", "CCVC", "bl, cl, fl, gl, pl, sl, st, tr, sp, cr"],
    defaultSightWords: ["the", "was", "said", "have", "to", "they"],
    exampleWords: ["frog", "clap", "stop", "trip", "sled", "spot"],
  },
  {
    id: "blends-final",
    stage: "Etapa 4 · Mezclas consonánticas (Blends)",
    label: "Final Consonant Blends (nd, mp, st, lt, nt)",
    description: "Grupos consonánticos al final de la sílaba cerrada.",
    allowedPatterns: ["CVC", "CVCC", "nd, mp, st, lt, nt, ft, sk"],
    defaultSightWords: ["the", "was", "said", "have", "from", "into"],
    exampleWords: ["hand", "camp", "fast", "melt", "tent", "desk"],
  },

  // Etapa 5: Magic E (CVCe)
  {
    id: "cvce-long-a",
    stage: "Etapa 5 · Vocales largas con Magic E (CVCe)",
    label: "CVCe Long A (a_e)",
    description: "Vocal larga /eɪ/ formada por 'e' silenciosa al final.",
    allowedPatterns: ["CVC", "CVCe", "a_e"],
    defaultSightWords: ["the", "said", "have", "was", "to", "they"],
    exampleWords: ["cake", "lake", "made", "gate", "name", "tape"],
  },
  {
    id: "cvce-long-i",
    stage: "Etapa 5 · Vocales largas con Magic E (CVCe)",
    label: "CVCe Long I (i_e)",
    description: "Vocal larga /aɪ/ con patrón i_e.",
    allowedPatterns: ["CVC", "CVCe", "i_e"],
    defaultSightWords: ["the", "said", "was", "like", "have", "to"],
    exampleWords: ["bike", "kite", "time", "hide", "line", "pine"],
  },
  {
    id: "cvce-long-o-u",
    stage: "Etapa 5 · Vocales largas con Magic E (CVCe)",
    label: "CVCe Long O & U (o_e, u_e)",
    description: "Vocales largas con patrones o_e y u_e.",
    allowedPatterns: ["CVC", "CVCe", "o_e", "u_e"],
    defaultSightWords: ["the", "said", "was", "from", "were", "come"],
    exampleWords: ["home", "rope", "bone", "cube", "tune", "mule"],
  },

  // Etapa 6: Vocales controladas por R
  {
    id: "r-controlled-ar-or",
    stage: "Etapa 6 · Vocales controladas por R",
    label: "R-Controlled Vowels (ar, or)",
    description: "Patrones vocálicos modificados por R: ar y or.",
    allowedPatterns: ["CVC", "CVCe", "ar", "or"],
    defaultSightWords: ["the", "was", "said", "there", "where", "they"],
    exampleWords: ["car", "star", "barn", "corn", "fork", "park"],
  },
  {
    id: "r-controlled-er-ir-ur",
    stage: "Etapa 6 · Vocales controladas por R",
    label: "R-Controlled Vowels (er, ir, ur)",
    description: "Patrones er, ir, ur con sonido /ɜːr/.",
    allowedPatterns: ["CVC", "CVCe", "er", "ir", "ur"],
    defaultSightWords: ["the", "was", "said", "their", "could", "would"],
    exampleWords: ["fern", "bird", "girl", "surf", "turn", "curl"],
  },

  // Etapa 7: Equipos vocálicos (Vowel Teams)
  {
    id: "vowel-teams-ai-ay-ee-ea",
    stage: "Etapa 7 · Equipos vocálicos (Vowel Teams)",
    label: "Vowel Teams (ai/ay, ee/ea)",
    description: "Dígrafos vocálicos para A larga y E larga.",
    allowedPatterns: ["CVC", "CVCe", "ai", "ay", "ee", "ea"],
    defaultSightWords: ["the", "said", "they", "would", "could", "what"],
    exampleWords: ["rain", "play", "tree", "seed", "leaf", "team"],
  },
  {
    id: "vowel-teams-oa-ow-oo",
    stage: "Etapa 7 · Equipos vocálicos (Vowel Teams)",
    label: "Vowel Teams (oa/ow, oo)",
    description: "Dígrafos vocálicos oa, ow (O larga) y oo.",
    allowedPatterns: ["CVC", "CVCe", "oa", "ow", "oo"],
    defaultSightWords: ["the", "said", "they", "were", "some", "does"],
    exampleWords: ["boat", "coat", "snow", "moon", "book", "spoon"],
  },

  // Etapa 8: Diptongos
  {
    id: "diphthongs-oi-oy-ou-ow",
    stage: "Etapa 8 · Diptongos",
    label: "Diphthongs (oi/oy, ou/ow)",
    description: "Diptongos con deslizamiento vocálico oi, oy, ou, ow.",
    allowedPatterns: ["CVC", "CVCe", "oi", "oy", "ou", "ow"],
    defaultSightWords: ["the", "said", "because", "through", "people"],
    exampleWords: ["coin", "boy", "toy", "cloud", "house", "owl"],
  },
];

export const PHONICS_STAGE_GROUPS: PhonicsStageGroup[] = PHONICS_CATALOG.reduce<
  PhonicsStageGroup[]
>((groups, item) => {
  const existing = groups.find((g) => g.stage === item.stage);
  if (existing) {
    existing.items.push(item);
  } else {
    groups.push({ stage: item.stage, items: [item] });
  }
  return groups;
}, []);

export function findPhonicsPatternById(id: string): PhonicsPatternItem | undefined {
  return PHONICS_CATALOG.find((item) => item.id === id);
}

export function findPhonicsPatternByLabel(
  label: string
): PhonicsPatternItem | undefined {
  const normalized = label.trim().toLowerCase();
  if (!normalized) return undefined;
  return PHONICS_CATALOG.find(
    (item) => item.label.toLowerCase() === normalized
  );
}
