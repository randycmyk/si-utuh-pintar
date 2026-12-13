export type ChatVoiceLang = 'id-ID' | 'en-US';

export interface SafeChatFilterResult {
  allowed: boolean;
  blocked: boolean;
  filteredText: string;
  censoredCount: number;
  totalWords: number;
  warningMessage: string | null;
}

// Strict bilingual profanity list (Indonesian & English) for kid-safe communication
const PROFANE_WORDS = new Set<string>([
  // Indonesian profanity, slurs & toxic insults
  'anjing',
  'anjir',
  'anjay',
  'anjrit',
  'anjrot',
  'anjg',
  'ajg',
  'njing',
  'njir',
  'babi',
  'bangsat',
  'bgst',
  'bgsd',
  'bajingan',
  'keparat',
  'kontol',
  'kntl',
  'memek',
  'mmk',
  'ngentot',
  'entot',
  'ngewe',
  'pepek',
  'perek',
  'lonte',
  'pelacur',
  'tolol',
  'tll',
  'goblok',
  'goblog',
  'gblk',
  'bodoh',
  'bego',
  'begok',
  'dungu',
  'idiot',
  'kampret',
  'brengsek',
  'sialan',
  'setan',
  'iblis',
  'jancok',
  'jancuk',
  'dancok',
  'dancuk',
  'cuk',
  'cok',
  'asu',
  'tai',
  'taik',
  'tahi',
  'bacot',
  'bct',
  'cocot',
  'bangke',
  'bangkai',
  'bencong',
  'banci',
  'jablay',
  'sundal',
  'kimak',
  'pukimak',
  'pantek',
  'panteq',
  'puki',
  'titit',
  'jembut',
  'bokep',
  'porno',
  'sange',
  'colmek',
  'coli',
  'mampus',
  'modar',
  'geblek',
  'sarap',
  'sinting',
  'pekok',
  'pecun',
  'jalang',
  'bejat',
  'laknat',
  'kunyuk',
  'monyet',
  'setan',
  // English profanity, slurs & explicit terms
  'fuck',
  'fucker',
  'fucking',
  'fucked',
  'fucks',
  'fuk',
  'fck',
  'fuq',
  'fking',
  'mf',
  'motherfucker',
  'shit',
  'shitty',
  'shitting',
  'shits',
  'bullshit',
  'bs',
  'bitch',
  'bitches',
  'bitchy',
  'bastard',
  'bastards',
  'asshole',
  'arsehole',
  'asshat',
  'ass',
  'arse',
  'dick',
  'dicks',
  'dickhead',
  'cock',
  'cocks',
  'pussy',
  'cunt',
  'cunts',
  'whore',
  'slut',
  'sluts',
  'prostitute',
  'wtf',
  'stfu',
  'damn',
  'dammit',
  'hell',
  'crap',
  'piss',
  'pissed',
  'dumbass',
  'jackass',
  'dipshit',
  'retard',
  'retarded',
  'moron',
  'stupid',
  'dumb',
  'loser',
  'suck',
  'sucks',
  'nigger',
  'nigga',
  'faggot',
  'fag',
  'nazi',
  'kys',
  'porn',
  'pornhub',
  'sex',
  'sexy',
  'boobs',
  'tits',
  'penis',
  'vagina',
  'nude',
  'naked',
  'hentai',
  'hentay',
  'cunt',
  'wanker',
  'bollocks',
  'twat',
  'prick',
]);

// Severe terms that immediately raise block severity
const SEVERE_PROFANE_WORDS = new Set<string>([
  'anjing',
  'bangsat',
  'bajingan',
  'kontol',
  'memek',
  'ngentot',
  'entot',
  'ngewe',
  'pepek',
  'lonte',
  'perek',
  'jancok',
  'jancuk',
  'pukimak',
  'pantek',
  'bokep',
  'porno',
  'fuck',
  'fucker',
  'fucking',
  'fucked',
  'motherfucker',
  'shit',
  'bullshit',
  'bitch',
  'asshole',
  'cunt',
  'dick',
  'cock',
  'pussy',
  'whore',
  'slut',
  'nigger',
  'nigga',
  'faggot',
  'porn',
  'kys',
]);

// Multi-word abusive phrases to catch across spaces
const BLOCKED_PHRASES: RegExp[] = [
  /\bkill\s+yourself\b/gi,
  /\bshut\s+up\b/gi,
  /\bfuck\s+you\b/gi,
  /\bf[*u]+ck\s+off\b/gi,
  /\bson\s+of\s+a\s+bitch\b/gi,
  /\bgo\s+to\s+hell\b/gi,
  /\banak\s+anjing\b/gi,
  /\banak\s+haram\b/gi,
  /\bmati\s+aja\b/gi,
  /\bmati\s+lu\b/gi,
  /\bmati\s+lo\b/gi,
  /\bdasar\s+(bodoh|goblok|tolol|bego|anjing|babi)\b/gi,
];

// Common Indonesian & English suffixes attached to root profane words
const INFLECTED_STEMS = [
  'anjing',
  'bangsat',
  'bajingan',
  'kontol',
  'memek',
  'ngentot',
  'goblok',
  'tolol',
  'bodoh',
  'bego',
  'kampret',
  'brengsek',
  'bacot',
  'jancok',
  'jancuk',
  'fuck',
  'shit',
  'bitch',
  'bastard',
  'asshole',
  'dick',
  'slut',
  'whore',
];

function normalizeLeet(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/!/g, 'i')
    .replace(/[^a-z]/g, '');
}

function isTokenProfane(rawToken: string): { profane: boolean; severe: boolean } {
  const core = rawToken.replace(/^[^a-zA-Z0-9@$!*]+|[^a-zA-Z0-9@$!*]+$/g, '');
  if (!core) return { profane: false, severe: false };

  // Catch asterisk-obfuscated profanity like f**k, b***h, a****g
  const lowerCore = core.toLowerCase();
  if (/^f\*+k$/i.test(lowerCore) || /^s\*+t$/i.test(lowerCore) || /^b\*+h$/i.test(lowerCore)) {
    return { profane: true, severe: true };
  }

  const normalized = normalizeLeet(core);
  if (normalized.length < 2) return { profane: false, severe: false };

  // Collapse 3+ repeated letters (e.g. "fuuuuck" -> "fuck", "anjiiing" -> "anjing")
  const collapsed3 = normalized.replace(/(.)\1{2,}/g, '$1');
  // Collapse 2+ repeated letters (e.g. "gooblok" -> "goblok", "baabi" -> "babi")
  const collapsed2 = normalized.replace(/(.)\1+/g, '$1');

  const candidates = [normalized, collapsed3, collapsed2];
  for (const cand of candidates) {
    if (PROFANE_WORDS.has(cand)) {
      return { profane: true, severe: SEVERE_PROFANE_WORDS.has(cand) };
    }
  }

  // Check clear inflected forms (e.g., "anjingnya", "gobloklah", "fucking", "motherfuckers")
  for (const stem of INFLECTED_STEMS) {
    for (const cand of candidates) {
      if (cand.length > stem.length && cand.startsWith(stem)) {
        const tail = cand.slice(stem.length);
        if (/^(nya|ku|mu|lah|kah|kan|in|s|es|ed|er|ers|ing|y|head|bag|face|tard)$/.test(tail)) {
          return { profane: true, severe: SEVERE_PROFANE_WORDS.has(stem) };
        }
      }
    }
  }

  return { profane: false, severe: false };
}

/**
 * Strict bilingual (Indonesian & English) Safe Chat & Voice Filter.
 * - Censors every inappropriate word into "***"
 * - Blocks transmission if the sentence is dominated by profanity (>=50% profane words,
 *   >=2 profane words, or contains severe slurs in a short phrase)
 */
export function filterSafeChatText(rawText: string, isVoice: boolean): SafeChatFilterResult {
  const trimmed = rawText.replace(/\s+/g, ' ').trim().slice(0, 140);
  if (!trimmed) {
    return {
      allowed: false,
      blocked: false,
      filteredText: '',
      censoredCount: 0,
      totalWords: 0,
      warningMessage: null,
    };
  }

  let working = trimmed;
  let phraseHits = 0;
  for (const re of BLOCKED_PHRASES) {
    re.lastIndex = 0;
    if (re.test(working)) {
      phraseHits += 1;
      re.lastIndex = 0;
      working = working.replace(re, '***');
    }
  }

  const tokens = working.split(' ');
  let totalWords = 0;
  let censoredWords = phraseHits;
  let severeWords = phraseHits;

  const filteredTokens = tokens.map((tok) => {
    if (!tok) return tok;
    if (tok === '***') {
      totalWords += 1;
      return '***';
    }
    const alphaCount = tok.replace(/[^a-zA-Z0-9]/g, '').length;
    if (alphaCount > 0) {
      totalWords += 1;
    }

    const match = isTokenProfane(tok);
    if (!match.profane) return tok;

    censoredWords += 1;
    if (match.severe) severeWords += 1;

    // Preserve trailing punctuation like "!" or "?" around "***"
    const leadMatch = tok.match(/^([^a-zA-Z0-9@$!*]*)/);
    const trailMatch = tok.match(/([^a-zA-Z0-9@$!*]*)$/);
    const lead = leadMatch ? leadMatch[1] : '';
    const trail = trailMatch ? trailMatch[1] : '';
    return `${lead}***${trail}`;
  });

  const filteredText = filteredTokens.join(' ').trim();
  const effectiveWords = Math.max(1, totalWords);
  const profaneRatio = censoredWords / effectiveWords;

  // Block if message is dominated by profanity (>= 50% bad words, >= 2 bad words, or severe slur in short message)
  const isDominatedByProfanity =
    censoredWords > 0 &&
    (profaneRatio >= 0.5 ||
      censoredWords >= 2 ||
      (severeWords >= 1 && effectiveWords <= 2));

  if (isDominatedByProfanity) {
    return {
      allowed: false,
      blocked: true,
      filteredText,
      censoredCount: censoredWords,
      totalWords,
      warningMessage: isVoice
        ? 'Pesan suara mengandung kata tidak pantas dan tidak dikirim.'
        : 'Pesan mengandung kata tidak pantas dan tidak dikirim.',
    };
  }

  return {
    allowed: true,
    blocked: false,
    filteredText,
    censoredCount: censoredWords,
    totalWords,
    warningMessage: null,
  };
}

/**
 * Proximity Text-to-Speech via browser window.speechSynthesis.
 * Picks an accent voice matching the message language (id-ID or en-US).
 */
export function speakProximityPlayerChat(text: string, lang: ChatVoiceLang): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  // Replace censored "***" with a gentle pause so TTS never reads "asterisk" aloud
  const speakable = text
    .replace(/\*+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!speakable) return;

  try {
    const synth = window.speechSynthesis;
    // Prevent backlog if multiple friends talk quickly in a busy server
    if (synth.pending) {
      synth.cancel();
    }

    const utter = new SpeechSynthesisUtterance(speakable);
    utter.lang = lang;
    utter.rate = lang === 'id-ID' ? 1.02 : 0.98;
    utter.pitch = 1.06;
    utter.volume = 0.92;

    const voices = synth.getVoices();
    if (voices.length > 0) {
      const targetLower = lang.toLowerCase();
      const prefix = targetLower.slice(0, 2);
      const exactVoice =
        voices.find((v) => v.lang.toLowerCase() === targetLower) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      if (exactVoice) {
        utter.voice = exactVoice;
      }
    }

    synth.speak(utter);
  } catch {
    // Gracefully ignore browser autoplay / synthesis restrictions
  }
}
