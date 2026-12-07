import type {
  AuditFinding,
  BriefField,
  BriefFieldKey,
  ConflictSpanRef,
  DeliverableChecklistItem,
  FindingStatus,
  OffsetMapResult,
  Pillar,
  PipelineResult,
  Polarity,
  PriorityTier,
  RankedQuestion,
  ReconciledState,
  ReplyUpdate,
  SlotCandidate,
  StrippedSpan,
  UnclaimedSegment,
} from './types';

export const PILLAR_LABELS: Record<Pillar, string> = {
  DELIVERABLE: 'Deliverable',
  PAGES_SCOPE: 'Pages & Scope',
  FUNCTIONALITY: 'Core Functionality',
  CONTENT_ASSETS: 'Content & Assets',
  TIMELINE: 'Timeline',
  DEFINITION_OF_DONE: 'Definition of Done',
  EXCLUSIONS: 'Exclusions',
  STYLE_QUALITY: 'Style & Qualifiers',
};

const CORE_PILLARS: Pillar[] = [
  'DELIVERABLE',
  'PAGES_SCOPE',
  'FUNCTIONALITY',
  'CONTENT_ASSETS',
  'TIMELINE',
  'DEFINITION_OF_DONE',
];

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  single: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
};

const WEEKDAY_ORDER: Record<string, number> = {
  monday: 1,
  mon: 1,
  tuesday: 2,
  tue: 2,
  tues: 2,
  wednesday: 3,
  wed: 3,
  thursday: 4,
  thu: 4,
  thur: 4,
  thurs: 4,
  friday: 5,
  fri: 5,
  saturday: 6,
  sat: 6,
  sunday: 7,
  sun: 7,
};

const MONTH_ORDER: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const NEGATION_TOKENS = new Set([
  'no',
  'not',
  'without',
  'exclude',
  'excluding',
  'excluded',
  'skip',
  'drop',
  "don't",
  'dont',
  'never',
  'none',
  'zero',
  "won't",
  'wont',
  'remove',
  'minus',
  'avoid',
]);

const HEDGE_TOKENS = new Set([
  'maybe',
  'perhaps',
  'possibly',
  'might',
  'could',
  'eventually',
  'later',
  'optional',
  'optionally',
  'preferably',
  'ideally',
  'someday',
  'potentially',
  'probably',
]);

const POLYSEMOUS_TERMS: Record<
  string,
  { note: string; meanings: string[]; blockerWeight: 1 | 2 | 3 }
> = {
  fast: {
    note: 'Polysemous term — "fast" can refer to runtime page-load performance or expedited delivery speed.',
    meanings: [
      'Runtime performance (fast page load & Core Web Vitals)',
      'Expedited build & delivery turnaround schedule',
    ],
    blockerWeight: 1,
  },
  clean: {
    note: 'Polysemous term — "clean" can mean visual minimalism or code maintainability.',
    meanings: [
      'Minimalist visual aesthetic with generous whitespace',
      'Clean, well-structured, maintainable codebase',
    ],
    blockerWeight: 1,
  },
  lightweight: {
    note: 'Polysemous term — "lightweight" can mean low bundle/runtime footprint or reduced feature scope.',
    meanings: [
      'Small asset/bundle footprint for quick load times',
      'Minimal feature set / stripped-down MVP scope',
    ],
    blockerWeight: 1,
  },
  scalable: {
    note: 'Polysemous term — "scalable" can mean high traffic infrastructure or modular future feature support.',
    meanings: [
      'High-concurrency traffic & infrastructure capacity',
      'Modular architecture easy to extend in future phases',
    ],
    blockerWeight: 1,
  },
  professional: {
    note: 'Subjective & polysemous qualifier — needs concrete aesthetic or engineering criteria.',
    meanings: [
      'Formal corporate visual polish and typography',
      'Production-grade QA, accessibility, and reliability standards',
    ],
    blockerWeight: 1,
  },
};

const SUBJECTIVE_QUALIFIERS: Record<
  string,
  { note: string; meanings: string[] }
> = {
  modern: {
    note: 'Subjective visual qualifier — "modern" varies widely across clients without reference sites.',
    meanings: [
      'Contemporary minimalist layout with crisp typography',
      'Specific brand/design references to align visual direction',
    ],
  },
  simple: {
    note: 'Subjective qualifier — "simple" could mean minimal visual styling or limited interactive features.',
    meanings: [
      'Low visual density / minimal layout complexity',
      'Reduced functional scope (static pages, minimal flows)',
    ],
  },
  sleek: {
    note: 'Subjective visual qualifier — requires visual references or brand guidelines.',
    meanings: ['High-contrast minimalist polish', 'Reference examples from client'],
  },
  minimal: {
    note: 'Subjective qualifier — clarify whether "minimal" applies to visual layout or feature scope.',
    meanings: ['Sparse visual aesthetic', 'Bare-minimum MVP feature set'],
  },
  polished: {
    note: 'Subjective quality bar — clarify expected QA, animation, or visual craft level.',
    meanings: ['Custom visual design & micro-interactions', 'Strict cross-browser QA polish'],
  },
  nice: {
    note: 'Subjective qualifier — needs concrete visual examples or style direction.',
    meanings: ['Visual style references provided by client'],
  },
  cool: {
    note: 'Subjective qualifier — needs concrete visual examples or interaction expectations.',
    meanings: ['Distinctive visual direction or interactive effects'],
  },
  premium: {
    note: 'Subjective qualifier — clarify whether custom illustration, motion, or brand design is expected.',
    meanings: ['Bespoke design system & editorial visuals', 'High-touch QA and performance tuning'],
  },
  intuitive: {
    note: 'Subjective UX qualifier — clarify target user persona and key task flows.',
    meanings: ['Guided onboarding or simplified primary flow'],
  },
};

// ============================================================================
// STAGE 1: normalizeNoise()
// Strips chat noise (timestamps, speaker headers, greetings) for analysis
// while preserving an exact bi-directional cleanedIdx -> rawIdx character map.
// ============================================================================
export function normalizeNoise(rawInput: string): OffsetMapResult {
  const strippedSpans: StrippedSpan[] = [];
  const mask = new Uint8Array(rawInput.length); // 1 = stripped

  const markRange = (start: number, end: number, reason: string) => {
    if (start < 0 || end <= start || end > rawInput.length) return;
    let alreadyMasked = true;
    for (let i = start; i < end; i++) {
      if (mask[i] === 0) {
        alreadyMasked = false;
        break;
      }
    }
    if (alreadyMasked) return;
    for (let i = start; i < end; i++) {
      mask[i] = 1;
    }
    strippedSpans.push({
      start,
      end,
      text: rawInput.slice(start, end),
      reason,
    });
  };

  // Process line-by-line so multi-line chat exports work accurately
  let lineStart = 0;
  const lines = rawInput.split('\n');
  for (let l = 0; l < lines.length; l++) {
    const line = lines[l];
    let cursor = 0;

    // 1. Timestamps at line start: [10:14], [10:14 AM], (10:14), 2026-05-12 10:14 -, 10:14 PM -
    const tsMatch = line.match(
      /^(\s*(?:\[\s*\d{1,4}[-/:]\d{1,2}(?:[-/:]\d{1,4})?(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?(?:\s*[AaPp][Mm])?\s*\]|\(\s*\d{1,2}:\d{2}(?:\s*[AaPp][Mm])?\s*\)|\d{1,2}:\d{2}(?:\s*[AaPp][Mm])?\s*[-–:])\s*)/
    );
    if (tsMatch) {
      markRange(lineStart, lineStart + tsMatch[0].length, 'Chat timestamp');
      cursor = tsMatch[0].length;
    }

    // 2. Speaker headers / email headers right after timestamp or at line start: "Client:", "John Doe:", "From: Sarah"
    const restAfterTs = line.slice(cursor);
    const speakerMatch = restAfterTs.match(
      /^((?:Client|Customer|Founder|Lead|PM|Manager|Boss|User|Me|Sender|From|To|Subject|[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\s*:\s*)/
    );
    if (speakerMatch) {
      // Guard against stripping "done:" or "Note:" if it carries real spec meaning
      const labelWord = speakerMatch[1].replace(/[:\s]/g, '').toLowerCase();
      if (!['done', 'scope', 'pages', 'timeline', 'deadline', 'budget', 'deliverable'].includes(labelWord)) {
        markRange(
          lineStart + cursor,
          lineStart + cursor + speakerMatch[0].length,
          'Speaker / header label'
        );
        cursor += speakerMatch[0].length;
      }
    }

    // 3. Conversational greeting prefix right after speaker header: "Hi!", "Hey there,", "Hello -"
    const restAfterSpeaker = line.slice(cursor);
    const greetingMatch = restAfterSpeaker.match(
      /^((?:hi|hey|hello|heya|yo|good\s+(?:morning|afternoon|evening))(?:\s+(?:there|team|everyone|all|folks))?[!,.:\-–]*\s+)/i
    );
    if (greetingMatch) {
      markRange(
        lineStart + cursor,
        lineStart + cursor + greetingMatch[0].length,
        'Chat greeting'
      );
      cursor += greetingMatch[0].length;
    }

    lineStart += line.length + 1; // +1 for '\n'
  }

  strippedSpans.sort((a, b) => a.start - b.start);

  const cleanedChars: string[] = [];
  const cleanedToRaw: number[] = [];
  for (let i = 0; i < rawInput.length; i++) {
    if (mask[i] === 0) {
      cleanedChars.push(rawInput[i]);
      cleanedToRaw.push(i);
    }
  }

  return {
    raw: rawInput,
    cleaned: cleanedChars.join(''),
    cleanedToRaw,
    strippedSpans,
  };
}

// Helper: map a cleaned [cStart, cEnd) range back to untouched rawInput [rawStart, rawEnd)
function mapCleanedSpanToRaw(
  offsetMap: OffsetMapResult,
  cStart: number,
  cEnd: number
): [number, number] | null {
  if (
    cStart < 0 ||
    cEnd <= cStart ||
    cStart >= offsetMap.cleanedToRaw.length ||
    cEnd - 1 >= offsetMap.cleanedToRaw.length
  ) {
    return null;
  }
  const rawStart = offsetMap.cleanedToRaw[cStart];
  const rawEnd = offsetMap.cleanedToRaw[cEnd - 1] + 1;
  return [rawStart, rawEnd];
}

// Helper: Inspect 5-token preceding window (within current clause) + 3-token trailing clause window
interface PolarityCheck {
  polarity: Polarity;
  triggerWord?: string;
  extendedCleanedStart: number;
  extendedCleanedEnd: number;
}

function evaluatePolarityWindow(
  cleaned: string,
  matchStart: number,
  matchEnd: number
): PolarityCheck {
  // Preceding text stopped at clause delimiter (, . ; ! ? \n)
  const beforeFull = cleaned.slice(0, matchStart);
  let clauseStart = 0;
  for (let i = beforeFull.length - 1; i >= 0; i--) {
    const ch = beforeFull[i];
    if (ch === ',' || ch === '.' || ch === ';' || ch === '!' || ch === '?' || ch === '\n') {
      clauseStart = i + 1;
      break;
    }
  }
  const clauseBefore = cleaned.slice(clauseStart, matchStart);
  const tokenRegex = /[A-Za-z0-9']+/g;
  const preTokens: Array<{ word: string; start: number; end: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = tokenRegex.exec(clauseBefore)) !== null) {
    preTokens.push({
      word: m[0].toLowerCase(),
      start: clauseStart + m.index,
      end: clauseStart + m.index + m[0].length,
    });
  }
  const lastFive = preTokens.slice(-5);

  // Trailing text stopped at clause delimiter
  const afterFull = cleaned.slice(matchEnd);
  let clauseEndOffset = afterFull.length;
  for (let i = 0; i < afterFull.length; i++) {
    const ch = afterFull[i];
    if (ch === ',' || ch === '.' || ch === ';' || ch === '!' || ch === '?' || ch === '\n') {
      clauseEndOffset = i;
      break;
    }
  }
  const clauseAfter = afterFull.slice(0, clauseEndOffset);
  const postTokens: Array<{ word: string; start: number; end: number }> = [];
  tokenRegex.lastIndex = 0;
  while ((m = tokenRegex.exec(clauseAfter)) !== null) {
    postTokens.push({
      word: m[0].toLowerCase(),
      start: matchEnd + m.index,
      end: matchEnd + m.index + m[0].length,
    });
  }
  const nextFive = postTokens.slice(0, 5);

  // Check negation in 5-token preceding window
  for (let i = lastFive.length - 1; i >= 0; i--) {
    const tok = lastFive[i];
    if (NEGATION_TOKENS.has(tok.word)) {
      let extEnd = matchEnd;
      // Include trailing "needed" / "required" if immediately present (e.g., "no blog needed")
      if (nextFive[0] && ['needed', 'required', 'necessary', 'please'].includes(nextFive[0].word)) {
        extEnd = nextFive[0].end;
      }
      return {
        polarity: 'excluded',
        triggerWord: tok.word,
        extendedCleanedStart: tok.start,
        extendedCleanedEnd: extEnd,
      };
    }
  }

  // Check trailing explicit negation like "not needed" / "not required"
  const afterTrimmedLower = clauseAfter.trim().toLowerCase();
  if (/^(?:is\s+)?(?:not\s+needed|not\s+required|excluded|out\s+of\s+scope)/.test(afterTrimmedLower)) {
    const trailMatch = clauseAfter.match(/^\s*(?:is\s+)?(?:not\s+needed|not\s+required|excluded|out\s+of\s+scope)/i);
    return {
      polarity: 'excluded',
      triggerWord: 'not needed',
      extendedCleanedStart: matchStart,
      extendedCleanedEnd: trailMatch ? matchEnd + trailMatch[0].length : matchEnd,
    };
  }

  // Check hedging in 5-token preceding window
  for (let i = lastFive.length - 1; i >= 0; i--) {
    const tok = lastFive[i];
    if (HEDGE_TOKENS.has(tok.word)) {
      let extEnd = matchEnd;
      const condTail = clauseAfter.match(
        /^(?:\s+(?:later|eventually|down\s+the\s+road|in\s+(?:v2|phase\s*2)))?(?:\s+if\s+[^,.;!\n]{2,35})?/i
      );
      if (condTail && condTail[0].trim().length > 0) {
        extEnd = matchEnd + condTail[0].length;
      }
      return {
        polarity: 'hedged',
        triggerWord: tok.word,
        extendedCleanedStart: tok.start,
        extendedCleanedEnd: extEnd,
      };
    }
  }

  // Check trailing conditional hedge ("later", "if budget allows", "if time permits", "phase 2")
  const trailHedgeMatch = clauseAfter.match(
    /^\s*(?:(?:later|eventually|optional|phase\s*2|v2)\b(?:\s+if\s+[^,.;!\n]{2,35})?|if\s+(?:budget|time|possible)[^,.;!\n]{0,30})/i
  );
  if (trailHedgeMatch && trailHedgeMatch[0].trim().length > 0) {
    return {
      polarity: 'hedged',
      triggerWord: trailHedgeMatch[0].trim(),
      extendedCleanedStart: matchStart,
      extendedCleanedEnd: matchEnd + trailHedgeMatch[0].length,
    };
  }

  return {
    polarity: 'positive',
    extendedCleanedStart: matchStart,
    extendedCleanedEnd: matchEnd,
  };
}

function parseDayNumber(dayWord: string): number | null {
  return WEEKDAY_ORDER[dayWord.toLowerCase()] ?? null;
}

function parseMonthDay(text: string): { month: number; day: number } | null {
  const m = text.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i
  );
  if (!m) return null;
  const month = MONTH_ORDER[m[1].toLowerCase()];
  const day = parseInt(m[2], 10);
  if (!month || Number.isNaN(day) || day < 1 || day > 31) return null;
  return { month, day };
}

// ============================================================================
// STAGE 2A: extractTypedSlots()
// Deterministically extracts typed slot candidates with polarity checks.
// ============================================================================
export function extractTypedSlots(offsetMap: OffsetMapResult): SlotCandidate[] {
  const { raw, cleaned } = offsetMap;
  const candidates: SlotCandidate[] = [];
  let seq = 1;

  const pushCandidate = (
    opts: Omit<SlotCandidate, 'id' | 'rawStart' | 'rawEnd' | 'quote'>
  ) => {
    const mapped = mapCleanedSpanToRaw(offsetMap, opts.cleanedStart, opts.cleanedEnd);
    if (!mapped) return;
    const [rawStart, rawEnd] = mapped;
    const quote = raw.slice(rawStart, rawEnd);
    if (!quote.trim()) return;
    candidates.push({
      ...opts,
      id: `cand_${seq++}`,
      rawStart,
      rawEnd,
      quote,
    });
  };

  // --- 1. DELIVERABLE TYPE (with optional stack & audience suffix) ---
  const deliverableRegex =
    /\b(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)[-\s]+page\s+)?(?:appointment\s+booking\s+app|clinic\s+booking\s+app|booking\s+app(?:lication)?|waitlist\s+(?:site|website|page)|portfolio\s+(?:site|website)|landing\s+page|e-?commerce\s+(?:store|site|website|platform)|online\s+store|web\s+app(?:lication)?|mobile\s+app(?:lication)?|saas\s+(?:app|platform|dashboard)|marketing\s+(?:site|website)|company\s+(?:site|website)|product\s+(?:site|website)|admin\s+dashboard|dashboard|storefront|marketplace|web\s*site|portal|microsite|site)(?:\s+in\s+(?:React|Next\.?js|Vue|Svelte|Angular|Tailwind|TypeScript|Webflow|WordPress|Shopify|Flutter|HTML\/CSS))?(?:\s+for\s+(?:our|my|a|the)\s+(?!(?:by|due|before|in|on|with|until|next|this|asap|quickly|live|launch|and|or|that|which)\b)[A-Za-z0-9-]+(?:\s+(?!(?:by|due|before|in|on|with|until|next|this|asap|quickly|live|launch|and|or|that|which)\b)[A-Za-z0-9-]+)?)?/gi;

  let m: RegExpExecArray | null;
  while ((m = deliverableRegex.exec(cleaned)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    const pol = evaluatePolarityWindow(cleaned, start, end);
    const matchedText = m[0];

    if (pol.polarity === 'excluded') {
      pushCandidate({
        pillar: 'EXCLUSIONS',
        slotKey: 'EXCLUDED_DELIVERABLE',
        claim: `Excluded deliverable: "${raw.slice(
          offsetMap.cleanedToRaw[pol.extendedCleanedStart],
          offsetMap.cleanedToRaw[pol.extendedCleanedEnd - 1] + 1
        )}"`,
        cleanedStart: pol.extendedCleanedStart,
        cleanedEnd: pol.extendedCleanedEnd,
        polarity: 'excluded',
        triggerWord: pol.triggerWord,
        proposedStatus: 'CONFIRMED',
        blockerWeight: 1,
        blastRadiusBonus: 0,
      });
    } else {
      const isBookingApp = /booking\s+app/i.test(matchedText);
      const isLandingPage = /landing\s+page/i.test(matchedText);
      pushCandidate({
        pillar: 'DELIVERABLE',
        slotKey: 'DELIVERABLE_TYPE',
        claim: `Deliverable type: ${matchedText.trim()}`,
        cleanedStart: pol.extendedCleanedStart,
        cleanedEnd: pol.extendedCleanedEnd,
        polarity: pol.polarity,
        triggerWord: pol.triggerWord,
        proposedStatus: pol.polarity === 'hedged' ? 'UNCLEAR' : 'CONFIRMED',
        blockerWeight: 4,
        blastRadiusBonus: 0,
        meta: {
          isBookingApp,
          isLandingPage,
          hasStack: /\bin\s+(?:React|Next|Vue|Svelte|Webflow|WordPress|Shopify|Flutter)/i.test(
            matchedText
          ),
        },
      });
    }
  }

  // --- 2. PAGE / SCREEN COUNT (PAGES_SCOPE) ---
  const pageCountRegex =
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|single)[-\s]+(pages?|screens?|views?|sections?)\b/gi;
  while ((m = pageCountRegex.exec(cleaned)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    const pol = evaluatePolarityWindow(cleaned, start, end);
    const numRaw = m[1].toLowerCase();
    const numericCount = /^\d+$/.test(numRaw) ? parseInt(numRaw, 10) : NUMBER_WORDS[numRaw] ?? 0;
    const unit = m[2].toLowerCase().replace(/s$/, '');
    if (pol.polarity === 'excluded') continue;

    pushCandidate({
      pillar: 'PAGES_SCOPE',
      slotKey: 'PAGE_COUNT',
      claim: `Explicit scope size: ${numericCount} ${numericCount === 1 ? unit : `${unit}s`}`,
      cleanedStart: pol.extendedCleanedStart,
      cleanedEnd: pol.extendedCleanedEnd,
      polarity: pol.polarity,
      triggerWord: pol.triggerWord,
      proposedStatus: pol.polarity === 'hedged' ? 'UNCLEAR' : 'CONFIRMED',
      blockerWeight: 4,
      blastRadiusBonus: 0,
      meta: { count: numericCount, unit },
    });
  }

  // Vague scope size like "multi-page" or "several pages" -> UNCLEAR
  const vaguePageRegex = /\b(multi[-\s]?page|several\s+pages|a\s+few\s+pages|some\s+pages)\b/gi;
  while ((m = vaguePageRegex.exec(cleaned)) !== null) {
    pushCandidate({
      pillar: 'PAGES_SCOPE',
      slotKey: 'VAGUE_PAGE_COUNT',
      claim: `Ambiguous page count: "${m[0]}"`,
      cleanedStart: m.index,
      cleanedEnd: m.index + m[0].length,
      polarity: 'unresolved',
      proposedStatus: 'UNCLEAR',
      blockerWeight: 4,
      blastRadiusBonus: 0,
      ambiguityNote: 'Exact page count and page names are not stated.',
    });
  }

  // --- 3. CORE FUNCTIONALITY & FEATURES (and EXPLICIT EXCLUSIONS) ---
  // Composite section/feature lists like "hero + email form"
  const compositeFeatureRegex =
    /\b(hero\s*(?:\+|and|&)\s*(?:email|waitlist|signup|contact)\s+form|(?:email|waitlist|signup|contact|lead|booking)\s+form|appointment\s+booking|calendar\s+sync|online\s+payments?|stripe(?:\s+payments?|\s+checkout|\s+integration)?|paypal|shopping\s+cart|checkout\s+flow|user\s+(?:auth(?:entication)?|login|accounts?)|auth(?:entication)?|login|search\s+bar|filtering|blog|cms|newsletter|analytics|admin\s+panel|sms\s+reminders?|email\s+notifications?|live\s+chat|file\s+uploads?|photo\s+gallery|portfolio\s+gallery|testimonials?|pricing\s+table|faq\s+section|google\s+maps|api\s+integration|dark\s+mode)\b/gi;

  const featureSpansUsed: Array<[number, number]> = [];
  while ((m = compositeFeatureRegex.exec(cleaned)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    // Skip if strictly contained inside an already captured composite feature
    if (featureSpansUsed.some(([s, e]) => start >= s && end <= e)) {
      continue;
    }
    featureSpansUsed.push([start, end]);

    const pol = evaluatePolarityWindow(cleaned, start, end);
    const featureTerm = m[0].trim();
    const isPaymentOrAuth = /stripe|paypal|payment|checkout|auth|login|sms|calendar/i.test(
      featureTerm
    );

    if (pol.polarity === 'excluded') {
      const exMapped = mapCleanedSpanToRaw(
        offsetMap,
        pol.extendedCleanedStart,
        pol.extendedCleanedEnd
      );
      const exQuote = exMapped ? raw.slice(exMapped[0], exMapped[1]) : featureTerm;
      pushCandidate({
        pillar: 'EXCLUSIONS',
        slotKey: `EXCLUDED_${featureTerm.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
        claim: `Explicitly excluded: ${featureTerm} ("${exQuote}")`,
        cleanedStart: pol.extendedCleanedStart,
        cleanedEnd: pol.extendedCleanedEnd,
        polarity: 'excluded',
        triggerWord: pol.triggerWord,
        proposedStatus: 'CONFIRMED',
        blockerWeight: 1,
        blastRadiusBonus: 0,
      });
    } else if (pol.polarity === 'hedged') {
      pushCandidate({
        pillar: 'FUNCTIONALITY',
        slotKey: `HEDGED_${featureTerm.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
        claim: `Conditional / hedged feature: ${featureTerm}`,
        cleanedStart: pol.extendedCleanedStart,
        cleanedEnd: pol.extendedCleanedEnd,
        polarity: 'hedged',
        triggerWord: pol.triggerWord,
        proposedStatus: 'UNCLEAR',
        blockerWeight: isPaymentOrAuth ? 2 : 1,
        blastRadiusBonus: isPaymentOrAuth ? 4 : 0,
        ambiguityNote: `Hedged with "${pol.triggerWord}" — do not commit to Phase 1 without explicit confirmation.`,
        candidateMeanings: [
          'Include in Phase-1 MVP scope & pricing',
          'Defer to Phase 2 / out of initial scope',
        ],
      });
    } else {
      // Avoid marking "appointment booking" inside "appointment booking app" as full feature spec;
      // mark it as partial capability clue so booking mechanics still get verified.
      const isCoreAppNoun =
        /^appointment\s+booking$/i.test(featureTerm) &&
        /^\s+app\b/i.test(cleaned.slice(end, end + 8));
      pushCandidate({
        pillar: 'FUNCTIONALITY',
        slotKey: isCoreAppNoun ? 'PARTIAL_BOOKING_CAPABILITY' : 'EXPLICIT_FEATURE',
        claim: isCoreAppNoun
          ? `Core domain capability: ${featureTerm} (specific workflow rules unstated)`
          : `Confirmed feature: ${featureTerm}`,
        cleanedStart: start,
        cleanedEnd: end,
        polarity: 'positive',
        proposedStatus: 'CONFIRMED',
        blockerWeight: 5,
        blastRadiusBonus: 0,
        meta: { isPartialCapability: isCoreAppNoun, hasSections: /hero/i.test(featureTerm) },
      });
    }
  }

  // --- 4. CONTENT & ASSET OWNERSHIP ---
  // Pattern A: explicit supply / share / write clauses
  const contentSupplyRegex =
    /\b(?:client|we(?:'ll|\s+will)?|i(?:'ll|\s+will)?|our\s+team|team)\s+(?:supplies|supply|provides|provide|will\s+provide|will\s+share|share|sends|send|write|writes|owns|has)\s+((?:copy|text|content|logo|branding|brand\s+assets|images|photos|assets|mockups|designs)(?:\s*(?:&|and|\+|,)\s*(?:copy|text|content|logo|branding|brand\s+assets|images|photos|assets|mockups|designs))*)/gi;

  while ((m = contentSupplyRegex.exec(cleaned)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    const pol = evaluatePolarityWindow(cleaned, start, end);
    const itemsText = m[1].toLowerCase();
    const coversCopy = /\b(copy|text|content)\b/.test(itemsText);
    const coversVisuals = /\b(logo|branding|brand|images|photos|assets|mockups|designs)\b/.test(
      itemsText
    );

    if (pol.polarity === 'excluded') continue;

    pushCandidate({
      pillar: 'CONTENT_ASSETS',
      slotKey: coversCopy && coversVisuals ? 'CONTENT_FULL' : 'CONTENT_PARTIAL',
      claim:
        coversCopy && coversVisuals
          ? `Client supplies copy & visual assets: "${m[0].trim()}"`
          : coversVisuals
          ? `Client supplies visual asset (${m[1].trim()}); copy ownership still unconfirmed`
          : `Client supplies written content (${m[1].trim()}); visual assets still unconfirmed`,
      cleanedStart: start,
      cleanedEnd: end,
      polarity: pol.polarity,
      proposedStatus: pol.polarity === 'hedged' ? 'UNCLEAR' : 'CONFIRMED',
      blockerWeight: 2,
      blastRadiusBonus: 0,
      meta: { coversCopy, coversVisuals },
    });
  }

  // Pattern B: delayed asset arrival ("team won't send final text until Monday", "copy coming Monday", "content arrives Oct 20")
  const delayedAssetRegex =
    /\b(?:(?:our\s+)?team|client|we)\s+(?:won't|will\s+not|cannot|can't)\s+(?:send|share|provide|deliver|have)\s+(?:the\s+)?(?:final\s+)?(copy|text|content|logo|assets|images)(?:\s+ready)?\s+until\s+(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2})\b/gi;

  const assetArrivalEvents: Array<{
    cleanedStart: number;
    cleanedEnd: number;
    rawSpan: [number, number];
    quote: string;
    assetName: string;
    whenText: string;
    weekday: number | null;
    monthDay: { month: number; day: number } | null;
    isDelayedUntil: boolean;
  }> = [];

  while ((m = delayedAssetRegex.exec(cleaned)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    const mapped = mapCleanedSpanToRaw(offsetMap, start, end);
    if (mapped) {
      const assetName = m[1].toLowerCase();
      const whenText = m[2];
      assetArrivalEvents.push({
        cleanedStart: start,
        cleanedEnd: end,
        rawSpan: mapped,
        quote: raw.slice(mapped[0], mapped[1]),
        assetName,
        whenText,
        weekday: parseDayNumber(whenText),
        monthDay: parseMonthDay(whenText),
        isDelayedUntil: true,
      });
      pushCandidate({
        pillar: 'CONTENT_ASSETS',
        slotKey: 'ASSET_ARRIVAL_DELAYED',
        claim: `Client team provides ${assetName}, arriving ${whenText}`,
        cleanedStart: start,
        cleanedEnd: end,
        polarity: 'positive',
        proposedStatus: 'CONFIRMED',
        blockerWeight: 2,
        blastRadiusBonus: 0,
        meta: {
          coversCopy: /copy|text|content/i.test(assetName),
          coversVisuals: /logo|assets|images/i.test(assetName),
        },
      });
    }
  }

  // Pattern B2: short form "copy coming Monday", "text arrives Tuesday", "assets ready Oct 20"
  const shortAssetEtaRegex =
    /\b(?:final\s+)?(copy|text|content|logo|assets|images)\s+(?:coming|arriving|arrives|ready|delivered)\s+(?:on\s+|by\s+)?(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2})\b/gi;
  while ((m = shortAssetEtaRegex.exec(cleaned)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    // Skip if overlaps Pattern B
    if (assetArrivalEvents.some((ev) => start >= ev.cleanedStart && end <= ev.cleanedEnd)) {
      continue;
    }
    const mapped = mapCleanedSpanToRaw(offsetMap, start, end);
    if (mapped) {
      const assetName = m[1].toLowerCase();
      const whenText = m[2];
      assetArrivalEvents.push({
        cleanedStart: start,
        cleanedEnd: end,
        rawSpan: mapped,
        quote: raw.slice(mapped[0], mapped[1]),
        assetName,
        whenText,
        weekday: parseDayNumber(whenText),
        monthDay: parseMonthDay(whenText),
        isDelayedUntil: true,
      });
      pushCandidate({
        pillar: 'CONTENT_ASSETS',
        slotKey: 'ASSET_ARRIVAL_ETA',
        claim: `Asset delivery dependency: ${assetName} arriving ${whenText}`,
        cleanedStart: start,
        cleanedEnd: end,
        polarity: 'positive',
        proposedStatus: 'CONFIRMED',
        blockerWeight: 2,
        blastRadiusBonus: 0,
        meta: {
          coversCopy: /copy|text|content/i.test(assetName),
          coversVisuals: /logo|assets|images/i.test(assetName),
        },
      });
    }
  }

  // --- 5. TIMELINE / DEADLINES ---
  const launchEvents: Array<{
    cleanedStart: number;
    cleanedEnd: number;
    rawSpan: [number, number];
    quote: string;
    whenText: string;
    weekday: number | null;
    monthDay: { month: number; day: number } | null;
    isHardCalendarDate: boolean;
  }> = [];

  // Hard explicit calendar date: "due Oct 15", "launch Nov 20", "by October 15", "by 2026-11-20"
  const hardDateRegex =
    /\b(?:(?:due|by|launch(?:ing)?|live|deadline|before|on)\s+)?((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\b/gi;

  while ((m = hardDateRegex.exec(cleaned)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    // Skip if already part of an asset arrival clause
    if (assetArrivalEvents.some((ev) => start >= ev.cleanedStart && end <= ev.cleanedEnd)) {
      continue;
    }
    const pol = evaluatePolarityWindow(cleaned, start, end);
    if (pol.polarity === 'excluded') continue;
    const mapped = mapCleanedSpanToRaw(offsetMap, start, end);
    if (mapped) {
      const monthDay = parseMonthDay(m[1]);
      launchEvents.push({
        cleanedStart: start,
        cleanedEnd: end,
        rawSpan: mapped,
        quote: raw.slice(mapped[0], mapped[1]),
        whenText: m[1],
        weekday: null,
        monthDay,
        isHardCalendarDate: true,
      });
      pushCandidate({
        pillar: 'TIMELINE',
        slotKey: 'HARD_DEADLINE',
        claim: `Confirmed target date: ${m[0].trim()}`,
        cleanedStart: start,
        cleanedEnd: end,
        polarity: pol.polarity,
        proposedStatus: pol.polarity === 'hedged' ? 'UNCLEAR' : 'CONFIRMED',
        blockerWeight: 3,
        blastRadiusBonus: 0,
        meta: { isHardDate: true },
      });
    }
  }

  // Weekday launch / delivery targets: "live Friday", "launch Friday", "due Monday"
  const weekdayDeadlineRegex =
    /\b(?:live|launch(?:ing)?|due|ship(?:ping)?|go\s+live|delivered|ready|by)\s+(?:this\s+|next\s+)?(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/gi;

  while ((m = weekdayDeadlineRegex.exec(cleaned)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    if (assetArrivalEvents.some((ev) => start >= ev.cleanedStart && end <= ev.cleanedEnd)) {
      continue;
    }
    const mapped = mapCleanedSpanToRaw(offsetMap, start, end);
    if (mapped) {
      launchEvents.push({
        cleanedStart: start,
        cleanedEnd: end,
        rawSpan: mapped,
        quote: raw.slice(mapped[0], mapped[1]),
        whenText: m[1],
        weekday: parseDayNumber(m[1]),
        monthDay: null,
        isHardCalendarDate: false,
      });
      pushCandidate({
        pillar: 'TIMELINE',
        slotKey: 'WEEKDAY_TARGET',
        claim: `Requested weekday target: "${m[0].trim()}" (exact calendar date unconfirmed)`,
        cleanedStart: start,
        cleanedEnd: end,
        polarity: 'positive',
        proposedStatus: 'UNCLEAR',
        blockerWeight: 3,
        blastRadiusBonus: 0,
        ambiguityNote: 'Weekday given without a specific calendar date or timezone.',
        meta: { isWeekdayTarget: true, weekday: parseDayNumber(m[1]) ?? 0 },
      });
    }
  }

  // Vague urgency / relative timeline modifiers: "quickly", "asap", "by next month", "soon", "urgent"
  const vagueTimelineRegex =
    /\b(by\s+next\s+(?:month|week)|next\s+(?:month|week)|in\s+a\s+(?:few\s+)?(?:days|weeks)|quickly|asap|a\.s\.a\.p\.|soon|urgently?|right\s+away|rush(?:ed)?)\b/gi;

  while ((m = vagueTimelineRegex.exec(cleaned)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    pushCandidate({
      pillar: 'TIMELINE',
      slotKey: 'VAGUE_TIMELINE',
      claim: `Ambiguous timeline expression: "${m[0].trim()}"`,
      cleanedStart: start,
      cleanedEnd: end,
      polarity: 'unresolved',
      proposedStatus: 'UNCLEAR',
      blockerWeight: 3,
      blastRadiusBonus: 0,
      ambiguityNote: `"${m[0].trim()}" is not a verifiable calendar deadline — confirm an exact target date.`,
      candidateMeanings: [
        'Specific hard launch date (e.g., YYYY-MM-DD)',
        'Flexible target window after asset handoff',
      ],
    });
  }

  // --- 6. DEFINITION OF DONE / ACCEPTANCE CRITERIA ---
  const doneExplicitRegex =
    /\b(?:done\s*(?:=|:|means|is)\s*[^.\n;]+|(?:deployed|hosted|live)\s+on\s+(?:Vercel|Netlify|Cloudflare|AWS|Render|Railway|GitHub\s+Pages|custom\s+domain)(?:\s*(?:\+|and|&)\s*(?:mobile\s+tested|responsive|qa\s+tested|lighthouse\s+\d+\+?))?|mobile\s+tested|staging\s+sign-?off|qa\s+tested|handed\s+off\s+(?:in\s+Figma|on\s+GitHub))/gi;

  const doneSpansUsed: Array<[number, number]> = [];
  while ((m = doneExplicitRegex.exec(cleaned)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    if (doneSpansUsed.some(([s, e]) => start >= s && end <= e)) continue;
    doneSpansUsed.push([start, end]);

    const pol = evaluatePolarityWindow(cleaned, start, end);
    if (pol.polarity === 'excluded') continue;

    pushCandidate({
      pillar: 'DEFINITION_OF_DONE',
      slotKey: 'ACCEPTANCE_CRITERIA',
      claim: `Definition of Done: ${m[0].trim()}`,
      cleanedStart: start,
      cleanedEnd: end,
      polarity: pol.polarity,
      proposedStatus: pol.polarity === 'hedged' ? 'UNCLEAR' : 'CONFIRMED',
      blockerWeight: 4,
      blastRadiusBonus: 0,
    });
  }

  // --- 7. POLYSEMOUS & SUBJECTIVE QUALIFIERS ---
  const wordRegex = /\b[A-Za-z]+\b/g;
  while ((m = wordRegex.exec(cleaned)) !== null) {
    const word = m[0].toLowerCase();
    const start = m.index;
    const end = m.index + m[0].length;

    if (POLYSEMOUS_TERMS[word]) {
      const info = POLYSEMOUS_TERMS[word];
      const pol = evaluatePolarityWindow(cleaned, start, end);
      pushCandidate({
        pillar: 'STYLE_QUALITY',
        slotKey: `POLYSEMOUS_${word.toUpperCase()}`,
        claim: `Polysemous modifier: "${m[0]}"`,
        cleanedStart: pol.polarity === 'hedged' ? pol.extendedCleanedStart : start,
        cleanedEnd: pol.polarity === 'hedged' ? pol.extendedCleanedEnd : end,
        polarity: pol.polarity === 'hedged' ? 'hedged' : 'unresolved',
        triggerWord: pol.triggerWord,
        proposedStatus: 'UNCLEAR',
        blockerWeight: info.blockerWeight,
        blastRadiusBonus: 0,
        ambiguityNote: info.note,
        candidateMeanings: info.meanings,
      });
    } else if (SUBJECTIVE_QUALIFIERS[word]) {
      const info = SUBJECTIVE_QUALIFIERS[word];
      const pol = evaluatePolarityWindow(cleaned, start, end);
      pushCandidate({
        pillar: 'STYLE_QUALITY',
        slotKey: `SUBJECTIVE_${word.toUpperCase()}`,
        claim: `Subjective qualifier: "${
          pol.polarity === 'hedged'
            ? cleaned.slice(pol.extendedCleanedStart, pol.extendedCleanedEnd)
            : m[0]
        }"`,
        cleanedStart: pol.polarity === 'hedged' ? pol.extendedCleanedStart : start,
        cleanedEnd: pol.polarity === 'hedged' ? pol.extendedCleanedEnd : end,
        polarity: pol.polarity === 'hedged' ? 'hedged' : 'unresolved',
        triggerWord: pol.triggerWord,
        proposedStatus: 'UNCLEAR',
        blockerWeight: 1,
        blastRadiusBonus: 0,
        ambiguityNote: info.note,
        candidateMeanings: info.meanings,
      });
    }
  }

  // --- 8. CROSS-CLAUSE SCHEDULE / DEPENDENCY CONTRADICTION CHECK ---
  for (const launch of launchEvents) {
    for (const asset of assetArrivalEvents) {
      let isConflict = false;
      let reason = '';

      // Case A: Explicit calendar dates (e.g., due Oct 10 vs text arrives Oct 15)
      if (launch.monthDay && asset.monthDay) {
        const launchKey = launch.monthDay.month * 100 + launch.monthDay.day;
        const assetKey = asset.monthDay.month * 100 + asset.monthDay.day;
        if (assetKey >= launchKey) {
          isConflict = true;
          reason = `Launch target (${launch.whenText}) occurs on or before ${asset.assetName} arrival (${asset.whenText}).`;
        }
      }
      // Case B: Weekday causal ordering (e.g., "live Friday" + "team won't send final text until Monday")
      else if (launch.weekday !== null && asset.weekday !== null) {
        // When phrasing explicitly contrasts launch with delayed arrival ("won't send ... until Monday", "though", "coming Monday")
        // Monday (1) after Friday (5) is the following Monday (+3 days after Friday), or asset weekday >= launch weekday in same week!
        const hasContrastOrDelay =
          asset.isDelayedUntil || /\b(though|but|however|until|after)\b/i.test(cleaned);
        if (
          asset.weekday >= launch.weekday ||
          (hasContrastOrDelay && launch.weekday >= 4 && asset.weekday <= 3)
        ) {
          isConflict = true;
          reason = `Causal dependency conflict: "${launch.quote}" precedes "${asset.quote}" (${asset.assetName} arrives after requested launch).`;
        }
      }

      if (isConflict) {
        // Emit high-priority CONFLICT candidate anchored on the launch span + referencing both spans
        pushCandidate({
          pillar: 'TIMELINE',
          slotKey: 'SCHEDULE_ASSET_CONFLICT',
          claim: `Schedule vs. Asset Contradiction: "${launch.quote}" conflicts with "${asset.quote}"`,
          cleanedStart: launch.cleanedStart,
          cleanedEnd: launch.cleanedEnd,
          polarity: 'unresolved',
          proposedStatus: 'CONFLICT',
          blockerWeight: 5,
          blastRadiusBonus: 8, // Blocks >= 2 downstream pillars (Schedule + Content)
          ambiguityNote: reason,
          meta: {
            conflictLaunchQuote: launch.quote,
            conflictLaunchStart: launch.rawSpan[0],
            conflictLaunchEnd: launch.rawSpan[1],
            conflictAssetQuote: asset.quote,
            conflictAssetStart: asset.rawSpan[0],
            conflictAssetEnd: asset.rawSpan[1],
          },
        });
      }
    }
  }

  return candidates;
}

// ============================================================================
// STAGE 2B: verifyDualGate()
// Gate 1: Verbatim Offset & Span Validity (rawInput.slice(start, end) === quote)
// Gate 2: Typed Slot Entailment, Polarity Guard & Missing Core Pillar Synthesis
// ============================================================================
export function verifyDualGate(
  candidates: SlotCandidate[],
  offsetMap: OffsetMapResult
): AuditFinding[] {
  const { raw } = offsetMap;
  const findings: AuditFinding[] = [];
  let fid = 1;

  // Check if a timeline contradiction exists so we supersede the plain weekday target notice
  const hasConflict = candidates.some((c) => c.proposedStatus === 'CONFLICT');

  for (const cand of candidates) {
    // Skip duplicate plain weekday target if it is already escalated into a CONFLICT finding
    if (hasConflict && cand.slotKey === 'WEEKDAY_TARGET') {
      continue;
    }

    // GATE 1: Exact verbatim substring alignment against untouched rawInput
    const validBounds =
      cand.rawStart >= 0 &&
      cand.rawEnd <= raw.length &&
      cand.rawStart < cand.rawEnd;
    const exactMatch = validBounds && raw.slice(cand.rawStart, cand.rawEnd) === cand.quote;

    // Ensure span does not bridge across a stripped noise prefix
    const bridgesNoise = offsetMap.strippedSpans.some(
      (s) => s.start > cand.rawStart && s.end < cand.rawEnd
    );

    const gate1Verified = exactMatch && !bridgesNoise;

    // If Gate 1 fails, it may NEVER enter CONFIRMED
    let status: FindingStatus = cand.proposedStatus;
    if (!gate1Verified && status === 'CONFIRMED') {
      status = 'UNCLEAR';
    }

    // GATE 2: Polarity & Slot Entailment audit note
    let gate2Note = 'Slot matched; no negation/hedge in 5-token window.';
    if (cand.polarity === 'excluded') {
      gate2Note = `Negation guard triggered ("${cand.triggerWord ?? 'no'}") → routed to Exclusions, blocked from positive scope.`;
    } else if (cand.polarity === 'hedged') {
      gate2Note = `Hedge guard triggered ("${cand.triggerWord ?? 'conditional'}") → routed to UNCLEAR, blocked from confirmed scope.`;
    } else if (status === 'CONFLICT') {
      gate2Note = 'Cross-clause causal ordering failed (asset arrival > launch target) → escalated to P1 CONFLICT.';
    } else if (status === 'UNCLEAR') {
      gate2Note = 'Term matched ambiguous/subjective lexicon → blocked from CONFIRMED until disambiguated.';
    }

    let conflictSpans: ConflictSpanRef[] | undefined;
    if (
      status === 'CONFLICT' &&
      cand.meta &&
      typeof cand.meta.conflictLaunchStart === 'number' &&
      typeof cand.meta.conflictLaunchEnd === 'number' &&
      typeof cand.meta.conflictAssetStart === 'number' &&
      typeof cand.meta.conflictAssetEnd === 'number'
    ) {
      conflictSpans = [
        {
          label: 'Launch Target',
          quote: String(cand.meta.conflictLaunchQuote),
          span: [cand.meta.conflictLaunchStart, cand.meta.conflictLaunchEnd],
        },
        {
          label: 'Asset Dependency',
          quote: String(cand.meta.conflictAssetQuote),
          span: [cand.meta.conflictAssetStart, cand.meta.conflictAssetEnd],
        },
      ];
    }

    findings.push({
      id: `find_${fid++}`,
      pillar: cand.pillar,
      pillarLabel: PILLAR_LABELS[cand.pillar],
      slotKey: cand.slotKey,
      status,
      polarity: cand.polarity,
      claim: cand.claim,
      quote: gate1Verified ? cand.quote : null,
      span: gate1Verified ? [cand.rawStart, cand.rawEnd] : null,
      gate1Verified,
      gate2Note,
      blockerWeight: cand.blockerWeight,
      blastRadiusBonus: cand.blastRadiusBonus,
      ambiguityNote: cand.ambiguityNote,
      candidateMeanings: cand.candidateMeanings,
      conflictSpans,
      meta: cand.meta,
    });
  }

  // Synthesize MISSING findings for each of the 6 core pillars that is not fully confirmed
  if (raw.trim().length > 0) {
    const confirmedDeliverable = findings.find(
      (f) => f.pillar === 'DELIVERABLE' && f.status === 'CONFIRMED'
    );
    const confirmedPageCount = findings.find(
      (f) => f.pillar === 'PAGES_SCOPE' && f.status === 'CONFIRMED'
    );
    const confirmedFeatures = findings.filter(
      (f) => f.pillar === 'FUNCTIONALITY' && f.status === 'CONFIRMED'
    );
    const fullFeaturesConfirmed = confirmedFeatures.some(
      (f) => !f.meta?.isPartialCapability
    );
    const hasPartialBooking = confirmedFeatures.some(
      (f) => Boolean(f.meta?.isPartialCapability)
    );
    const confirmedContent = findings.filter(
      (f) => f.pillar === 'CONTENT_ASSETS' && f.status === 'CONFIRMED'
    );
    const coversCopy = confirmedContent.some((f) => Boolean(f.meta?.coversCopy));
    const coversVisuals = confirmedContent.some((f) => Boolean(f.meta?.coversVisuals));
    const confirmedHardDate = findings.find(
      (f) => f.pillar === 'TIMELINE' && f.status === 'CONFIRMED' && Boolean(f.meta?.isHardDate)
    );
    const confirmedDone = findings.find(
      (f) => f.pillar === 'DEFINITION_OF_DONE' && f.status === 'CONFIRMED'
    );

    const isSinglePageWithSections =
      confirmedPageCount &&
      Number(confirmedPageCount.meta?.count) === 1 &&
      fullFeaturesConfirmed;

    // 1. Missing Deliverable Type
    if (!confirmedDeliverable) {
      findings.push({
        id: `find_${fid++}`,
        pillar: 'DELIVERABLE',
        pillarLabel: PILLAR_LABELS.DELIVERABLE,
        slotKey: 'MISSING_DELIVERABLE',
        status: 'MISSING',
        polarity: 'unresolved',
        claim: 'Deliverable type not stated (e.g., website, web app, landing page)',
        quote: null,
        span: null,
        gate1Verified: false,
        gate2Note: 'No verified deliverable slot in source message.',
        blockerWeight: 5,
        blastRadiusBonus: 8,
      });
    }

    // 2. Missing Pages / Sitemap / Section Structure
    if (!confirmedPageCount) {
      const isLandingPage = Boolean(confirmedDeliverable?.meta?.isLandingPage);
      findings.push({
        id: `find_${fid++}`,
        pillar: 'PAGES_SCOPE',
        pillarLabel: PILLAR_LABELS.PAGES_SCOPE,
        slotKey: 'MISSING_PAGES_SCOPE',
        status: 'MISSING',
        polarity: 'unresolved',
        claim: isLandingPage
          ? 'Landing page sections & content blocks not specified'
          : 'Page count / screen list not specified',
        quote: null,
        span: null,
        gate1Verified: false,
        gate2Note: 'No explicit page count or section breakdown found.',
        blockerWeight: 4,
        blastRadiusBonus: 0,
      });
    } else if (!isSinglePageWithSections && Number(confirmedPageCount.meta?.count ?? 0) > 1) {
      // Page count given (e.g., "4-page" or "five pages") but individual page names are not stated!
      findings.push({
        id: `find_${fid++}`,
        pillar: 'PAGES_SCOPE',
        pillarLabel: PILLAR_LABELS.PAGES_SCOPE,
        slotKey: 'MISSING_PAGE_NAMES',
        status: 'MISSING',
        polarity: 'unresolved',
        claim: `Specific names/purposes of the ${confirmedPageCount.meta?.count} pages are not listed`,
        quote: null,
        span: null,
        gate1Verified: false,
        gate2Note: 'Page count is confirmed, but exact page titles/sitemap are unstated (zero fabrication).',
        blockerWeight: 4,
        blastRadiusBonus: 0,
      });
    }

    // 3. Missing Core Functionality
    if (!fullFeaturesConfirmed) {
      findings.push({
        id: `find_${fid++}`,
        pillar: 'FUNCTIONALITY',
        pillarLabel: PILLAR_LABELS.FUNCTIONALITY,
        slotKey: hasPartialBooking ? 'MISSING_BOOKING_DETAILS' : 'MISSING_FUNCTIONALITY',
        status: 'MISSING',
        polarity: 'unresolved',
        claim: hasPartialBooking
          ? 'Booking workflow mechanics unstated (slot rules, notifications/SMS, payments, admin view)'
          : 'Core features & interactive functionality not specified',
        quote: null,
        span: null,
        gate1Verified: false,
        gate2Note: hasPartialBooking
          ? 'Booking app intent is confirmed, but specific features/integrations are unstated.'
          : 'No verified functional requirements found in source message.',
        blockerWeight: 5,
        blastRadiusBonus: 4,
      });
    }

    // 4. Missing Content & Asset Ownership
    if (!coversCopy || !coversVisuals) {
      let missingAssetClaim = 'Copywriting, logo, and visual asset ownership unassigned';
      if (coversVisuals && !coversCopy) {
        missingAssetClaim = 'Copy / written content ownership unassigned (visual asset/logo stated)';
      } else if (coversCopy && !coversVisuals) {
        missingAssetClaim = 'Visual assets / branding ownership unassigned (text/copy stated)';
      }
      findings.push({
        id: `find_${fid++}`,
        pillar: 'CONTENT_ASSETS',
        pillarLabel: PILLAR_LABELS.CONTENT_ASSETS,
        slotKey: 'MISSING_CONTENT_OWNERSHIP',
        status: 'MISSING',
        polarity: 'unresolved',
        claim: missingAssetClaim,
        quote: null,
        span: null,
        gate1Verified: false,
        gate2Note: 'Unassigned content or visual asset ownership creates handoff delays.',
        blockerWeight: 2,
        blastRadiusBonus: 0,
      });
    }

    // 5. Missing Exact Target Launch Date
    if (!confirmedHardDate) {
      findings.push({
        id: `find_${fid++}`,
        pillar: 'TIMELINE',
        pillarLabel: PILLAR_LABELS.TIMELINE,
        slotKey: 'MISSING_EXACT_DATE',
        status: 'MISSING',
        polarity: 'unresolved',
        claim: hasConflict
          ? 'Exact calendar dates for copy handoff and revised launch not confirmed'
          : 'Exact target launch date / calendar deadline not specified',
        quote: null,
        span: null,
        gate1Verified: false,
        gate2Note: 'No verifiable calendar deadline found.',
        blockerWeight: 3,
        blastRadiusBonus: 0,
      });
    }

    // 6. Missing Definition of Done
    if (!confirmedDone) {
      findings.push({
        id: `find_${fid++}`,
        pillar: 'DEFINITION_OF_DONE',
        pillarLabel: PILLAR_LABELS.DEFINITION_OF_DONE,
        slotKey: 'MISSING_DEFINITION_OF_DONE',
        status: 'MISSING',
        polarity: 'unresolved',
        claim: 'Definition of Done / acceptance criteria not specified (deployment target, device QA, sign-off)',
        quote: null,
        span: null,
        gate1Verified: false,
        gate2Note: 'No explicit completion or handoff criteria stated.',
        blockerWeight: 4,
        blastRadiusBonus: 0,
      });
    }
  }

  return findings;
}

// ============================================================================
// STAGE 3: scoreAndRankQuestions()
// PriorityScore = (BlockerWeight * 10) + BlastRadiusBonus - RedundancyPenalty
// Deterministic tie-breaking: Score desc -> Status (CONFLICT > MISSING > UNCLEAR)
// -> Left-to-right char offset -> Stable ID
// ============================================================================
function pillarToFieldKey(pillar: Pillar): BriefFieldKey {
  switch (pillar) {
    case 'DELIVERABLE':
      return 'deliverableType';
    case 'PAGES_SCOPE':
      return 'pagesOrScope';
    case 'FUNCTIONALITY':
      return 'coreFeatures';
    case 'CONTENT_ASSETS':
      return 'contentOwnership';
    case 'TIMELINE':
      return 'timeline';
    case 'DEFINITION_OF_DONE':
      return 'definitionOfDone';
    case 'EXCLUSIONS':
      return 'exclusions';
    case 'STYLE_QUALITY':
      return 'styleDirection';
  }
}

function blockerToTier(blockerWeight: 1 | 2 | 3 | 4 | 5): PriorityTier {
  switch (blockerWeight) {
    case 5:
      return 'P1';
    case 4:
      return 'P2';
    case 3:
      return 'P3';
    case 2:
      return 'P4';
    case 1:
      return 'P5';
  }
}

export function scoreAndRankQuestions(findings: AuditFinding[]): RankedQuestion[] {
  const missingPillars = new Set<Pillar>(
    findings.filter((f) => f.status === 'MISSING').map((f) => f.pillar)
  );
  const hasCoreScopeMissing =
    missingPillars.has('DELIVERABLE') ||
    missingPillars.has('FUNCTIONALITY') ||
    missingPillars.has('PAGES_SCOPE');

  const vagueTimelineFinding = findings.find(
    (f) => f.pillar === 'TIMELINE' && f.status === 'UNCLEAR'
  );
  const conflictFinding = findings.find((f) => f.status === 'CONFLICT');

  const rawQuestions: Array<
    Omit<RankedQuestion, 'rank'> & { statusOrder: number; charOffset: number }
  > = [];

  for (const f of findings) {
    if (f.status === 'CONFIRMED') continue;

    // Avoid generating two duplicate Timeline questions when a VAGUE_TIMELINE ("quickly", "asap", "by next month")
    // already explains why the exact date is missing — fold the vague quote into the primary Timeline question,
    // OR if CONFLICT exists, fold exact calendar dates into the conflict resolution unless needed.
    if (f.slotKey === 'VAGUE_TIMELINE' && missingPillars.has('TIMELINE')) {
      continue;
    }

    let questionText = '';
    let rationale = '';
    let sourceSpan = f.span;
    let redundancyPenalty: 0 | 5 = 0;

    if (f.status === 'CONFLICT') {
      const launchQ = f.conflictSpans?.[0]?.quote ?? 'the launch date';
      const assetQ = f.conflictSpans?.[1]?.quote ?? 'asset arrival';
      questionText = `Resolve schedule contradiction: "${launchQ}" conflicts with "${assetQ}". Should we move the launch date after final text arrives, or launch with placeholder copy?`;
      rationale = f.ambiguityNote ?? 'Direct causal conflict blocks both timeline and content handoff.';
    } else if (f.slotKey === 'MISSING_DELIVERABLE') {
      questionText =
        'What exact deliverable are we building (e.g., marketing website, web app, landing page) and on which tech stack or platform?';
      rationale = 'Core deliverable type is unstated; blocks architecture, effort, and pricing.';
    } else if (f.slotKey === 'MISSING_PAGES_SCOPE') {
      questionText =
        'How many pages or sections are included in scope, and what is the purpose of each?';
      rationale = 'Without explicit page/section boundaries, scope expands silently during build.';
    } else if (f.slotKey === 'MISSING_PAGE_NAMES') {
      questionText =
        'You specified the page count — what are the exact page names and primary content for each page?';
      rationale = 'Prevents guessing sitemap titles or inventing unrequested pages.';
    } else if (f.slotKey === 'MISSING_BOOKING_DETAILS') {
      questionText =
        'For the appointment booking flow, which exact features are in Phase 1 (e.g., time-slot rules, email/SMS reminders, online payments, or staff calendar sync)?';
      rationale = 'Booking mechanics directly alter pricing, backend needs, and third-party integrations.';
    } else if (f.slotKey === 'MISSING_FUNCTIONALITY') {
      questionText =
        'What specific features or interactive functionality must work in Phase 1 (e.g., forms, search, accounts, integrations)?';
      rationale = 'Core functional scope is missing and cannot be assumed without causing unpaid revisions.';
    } else if (f.slotKey === 'MISSING_CONTENT_OWNERSHIP') {
      questionText = `${f.claim.replace(/unassigned/i, 'is unassigned')}. Who will supply final written copy, images, and brand assets, and by when?`;
      rationale = 'Unassigned copy/asset ownership is a primary cause of stalled builds.';
    } else if (f.slotKey === 'MISSING_EXACT_DATE') {
      if (vagueTimelineFinding?.quote) {
        questionText = `What is the exact target launch date? ("${vagueTimelineFinding.quote}" is open to interpretation — please confirm a concrete calendar date.)`;
        rationale = `Replaces vague urgency ("${vagueTimelineFinding.quote}") with an verifiable milestone.`;
        sourceSpan = vagueTimelineFinding.span;
      } else if (conflictFinding) {
        questionText =
          'Please confirm the exact calendar dates for final text delivery and the revised launch target.';
        rationale = 'Anchors weekday references to concrete calendar dates.';
        redundancyPenalty = 5; // Secondary to the P1 conflict resolution itself
      } else {
        questionText =
          'What is the target launch date or hard deadline, and are there any interim review milestones?';
        rationale = 'No calendar deadline stated in the client message.';
      }
    } else if (f.slotKey === 'MISSING_DEFINITION_OF_DONE') {
      questionText =
        'What is our Definition of Done for final handoff (e.g., deployment platform, mobile breakpoints tested, staging sign-off, repo transfer)?';
      rationale = 'Explicit acceptance criteria prevent endless revision loops at delivery.';
    } else if (f.polarity === 'hedged' && f.pillar === 'FUNCTIONALITY') {
      questionText = `You noted "${f.quote}". Should this be excluded from Phase 1 and quoted separately for Phase 2, or included now?`;
      rationale = f.ambiguityNote ?? 'Conditional integration alters scope and pricing.';
      if (missingPillars.has('FUNCTIONALITY')) {
        redundancyPenalty = 5;
      }
    } else if (f.slotKey.startsWith('POLYSEMOUS_')) {
      const choices = f.candidateMeanings?.join(' vs. ') ?? 'multiple interpretations';
      questionText = `When you say "${f.quote}", which do you mean: ${choices} (or both)?`;
      rationale = f.ambiguityNote ?? 'Polysemous term requires explicit disambiguation.';
      if (hasCoreScopeMissing) {
        redundancyPenalty = 5;
      }
    } else if (f.slotKey.startsWith('SUBJECTIVE_')) {
      questionText = `Could you share 1–2 reference sites or clarify what "${f.quote}" means for the visual direction and layout density?`;
      rationale = f.ambiguityNote ?? 'Subjective aesthetic qualifier without references risks visual misalignment.';
      if (hasCoreScopeMissing) {
        redundancyPenalty = 5;
      }
    } else {
      questionText = `Please clarify "${f.quote ?? f.claim}" so we can lock this requirement accurately.`;
      rationale = f.ambiguityNote ?? f.gate2Note;
      if (missingPillars.has(f.pillar)) {
        redundancyPenalty = 5;
      }
    }

    const score = f.blockerWeight * 10 + f.blastRadiusBonus - redundancyPenalty;
    const statusOrder = f.status === 'CONFLICT' ? 0 : f.status === 'MISSING' ? 1 : 2;
    const charOffset = sourceSpan ? sourceSpan[0] : Number.MAX_SAFE_INTEGER;

    rawQuestions.push({
      id: `q_${f.id}`,
      priorityTier: blockerToTier(f.blockerWeight),
      score,
      blockerWeight: f.blockerWeight,
      blastRadiusBonus: f.blastRadiusBonus,
      redundancyPenalty,
      pillar: f.pillar,
      pillarLabel: f.pillarLabel,
      targetFieldKey: pillarToFieldKey(f.pillar),
      questionText,
      rationale,
      sourceFindingId: f.id,
      sourceSpan,
      conflictSpans: f.conflictSpans,
      resolved: false,
      statusOrder,
      charOffset,
    });
  }

  // Deterministic sort: Score desc -> Contradictions -> Missing -> Unclear -> Left-to-Right offset -> ID
  rawQuestions.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.statusOrder !== b.statusOrder) return a.statusOrder - b.statusOrder;
    if (a.charOffset !== b.charOffset) return a.charOffset - b.charOffset;
    return a.id.localeCompare(b.id);
  });

  return rawQuestions.map(({ statusOrder: _so, charOffset: _co, ...rest }, idx) => ({
    ...rest,
    rank: idx + 1,
  }));
}

// ============================================================================
// STAGE 4: reconcileStateWithProvenance()
// Populates brief fields & deliverables checklist with strict provenance locks.
// NEVER overwrites a USER_EDITED field during re-audit or reply application.
// ============================================================================
export function createDefaultBriefFields(): Record<BriefFieldKey, BriefField> {
  return {
    deliverableType: {
      key: 'deliverableType',
      label: 'Deliverable Type',
      pillar: 'DELIVERABLE',
      isCorePillar: true,
      value: 'To be confirmed',
      defaultPlaceholder: 'To be confirmed',
      provenance: 'UNRESOLVED',
      locked: false,
      sourceQuote: null,
      sourceSpan: null,
    },
    pagesOrScope: {
      key: 'pagesOrScope',
      label: 'Pages & Structure',
      pillar: 'PAGES_SCOPE',
      isCorePillar: true,
      value: 'To be confirmed',
      defaultPlaceholder: 'To be confirmed',
      provenance: 'UNRESOLVED',
      locked: false,
      sourceQuote: null,
      sourceSpan: null,
    },
    coreFeatures: {
      key: 'coreFeatures',
      label: 'Core Functionality',
      pillar: 'FUNCTIONALITY',
      isCorePillar: true,
      value: 'To be confirmed',
      defaultPlaceholder: 'To be confirmed',
      provenance: 'UNRESOLVED',
      locked: false,
      sourceQuote: null,
      sourceSpan: null,
    },
    contentOwnership: {
      key: 'contentOwnership',
      label: 'Content & Asset Ownership',
      pillar: 'CONTENT_ASSETS',
      isCorePillar: true,
      value: 'To be confirmed',
      defaultPlaceholder: 'To be confirmed',
      provenance: 'UNRESOLVED',
      locked: false,
      sourceQuote: null,
      sourceSpan: null,
    },
    timeline: {
      key: 'timeline',
      label: 'Target Timeline',
      pillar: 'TIMELINE',
      isCorePillar: true,
      value: 'To be confirmed',
      defaultPlaceholder: 'To be confirmed',
      provenance: 'UNRESOLVED',
      locked: false,
      sourceQuote: null,
      sourceSpan: null,
    },
    definitionOfDone: {
      key: 'definitionOfDone',
      label: 'Definition of Done',
      pillar: 'DEFINITION_OF_DONE',
      isCorePillar: true,
      value: 'To be confirmed',
      defaultPlaceholder: 'To be confirmed',
      provenance: 'UNRESOLVED',
      locked: false,
      sourceQuote: null,
      sourceSpan: null,
    },
    exclusions: {
      key: 'exclusions',
      label: 'Explicit Exclusions',
      pillar: 'EXCLUSIONS',
      isCorePillar: false,
      value: 'None stated',
      defaultPlaceholder: 'None stated',
      provenance: 'UNRESOLVED',
      locked: false,
      sourceQuote: null,
      sourceSpan: null,
    },
    styleDirection: {
      key: 'styleDirection',
      label: 'Style & Quality Notes',
      pillar: 'STYLE_QUALITY',
      isCorePillar: false,
      value: 'To be confirmed',
      defaultPlaceholder: 'To be confirmed',
      provenance: 'UNRESOLVED',
      locked: false,
      sourceQuote: null,
      sourceSpan: null,
    },
  };
}

function buildAuditedBriefFields(findings: AuditFinding[]): Record<BriefFieldKey, BriefField> {
  const fields = createDefaultBriefFields();

  // 1. Deliverable Type
  const deliv = findings.find((f) => f.pillar === 'DELIVERABLE' && f.status === 'CONFIRMED');
  if (deliv && deliv.quote) {
    fields.deliverableType = {
      ...fields.deliverableType,
      value: deliv.quote,
      provenance: 'QUOTE_VERIFIED',
      sourceQuote: deliv.quote,
      sourceSpan: deliv.span,
    };
  }

  // 2. Pages & Structure
  const pageCount = findings.find((f) => f.pillar === 'PAGES_SCOPE' && f.status === 'CONFIRMED');
  const missingPageNames = findings.find((f) => f.slotKey === 'MISSING_PAGE_NAMES');
  if (pageCount && pageCount.quote) {
    fields.pagesOrScope = {
      ...fields.pagesOrScope,
      value: missingPageNames
        ? `${pageCount.quote} (page names: To be confirmed)`
        : pageCount.quote,
      provenance: 'QUOTE_VERIFIED',
      sourceQuote: pageCount.quote,
      sourceSpan: pageCount.span,
    };
  }

  // 3. Core Functionality
  const confirmedFeats = findings.filter(
    (f) => f.pillar === 'FUNCTIONALITY' && f.status === 'CONFIRMED' && f.quote
  );
  if (confirmedFeats.length > 0) {
    const hasOnlyPartial = confirmedFeats.every((f) => Boolean(f.meta?.isPartialCapability));
    const joined = confirmedFeats.map((f) => f.quote).join(', ');
    fields.coreFeatures = {
      ...fields.coreFeatures,
      value: hasOnlyPartial ? `${joined} (workflow details: To be confirmed)` : joined,
      provenance: 'QUOTE_VERIFIED',
      sourceQuote: confirmedFeats[0].quote,
      sourceSpan: confirmedFeats[0].span,
    };
  }

  // 4. Content & Asset Ownership
  const confirmedContent = findings.filter(
    (f) => f.pillar === 'CONTENT_ASSETS' && f.status === 'CONFIRMED' && f.quote
  );
  const missingContent = findings.find((f) => f.slotKey === 'MISSING_CONTENT_OWNERSHIP');
  if (confirmedContent.length > 0) {
    const joined = confirmedContent.map((f) => f.quote).join('; ');
    fields.contentOwnership = {
      ...fields.contentOwnership,
      value: missingContent ? `${joined} (remaining assets/copy: To be confirmed)` : joined,
      provenance: 'QUOTE_VERIFIED',
      sourceQuote: confirmedContent[0].quote,
      sourceSpan: confirmedContent[0].span,
    };
  }

  // 5. Target Timeline
  const conflict = findings.find((f) => f.status === 'CONFLICT');
  const hardDate = findings.find(
    (f) => f.pillar === 'TIMELINE' && f.status === 'CONFIRMED' && f.quote
  );
  if (conflict) {
    fields.timeline = {
      ...fields.timeline,
      value: 'To be confirmed',
      provenance: 'UNRESOLVED',
      sourceQuote: conflict.quote,
      sourceSpan: conflict.span,
      conflictWarning: conflict.ambiguityNote,
    };
  } else if (hardDate && hardDate.quote) {
    fields.timeline = {
      ...fields.timeline,
      value: hardDate.quote,
      provenance: 'QUOTE_VERIFIED',
      sourceQuote: hardDate.quote,
      sourceSpan: hardDate.span,
    };
  }

  // 6. Definition of Done
  const doneFindings = findings.filter(
    (f) => f.pillar === 'DEFINITION_OF_DONE' && f.status === 'CONFIRMED' && f.quote
  );
  if (doneFindings.length > 0) {
    fields.definitionOfDone = {
      ...fields.definitionOfDone,
      value: doneFindings.map((f) => f.quote).join('; '),
      provenance: 'QUOTE_VERIFIED',
      sourceQuote: doneFindings[0].quote,
      sourceSpan: doneFindings[0].span,
    };
  }

  // 7. Explicit Exclusions
  const exclusions = findings.filter(
    (f) => f.pillar === 'EXCLUSIONS' && f.polarity === 'excluded' && f.quote
  );
  if (exclusions.length > 0) {
    fields.exclusions = {
      ...fields.exclusions,
      value: exclusions.map((f) => f.quote).join('; '),
      provenance: 'QUOTE_VERIFIED',
      sourceQuote: exclusions[0].quote,
      sourceSpan: exclusions[0].span,
    };
  }

  // 8. Style & Quality Notes (unclear terms remain "To be confirmed" — never falsely verified!)
  const styleFindings = findings.filter((f) => f.pillar === 'STYLE_QUALITY' && f.quote);
  if (styleFindings.length > 0) {
    fields.styleDirection = {
      ...fields.styleDirection,
      value: 'To be confirmed',
      provenance: 'UNRESOLVED',
      sourceQuote: styleFindings[0].quote,
      sourceSpan: styleFindings[0].span,
      conflictWarning: `Unclarified terms in message: ${styleFindings
        .map((s) => `"${s.quote}"`)
        .join(', ')}`,
    };
  }

  return fields;
}

export function buildDeliverablesChecklist(
  fields: Record<BriefFieldKey, BriefField>,
  findings: AuditFinding[]
): DeliverableChecklistItem[] {
  const items: DeliverableChecklistItem[] = [];
  const coreKeys: BriefFieldKey[] = [
    'deliverableType',
    'pagesOrScope',
    'coreFeatures',
    'contentOwnership',
    'timeline',
    'definitionOfDone',
  ];

  for (const key of coreKeys) {
    const field = fields[key];
    const isConflict = Boolean(field.conflictWarning) && field.provenance === 'UNRESOLVED';
    const isResolved =
      field.provenance !== 'UNRESOLVED' &&
      field.value !== 'To be confirmed' &&
      !field.value.includes('To be confirmed');

    items.push({
      id: `chk_${key}`,
      label: `${field.label}: ${field.value}`,
      pillarLabel: PILLAR_LABELS[field.pillar],
      checked: isResolved,
      provenance: field.provenance,
      status: isConflict
        ? 'CONFLICT'
        : isResolved
        ? 'READY'
        : 'NEEDS_CLARIFICATION',
      quote: field.sourceQuote,
      span: field.sourceSpan,
    });
  }

  // Add explicit exclusions as clearly separated out-of-scope guardrails
  const exclusionFindings = findings.filter(
    (f) => f.pillar === 'EXCLUSIONS' && f.polarity === 'excluded' && f.quote
  );
  for (const ex of exclusionFindings) {
    items.push({
      id: `chk_ex_${ex.id}`,
      label: `Out of Scope (Confirmed Exclusion): ${ex.quote}`,
      pillarLabel: 'Exclusion Guard',
      checked: true,
      provenance: 'QUOTE_VERIFIED',
      status: 'EXCLUDED',
      quote: ex.quote,
      span: ex.span,
    });
  }

  return items;
}

export function reconcileStateWithProvenance(
  findings: AuditFinding[],
  existingFields: Record<BriefFieldKey, BriefField> | null,
  replyUpdate?: ReplyUpdate
): ReconciledState {
  const freshFields = buildAuditedBriefFields(findings);
  const reconciledFields = { ...freshFields };
  let lockedOverwriteAttempt: ReconciledState['lockedOverwriteAttempt'] = null;

  // Preserve USER_EDITED locks (and existing CLIENT_REPLY entries if re-auditing same brief)
  if (existingFields) {
    for (const key of Object.keys(reconciledFields) as BriefFieldKey[]) {
      const prev = existingFields[key];
      if (!prev) continue;
      if (prev.provenance === 'USER_EDITED' && prev.locked) {
        reconciledFields[key] = { ...prev };
      } else if (prev.provenance === 'CLIENT_REPLY') {
        reconciledFields[key] = { ...prev };
      }
    }
  }

  // Apply explicit Client Reply if provided
  if (replyUpdate && replyUpdate.replyText.trim().length > 0) {
    const target = reconciledFields[replyUpdate.targetFieldKey];
    if (target.provenance === 'USER_EDITED' && target.locked) {
      lockedOverwriteAttempt = {
        fieldKey: target.key,
        fieldLabel: target.label,
        attemptedReply: replyUpdate.replyText.trim(),
      };
    } else {
      reconciledFields[replyUpdate.targetFieldKey] = {
        ...target,
        previousValue: target.value,
        value: replyUpdate.replyText.trim(),
        provenance: 'CLIENT_REPLY',
        locked: false,
        conflictWarning: undefined,
      };
    }
  }

  const checklist = buildDeliverablesChecklist(reconciledFields, findings);

  return {
    fields: reconciledFields,
    checklist,
    lockedOverwriteAttempt,
  };
}

// ============================================================================
// UNCLAIMED TEXT DETECTOR
// Surfaces any meaningful clauses in rawInput not covered by verified spans
// or stripped chat noise so creative wording is never silently dropped.
// ============================================================================
const FILLER_ONLY_REGEX =
  /^[\s,.;:!?()[\]\-–—/+&]+$|^(?:build|need|want|looking\s+for|make\s+it|a|an|the|with|and|or|to|for|in|of|by|on|at|though|but|however|please|we|i|need\s+a|build\s+a|looking\s+for\s+an?|and\s+make\s+it|launch|also|just|really|very|would\s+like\s+a?|\s|,|;|\.)+$/i;

export function computeUnclaimedSegments(
  rawInput: string,
  offsetMap: OffsetMapResult,
  findings: AuditFinding[]
): UnclaimedSegment[] {
  if (!rawInput.trim()) return [];
  const covered = new Uint8Array(rawInput.length);

  // Mark stripped noise spans as covered
  for (const s of offsetMap.strippedSpans) {
    for (let i = s.start; i < s.end && i < rawInput.length; i++) {
      covered[i] = 1;
    }
  }

  // Mark all verified finding spans and conflict spans as covered
  for (const f of findings) {
    if (f.span) {
      const [start, end] = f.span;
      for (let i = start; i < end && i < rawInput.length; i++) {
        covered[i] = 1;
      }
    }
    if (f.conflictSpans) {
      for (const cs of f.conflictSpans) {
        for (let i = cs.span[0]; i < cs.span[1] && i < rawInput.length; i++) {
          covered[i] = 1;
        }
      }
    }
  }

  const segments: UnclaimedSegment[] = [];
  let idx = 0;
  let segSeq = 1;

  while (idx < rawInput.length) {
    if (covered[idx] === 1) {
      idx++;
      continue;
    }
    const start = idx;
    while (idx < rawInput.length && covered[idx] === 0) {
      idx++;
    }
    const rawSlice = rawInput.slice(start, idx);
    // Trim leading/trailing punctuation and whitespace while preserving exact raw offsets
    const leadMatch = rawSlice.match(/^[\s,.;:!?()[\]\-–—]+/);
    const trailMatch = rawSlice.match(/[\s,.;:!?()[\]\-–—]+$/);
    const trimmedStart = start + (leadMatch ? leadMatch[0].length : 0);
    const trimmedEnd = idx - (trailMatch ? trailMatch[0].length : 0);

    if (trimmedEnd <= trimmedStart) continue;
    const text = rawInput.slice(trimmedStart, trimmedEnd);

    // Filter out pure grammar glue / short stop-word bridges ("Build a", "with", "and make it", "launch")
    if (text.length < 3 || FILLER_ONLY_REGEX.test(text)) continue;

    // Also skip if every word in the leftover snippet is a pure connector/verb glue word
    const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
    const glueWords = new Set([
      'a',
      'an',
      'the',
      'and',
      'or',
      'with',
      'for',
      'to',
      'in',
      'on',
      'at',
      'by',
      'of',
      'need',
      'want',
      'build',
      'make',
      'it',
      'looking',
      'launch',
      'though',
      'but',
      'however',
      'please',
      'we',
      'i',
      'our',
      'my',
      'is',
      'are',
      'be',
      'if',
      'can',
      'you',
      'us',
      'this',
      'that',
      'just',
      'also',
      'hi',
      'hey',
      'hello',
      'thanks',
      'thank',
    ]);
    const hasSubstantiveWord = words.some((w) => !glueWords.has(w));
    if (!hasSubstantiveWord) continue;

    segments.push({
      id: `unclaimed_${segSeq++}`,
      text,
      span: [trimmedStart, trimmedEnd],
    });
  }

  return segments;
}

// ============================================================================
// MASTER PIPELINE ENTRY POINT
// ============================================================================
export function runEpistemicPipeline(
  rawInput: string,
  existingFields?: Record<BriefFieldKey, BriefField> | null
): PipelineResult {
  const offsetMap = normalizeNoise(rawInput);
  const candidates = extractTypedSlots(offsetMap);
  const findings = verifyDualGate(candidates, offsetMap);
  const questions = scoreAndRankQuestions(findings);
  const reconciled = reconcileStateWithProvenance(findings, existingFields ?? null);
  const unclaimedSegments = computeUnclaimedSegments(rawInput, offsetMap, findings);

  const gate1Checked = findings.filter((f) => f.status !== 'MISSING').length;
  const gate1Passed = findings.filter((f) => f.status !== 'MISSING' && f.gate1Verified).length;

  const confirmedCount = findings.filter(
    (f) => f.status === 'CONFIRMED' && f.polarity !== 'excluded'
  ).length;
  const exclusionsCount = findings.filter(
    (f) => f.pillar === 'EXCLUSIONS' && f.polarity === 'excluded'
  ).length;
  const conflictCount = findings.filter((f) => f.status === 'CONFLICT').length;
  const unclearCount = findings.filter((f) => f.status === 'UNCLEAR').length;
  const missingCount = findings.filter((f) => f.status === 'MISSING').length;

  const missingPillarSet = new Set(
    findings.filter((f) => f.status === 'MISSING').map((f) => f.pillar)
  );
  const conflictPillarSet = new Set(
    findings.filter((f) => f.status === 'CONFLICT').map((f) => f.pillar)
  );

  const corePillarsSatisfied =
    rawInput.trim().length === 0
      ? 0
      : CORE_PILLARS.filter((p) => !missingPillarSet.has(p) && !conflictPillarSet.has(p)).length;

  return {
    offsetMap,
    candidates,
    findings,
    questions,
    unclaimedSegments,
    reconciled,
    trace: {
      rawLength: rawInput.length,
      cleanedLength: offsetMap.cleaned.length,
      strippedCount: offsetMap.strippedSpans.length,
      candidatesExtracted: candidates.length,
      gate1Checked,
      gate1Passed,
      confirmedCount,
      conflictCount,
      unclearCount,
      missingCount,
      exclusionsCount,
      questionsGenerated: questions.length,
      corePillarsSatisfied,
      totalCorePillars: CORE_PILLARS.length,
    },
  };
}
