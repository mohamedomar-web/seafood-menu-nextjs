import { normalizeArabic } from "./arabic";

const RAW_STUDIO_BASE =
  "Clean overhead studio food photography, bright soft diffused lighting, raw uncooked fresh seafood resting neatly on scattered clear crushed ice cubes against a uniform soft pale ice-blue studio background (#d9effa), hyper-realistic fish market quality, sharp glistening scales and clear eyes, no text, no watermarks, no plates, no lemon slices, no herbs, no cooking.";

const SIDES_STUDIO_BASE =
  "Clean overhead studio food photography, bright soft diffused lighting, served in a clean modern white ceramic bowl centered on a uniform soft pale ice-blue studio surface (#d9effa), hyper-realistic appetizing presentation, no text, no watermarks.";

const SPECIES_PROMPTS: Array<{ keywords: string[]; prompt: string }> = [
  {
    keywords: ["بيض سبيط", "بيض السبيط", "بطارخ سبيط"],
    prompt:
      "6 plump, glossy, creamy pearlescent-white smooth oval raw cuttlefish roe lobes neatly arranged, completely raw and uncooked.",
  },
  {
    keywords: ["جمبري سوبر جامبو", "جمبري بحر سوبر جامبو", "جمبري جامبو", "سوبر جامبو"],
    prompt:
      "4 extra-large whole raw uncooked Mediterranean jumbo sea prawns/shrimp (unpeeled, translucent pearly grey-amber shells with subtle dark tiger bands, intact heads and antennae) — strictly RAW grey-amber, NOT cooked orange or pink.",
  },
  {
    keywords: ["جمبري", "جمبرى", "شرمب", "روبيان", "غليون", "اماراتي"],
    prompt:
      "6 fresh whole raw uncooked grey-translucent shrimp with intact heads, antennae, and tails — strictly RAW, NOT cooked orange or pink.",
  },
  {
    keywords: ["جندوفلي", "جندوفلى", "بكلويز", "محار", "بلح بحر"],
    prompt:
      "A generous neat pile of fresh raw closed Mediterranean carpet-shell clams (Tapes decussatus) with glossy wet mottled beige, grey, and cream shells.",
  },
  {
    keywords: ["شراغيش", "شرغوش"],
    prompt:
      "2 whole raw uncooked Mediterranean white seabream fish (Diplodus sargus), oval silvery-white bodies with faint dark vertical bars and a distinct black spot on the tail peduncle, bright clear eyes, resting side-by-side.",
  },
  {
    keywords: ["لوت", "سمك لوت"],
    prompt:
      "1 large whole raw uncooked Mediterranean meagre fish (Argyrosomus regius), sleek elongated silvery-bronze metallic body with clear lateral line and shimmering scales, bright clear eye, resting horizontally.",
  },
  {
    keywords: ["بلطي", "بلطى", "شبار", "اسواني"],
    prompt:
      "2 whole raw uncooked Nile tilapia fish (Oreochromis niloticus) with silvery-grey scales, subtle dark vertical bars, and reddish-tinted fins, bright clear eyes, resting side-by-side.",
  },
  {
    keywords: ["بوري", "بورى", "طوبار"],
    prompt:
      "2 whole raw uncooked grey mullet fish (Mugil cephalus) with sleek elongated silvery bodies and faint longitudinal stripes, bright clear eyes, resting side-by-side.",
  },
  {
    keywords: ["دنيس", "دنيز"],
    prompt:
      "1 whole raw uncooked gilt-head seabream fish (Sparus aurata) with silvery-grey oval body, distinct golden band between the eyes, and dark spot near the gill cover.",
  },
  {
    keywords: ["مرجان", "مرجانه", "مرجانة"],
    prompt:
      "2 whole raw uncooked red seabream / red porgy fish (Pagrus pagrus) with rosy pink-red iridescent scales and bright clear eyes, resting side-by-side.",
  },
  {
    keywords: ["وقار", "هامور"],
    prompt:
      "1 large whole raw uncooked Mediterranean dusky grouper fish (Epinephelus marginatus) with mottled brown-and-cream pattern and stout body.",
  },
  {
    keywords: ["قاروص", "قاروس"],
    prompt:
      "1 whole raw uncooked European sea bass fish (Dicentrarchus labrax) with streamlined metallic silver-grey body and bright clear eye.",
  },
  {
    keywords: ["موسى", "موسي"],
    prompt:
      "2 whole raw uncooked common sole flatfish (Solea solea) with smooth mottled brown upper skin and neat oval shape.",
  },
  {
    keywords: ["سلمون", "سالمون"],
    prompt:
      "2 fresh raw uncooked Atlantic salmon steaks with bright orange marbled flesh and silver skin.",
  },
  {
    keywords: ["شاخورة", "شاخوره", "ماكريل", "مازيلا", "مازيلة"],
    prompt:
      "2 whole raw uncooked Atlantic mackerel fish (Scomber scombrus) with metallic blue-green tiger-striped backs and silvery bellies, resting side-by-side.",
  },
  {
    keywords: ["بلاميطة", "بلاميطه", "تونة", "تونه"],
    prompt:
      "2 whole raw uncooked Atlantic bonito fish (Sarda sarda) with streamlined torpedo-shaped metallic blue-silver bodies and dark oblique dorsal stripes, resting side-by-side.",
  },
  {
    keywords: ["سردين"],
    prompt:
      "5 whole raw uncooked shiny silver-blue Mediterranean sardines aligned neatly side-by-side.",
  },
  {
    keywords: ["رنجة", "رنجه", "مبطرخة", "مدخن"],
    prompt:
      "2 whole uncut glossy golden-bronze cold-smoked Dutch herring fish with intact heads and tails, resting side-by-side.",
  },
  {
    keywords: ["فيليه", "فيلية", "فليه", "بياض"],
    prompt:
      "3 clean raw uncooked skinless white fish fillets with firm translucent pearly-white flesh.",
  },
  {
    keywords: ["سبيط ابيض", "سبيط لحم", "كاليماري", "كالماري"],
    prompt:
      "2 clean white raw uncooked fresh cuttlefish/squid bodies alongside 3 thick raw white rings.",
  },
  {
    keywords: ["سبيط", "حبار"],
    prompt:
      "2 fresh whole raw uncooked Mediterranean cuttlefish with mottled pearlescent skin and intact tentacles.",
  },
  {
    keywords: ["كابوريا", "كابوريه", "قبقب", "نتيات", "نتي"],
    prompt:
      "2 whole raw uncooked fresh blue swimming crabs (Portunus pelagicus) with speckled olive-blue shells and bright blue claws — strictly RAW, NOT cooked red.",
  },
];

const SIDES_PROMPTS: Array<{ keywords: string[]; prompt: string }> = [
  {
    keywords: ["أرز", "رز", "صيادية", "صياديه"],
    prompt:
      "Egyptian caramelized-onion spiced brown seafood sayadiya rice, fluffy grains garnished lightly with crispy fried onions.",
  },
  {
    keywords: ["مسقعة", "مسقعه", "باذنجان"],
    prompt:
      "Egyptian eggplant musaqa'a in rich spiced tomato sauce with roasted eggplant slices and green bell peppers.",
  },
  {
    keywords: ["طحينة", "طحينه"],
    prompt:
      "Creamy smooth white Egyptian sesame tahini dip with a light olive oil drizzle and a pinch of cumin and paprika.",
  },
  {
    keywords: ["سلطة خضراء", "سلطة", "سلطه"],
    prompt:
      "Crisp fresh Egyptian baladi green salad with diced ripe tomatoes, cucumbers, lettuce, and fresh herbs.",
  },
  {
    keywords: ["بابا غنوج"],
    prompt:
      "Smoky roasted eggplant baba ghanoush dip with creamy tahini, light olive oil drizzle, and fresh parsley.",
  },
];

export function buildSeafoodImagePrompt(input: {
  title: string;
  category?: string;
  desc?: string;
  customPrompt?: string;
}): string {
  const normTitle = normalizeArabic(input.title);
  const isSide = String(input.category || "").includes("sides");

  if (input.customPrompt && input.customPrompt.trim()) {
    return `${input.customPrompt.trim()}. ${
      isSide ? SIDES_STUDIO_BASE : RAW_STUDIO_BASE
    }`;
  }

  const pool = isSide ? SIDES_PROMPTS : SPECIES_PROMPTS;
  let bestMatch = "";
  let bestLen = 0;

  for (const entry of pool) {
    for (const kw of entry.keywords) {
      const normKw = normalizeArabic(kw);
      if (normKw && normTitle.includes(normKw) && normKw.length > bestLen) {
        bestLen = normKw.length;
        bestMatch = entry.prompt;
      }
    }
  }

  if (bestMatch) {
    return `${bestMatch} ${isSide ? SIDES_STUDIO_BASE : RAW_STUDIO_BASE}`;
  }

  return `Fresh ${input.title}${
    input.desc ? ` (${input.desc})` : ""
  }. ${isSide ? SIDES_STUDIO_BASE : RAW_STUDIO_BASE}`;
}
