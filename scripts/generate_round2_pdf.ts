import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const OUTPUT_PATH = path.resolve(
  process.cwd(),
  'public/BriefReady_Round2_Submission.pdf'
);

const FONTS = {
  regular: '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  bold: '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  italic: '/usr/share/fonts/truetype/noto/NotoSans-Italic.ttf',
  mono: '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf',
  monoBold: '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf',
};

const COLORS = {
  navy: '#0F2942',
  navyLight: '#1A3A5C',
  teal: '#0D7680',
  tealSoft: '#EBF6F7',
  tealBorder: '#B7DFE3',
  ink: '#0F172A',
  slate: '#334155',
  muted: '#64748B',
  border: '#CBD5E1',
  borderLight: '#E2E8F0',
  surface: '#F8FAFC',
  white: '#FFFFFF',
  emerald: '#15803D',
  emeraldSoft: '#ECFDF5',
  amber: '#B45309',
  amberSoft: '#FFFBEB',
  amberBorder: '#FCD34D',
  crimson: '#B91C1C',
  crimsonSoft: '#FEF2F2',
  crimsonBorder: '#FECACA',
};

const PAGE_W = 595.28; // A4 width in pt
const PAGE_H = 841.89; // A4 height in pt
const MARGIN_X = 40;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FOOTER_Y = PAGE_H - 30;

function ensureDir(filePath: string) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function drawSectionHeading(
  doc: PDFKit.PDFDocument,
  num: string,
  title: string,
  y: number
): number {
  doc
    .save()
    .rect(MARGIN_X, y + 1, 3.5, 13)
    .fill(COLORS.teal)
    .restore();

  doc
    .font('Bold')
    .fontSize(11.5)
    .fillColor(COLORS.navy)
    .text(`${num}. ${title}`, MARGIN_X + 10, y, { width: CONTENT_W - 10 });

  const nextY = y + 19;
  doc
    .save()
    .moveTo(MARGIN_X, nextY - 2)
    .lineTo(MARGIN_X + CONTENT_W, nextY - 2)
    .lineWidth(0.6)
    .strokeColor(COLORS.borderLight)
    .stroke()
    .restore();

  return nextY + 4;
}

function drawCallout(
  doc: PDFKit.PDFDocument,
  y: number,
  opts: {
    title: string;
    body: string;
    bg: string;
    border: string;
    titleColor: string;
    accentColor: string;
  }
): number {
  const padX = 10;
  const padY = 6.5;
  const innerW = CONTENT_W - padX * 2 - 4;

  doc.font('Bold').fontSize(8.2);
  const titleH = doc.heightOfString(opts.title, { width: innerW });
  doc.font('Regular').fontSize(7.8);
  const bodyH = doc.heightOfString(opts.body, { width: innerW, lineGap: 1.4 });
  const boxH = padY * 2 + titleH + bodyH + 2.5;

  doc
    .save()
    .roundedRect(MARGIN_X, y, CONTENT_W, boxH, 4)
    .fillAndStroke(opts.bg, opts.border)
    .rect(MARGIN_X, y, 3.5, boxH)
    .fill(opts.accentColor)
    .restore();

  doc
    .font('Bold')
    .fontSize(8.2)
    .fillColor(opts.titleColor)
    .text(opts.title, MARGIN_X + padX + 2, y + padY, { width: innerW });

  doc
    .font('Regular')
    .fontSize(7.8)
    .fillColor(COLORS.slate)
    .text(opts.body, MARGIN_X + padX + 2, y + padY + titleH + 2.5, {
      width: innerW,
      lineGap: 1.4,
    });

  return y + boxH + 6;
}

interface TableColumn {
  header: string;
  width: number;
  mono?: boolean;
  bold?: boolean;
}

function drawTable(
  doc: PDFKit.PDFDocument,
  startY: number,
  columns: TableColumn[],
  rows: string[][],
  opts?: { fontSize?: number; padY?: number; headerBg?: string }
): number {
  const fontSize = opts?.fontSize ?? 7.6;
  const padY = opts?.padY ?? 4.5;
  const padX = 6;
  const headerBg = opts?.headerBg ?? COLORS.navy;
  let y = startY;

  // Header row
  doc.font('Bold').fontSize(fontSize);
  let headerH = 0;
  columns.forEach((col) => {
    const h = doc.heightOfString(col.header, { width: col.width - padX * 2 });
    if (h > headerH) headerH = h;
  });
  headerH += padY * 2 + 1;

  doc.save().rect(MARGIN_X, y, CONTENT_W, headerH).fill(headerBg).restore();

  let x = MARGIN_X;
  columns.forEach((col) => {
    doc
      .font('Bold')
      .fontSize(fontSize)
      .fillColor(COLORS.white)
      .text(col.header, x + padX, y + padY, {
        width: col.width - padX * 2,
      });
    x += col.width;
  });
  y += headerH;

  // Data rows
  rows.forEach((row, rIdx) => {
    let rowH = 0;
    columns.forEach((col, cIdx) => {
      const text = row[cIdx] ?? '';
      doc
        .font(col.mono ? 'Mono' : col.bold ? 'Bold' : 'Regular')
        .fontSize(col.mono ? fontSize - 0.3 : fontSize);
      const h = doc.heightOfString(text, {
        width: col.width - padX * 2,
        lineGap: 1.4,
      });
      if (h > rowH) rowH = h;
    });
    rowH += padY * 2;

    const bg = rIdx % 2 === 1 ? COLORS.surface : COLORS.white;
    doc
      .save()
      .rect(MARGIN_X, y, CONTENT_W, rowH)
      .fill(bg)
      .moveTo(MARGIN_X, y + rowH)
      .lineTo(MARGIN_X + CONTENT_W, y + rowH)
      .lineWidth(0.5)
      .strokeColor(COLORS.borderLight)
      .stroke()
      .restore();

    let cx = MARGIN_X;
    columns.forEach((col, cIdx) => {
      const text = row[cIdx] ?? '';
      doc
        .font(col.mono ? 'Mono' : col.bold ? 'Bold' : 'Regular')
        .fontSize(col.mono ? fontSize - 0.3 : fontSize)
        .fillColor(col.bold ? COLORS.navy : COLORS.slate)
        .text(text, cx + padX, y + padY, {
          width: col.width - padX * 2,
          lineGap: 1.4,
        });
      cx += col.width;
    });

    y += rowH;
  });

  // Outer border
  doc
    .save()
    .rect(MARGIN_X, startY, CONTENT_W, y - startY)
    .lineWidth(0.6)
    .strokeColor(COLORS.border)
    .stroke()
    .restore();

  return y + 9;
}

function drawRunningHeaderAndFooter(
  doc: PDFKit.PDFDocument,
  pageNum: number,
  totalPages: number
) {
  if (pageNum > 1) {
    doc
      .save()
      .font('Bold')
      .fontSize(7.5)
      .fillColor(COLORS.navy)
      .text('BriefReady — Round 2 Technical & Product Submission', MARGIN_X, 18)
      .font('Regular')
      .fillColor(COLORS.muted)
      .text('CodeCrafters India 2026 · Round 2 (The Build)', MARGIN_X, 18, {
        width: CONTENT_W,
        align: 'right',
      })
      .moveTo(MARGIN_X, 30)
      .lineTo(MARGIN_X + CONTENT_W, 30)
      .lineWidth(0.6)
      .strokeColor(COLORS.teal)
      .stroke()
      .restore();
  }

  doc
    .save()
    .moveTo(MARGIN_X, FOOTER_Y - 6)
    .lineTo(MARGIN_X + CONTENT_W, FOOTER_Y - 6)
    .lineWidth(0.5)
    .strokeColor(COLORS.borderLight)
    .stroke()
    .font('Regular')
    .fontSize(7.4)
    .fillColor(COLORS.muted)
    .text(
      'BriefReady · Samiksha Singh (Team Quantum Chaos) · 100% Client-Side Deterministic Engine',
      MARGIN_X,
      FOOTER_Y,
      { lineBreak: false }
    )
    .font('Bold')
    .fillColor(COLORS.navy)
    .text(`Page ${pageNum} of ${totalPages}`, MARGIN_X, FOOTER_Y, {
      width: CONTENT_W,
      align: 'right',
      lineBreak: false,
    })
    .restore();
}

function generatePdf() {
  ensureDir(OUTPUT_PATH);

  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 20, bottom: 10, left: MARGIN_X, right: MARGIN_X },
    bufferPages: true,
    info: {
      Title: 'BriefReady — Round 2 Technical & Product Submission',
      Author: 'Samiksha Singh (Team Quantum Chaos)',
      Subject: 'CodeCrafters India 2026 Round 2 — Pre-Flight Scope Firewall & Assumption-Risk Brief Compiler',
    },
  });

  doc.registerFont('Regular', FONTS.regular);
  doc.registerFont('Bold', FONTS.bold);
  doc.registerFont('Italic', FONTS.italic);
  doc.registerFont('Mono', FONTS.mono);
  doc.registerFont('MonoBold', FONTS.monoBold);

  const stream = fs.createWriteStream(OUTPUT_PATH);
  doc.pipe(stream);

  // ==========================================================================
  // PAGE 1: BANNER, EXECUTIVE OVERVIEW & PILLAR / SLOT ARCHITECTURE
  // ==========================================================================
  const bannerH = 104;
  doc.save().rect(0, 0, PAGE_W, bannerH).fill(COLORS.navy).restore();
  doc.save().rect(0, bannerH, PAGE_W, 3.5).fill(COLORS.teal).restore();

  doc
    .font('Bold')
    .fontSize(7.2)
    .fillColor('#7DD3FC')
    .text(
      'CODECRAFTERS INDIA 2026  ·  ROUND 2 — THE BUILD  ·  TECHNICAL & PRODUCT SUBMISSION',
      MARGIN_X,
      13
    );

  doc
    .font('Bold')
    .fontSize(14.5)
    .fillColor(COLORS.white)
    .text('BriefReady — Round 2 Technical & Product Submission', MARGIN_X, 26, {
      width: CONTENT_W,
    });

  doc
    .font('Regular')
    .fontSize(8.2)
    .fillColor('#CBD5E1')
    .text(
      'Pre-Flight Scope Firewall & Assumption-Risk Brief Compiler: quote-verified requirement auditing, closed-form question ranking, and provenance-locked client reply reconciliation.',
      MARGIN_X,
      46,
      { width: CONTENT_W, lineGap: 1.3 }
    );

  // 4-column metadata strip inside header banner
  const metaY = 73;
  const metaCols = [
    { label: 'PARTICIPANT / TEAM', val: 'Samiksha Singh · Quantum Chaos' },
    { label: 'EXECUTION MODEL', val: '100% Browser-Local · Zero APIs' },
    { label: 'VERIFICATION CORE', val: 'Dual-Gate + 5-Token Polarity' },
    { label: 'STATE INTEGRITY', val: 'Immutable Anchor + Edit Lock' },
  ];
  const metaW = CONTENT_W / 4;
  metaCols.forEach((m, idx) => {
    const mx = MARGIN_X + idx * metaW;
    doc
      .save()
      .rect(mx, metaY, metaW - 5, 22)
      .fill(COLORS.navyLight)
      .restore();
    doc
      .font('Bold')
      .fontSize(5.9)
      .fillColor('#7DD3FC')
      .text(m.label, mx + 5, metaY + 3.5, { width: metaW - 14 });
    doc
      .font('Regular')
      .fontSize(6.3)
      .fillColor(COLORS.white)
      .text(m.val, mx + 5, metaY + 12, { width: metaW - 14 });
  });

  let y = bannerH + 12;

  // SECTION 1
  y = drawSectionHeading(
    doc,
    '1',
    'Problem Definition, Epistemic Philosophy & Round 2 Scope',
    y
  );

  doc
    .font('Regular')
    .fontSize(8.1)
    .fillColor(COLORS.slate)
    .text(
      'Freelancers, solo developers, and small product studios rarely begin engagements with structured specifications. Work starts from informal chat threads, direct messages, or email such as "Build a modern website quickly" or "Need landing page live Friday, though team won\'t send final text until Monday." The core failure is not merely missing fields—it is silent commitment. Guessing blanks manually, or running unconstrained LLM brief generators that invent plausible sitemaps, timelines, and integrations, converts unverified assumptions into implicit client promises that cause unpaid revisions and delivery disputes.',
      MARGIN_X,
      y,
      { width: CONTENT_W, lineGap: 1.4 }
    );
  y = doc.y + 5;

  y = drawCallout(doc, y, {
    title: 'Core Epistemic Rule (Enforced Deterministically in Round 2 Code)',
    body:
      'Every populated field in a BriefReady project brief must trace strictly to (1) a Gate-1 & Gate-2 verified verbatim client quote (QUOTE_VERIFIED), (2) an explicit client reply applied via a prioritized clarifying question (CLIENT_REPLY), or (3) a locked manual builder edit (USER_EDITED). Any unsettled field defaults strictly to "To be confirmed" (or "None stated" for explicit exclusions). BriefReady never invents page names, features, timelines, or acceptance criteria.',
    bg: COLORS.tealSoft,
    border: COLORS.tealBorder,
    titleColor: COLORS.navy,
    accentColor: COLORS.teal,
  });

  // SECTION 2
  y = drawSectionHeading(
    doc,
    '2',
    'Pillar & Slot Architecture (Accurate Codebase Disclosure)',
    y
  );

  doc
    .font('Regular')
    .fontSize(8.0)
    .fillColor(COLORS.slate)
    .text(
      'In the implemented Round 2 engine (src/engine/pipeline.ts), BriefReady tracks 6 core scope pillars required for kickoff readiness plus 2 boundary/modifier pillars—mapped cleanly across 8 editable brief fields. Each finding is classified into one of four states: CONFIRMED (passes both Gate 1 and Gate 2), UNCLEAR (polysemous, subjective, vague timeline, or hedged/conditional), CONFLICT (cross-clause causal dependency clash), or MISSING (core pillar lacks complete confirmed evidence).',
      MARGIN_X,
      y,
      { width: CONTENT_W, lineGap: 1.4 }
    );
  y = doc.y + 5;

  y = drawTable(
    doc,
    y,
    [
      { header: 'Pillar (Code Enum)', width: 108, mono: true },
      { header: 'Brief Field & Role', width: 96, bold: true },
      { header: 'Evidence Required for CONFIRMED', width: 162 },
      { header: 'Non-Confirmed Handling (UNCLEAR / CONFLICT / MISSING)', width: 149.28 },
    ],
    [
      [
        'DELIVERABLE\n(Core 1/6)',
        'Deliverable Type\n(deliverableType)',
        'Explicit product noun (website, landing page, booking app, waitlist site) + optional stack/domain.',
        'MISSING if no deliverable noun exists; negated deliverables route to EXCLUSIONS.',
      ],
      [
        'PAGES_SCOPE\n(Core 2/6)',
        'Pages & Structure\n(pagesOrScope)',
        'Explicit numeric/word count (1-page, 4-page, five pages). Multi-page counts also check page names.',
        'Vague counts ("multi-page") → UNCLEAR. Count >1 without titles flags MISSING_PAGE_NAMES.',
      ],
      [
        'FUNCTIONALITY\n(Core 3/6)',
        'Core Functionality\n(coreFeatures)',
        'Explicit features/sections (hero + email form, auth, search). Positive polarity in 5-token window.',
        'Hedged ("maybe add Stripe later") → UNCLEAR. Domain noun alone ("booking app") flags workflow gap.',
      ],
      [
        'CONTENT_ASSETS\n(Core 4/6)',
        'Content & Assets\n(contentOwnership)',
        'Explicit ownership covering both copy/text AND visual assets/logo ("client supplies copy & logo").',
        'Partial clues ("we\'ll share logo") confirm visual asset but flag MISSING copy ownership.',
      ],
      [
        'TIMELINE\n(Core 5/6)',
        'Target Timeline\n(timeline)',
        'Verifiable calendar date ("due Oct 15", "2026-11-20", "10/15") with no asset-arrival conflict.',
        'Vague urgency ("quickly", "asap", "next month") → UNCLEAR; launch before asset ETA → CONFLICT.',
      ],
      [
        'DEFINITION_OF_DONE\n(Core 6/6)',
        'Definition of Done\n(definitionOfDone)',
        'Explicit acceptance/handoff criteria ("done = deployed on Vercel + mobile tested", QA sign-off).',
        'MISSING whenever deployment target, device QA, or sign-off criteria are unstated.',
      ],
      [
        'EXCLUSIONS\n(Boundary 7)',
        'Explicit Exclusions\n(exclusions)',
        'Feature/deliverable with negation in 5-token left window or trailing "not needed" ("no blog needed").',
        'Defaults to "None stated". Confirmed exclusions populate out-of-scope guardrails, never scope.',
      ],
      [
        'STYLE_QUALITY\n(Modifier 8)',
        'Style & Quality\n(styleDirection)',
        'Never auto-confirmed from adjectives alone; confirmed only via CLIENT_REPLY or USER_EDITED.',
        'Polysemous ("fast", "clean") & subjective ("modern", "simple") → UNCLEAR with candidate meanings.',
      ],
    ],
    { fontSize: 6.95, padY: 2.7 }
  );

  y = drawCallout(doc, y, {
    title: 'Why Passing Only One Verification Gate Is Insufficient for CONFIRMED Status',
    body:
      'Gate 1 alone (verbatim character match in rawInput) guarantees structural presence but not semantic commitment: "no blog needed" and "maybe add Stripe later" both match exact substrings yet must never enter positive scope. Conversely, Gate 2 alone (typed slot match on stripped text) without Gate 1 raw-offset verification risks index drift after chat-noise removal or bridged spans across stripped speaker headers, breaking source traceability. In verifyDualGate(), any candidate failing Gate 1 is blocked from CONFIRMED and demoted to UNCLEAR.',
    bg: COLORS.surface,
    border: COLORS.border,
    titleColor: COLORS.navy,
    accentColor: COLORS.navy,
  });

  // ==========================================================================
  // PAGE 2: TECHNICAL ARCHITECTURE (GROUNDED IN ACTUAL ROUND 2 IMPLEMENTATION)
  // ==========================================================================
  console.log('P1 end y:', Math.round(y), 'pages:', doc.bufferedPageRange().count);
  doc.addPage();
  y = 40;

  y = drawSectionHeading(
    doc,
    '3',
    'Technical Architecture (Grounded in Round 2 Implementation)',
    y
  );

  doc
    .font('Regular')
    .fontSize(8.2)
    .fillColor(COLORS.slate)
    .text(
      'BriefReady executes as a 100% browser-local React 19 + TypeScript application (Vite 8 + Tailwind CSS v4 + Motion) with zero backend servers, zero external API calls, and zero login walls. Every audit runs synchronously through five pure deterministic functions in src/engine/pipeline.ts, backed by static C1–C7 baseline reference fixtures (baselineFixtures.ts) and Markdown exporters (exporters.ts).',
      MARGIN_X,
      y,
      { width: CONTENT_W, lineGap: 1.6 }
    );
  y = doc.y + 7;

  // 5-Stage Pipeline Vector Diagram
  const stages = [
    { num: 'STAGE 1', fn: 'normalizeNoise()', desc: 'Pin raw text; strip chat prefixes; build cleanedToRaw[]' },
    { num: 'STAGE 2', fn: 'extractTypedSlots()', desc: 'Match closed slots + 5-token polarity & conflict check' },
    { num: 'STAGE 3', fn: 'verifyDualGate()', desc: 'Gate 1 raw slice check + Gate 2 status & missing gaps' },
    { num: 'STAGE 4', fn: 'scoreAndRank()', desc: 'Closed-form P1–P5 score + deterministic tie-breaks' },
    { num: 'STAGE 5', fn: 'reconcileState()', desc: 'Populate 8 fields + checklist; enforce USER_EDITED lock' },
  ];
  const gap = 8;
  const boxW = (CONTENT_W - gap * 4) / 5;
  const boxH = 56;
  stages.forEach((st, idx) => {
    const bx = MARGIN_X + idx * (boxW + gap);
    doc
      .save()
      .roundedRect(bx, y, boxW, boxH, 3.5)
      .fillAndStroke(idx === 2 ? COLORS.tealSoft : COLORS.surface, idx === 2 ? COLORS.teal : COLORS.border)
      .restore();
    doc
      .font('Bold')
      .fontSize(6.4)
      .fillColor(COLORS.teal)
      .text(st.num, bx + 5, y + 5, { width: boxW - 10 });
    doc
      .font('MonoBold')
      .fontSize(6.6)
      .fillColor(COLORS.navy)
      .text(st.fn, bx + 5, y + 14.5, { width: boxW - 10 });
    doc
      .font('Regular')
      .fontSize(6.6)
      .fillColor(COLORS.slate)
      .text(st.desc, bx + 5, y + 25.5, { width: boxW - 10, lineGap: 1.2 });

    if (idx < stages.length - 1) {
      const ax = bx + boxW + 1.5;
      const ay = y + boxH / 2;
      doc
        .save()
        .moveTo(ax, ay)
        .lineTo(ax + gap - 3, ay)
        .lineWidth(1)
        .strokeColor(COLORS.teal)
        .stroke()
        .restore();
    }
  });
  y += boxH + 8;

  // Subsections A–E
  const drawArchBlock = (letter: string, title: string, bullets: string[]) => {
    doc
      .font('Bold')
      .fontSize(8.5)
      .fillColor(COLORS.navy)
      .text(`${letter}. ${title}`, MARGIN_X, y, { width: CONTENT_W });
    y = doc.y + 2;
    bullets.forEach((b) => {
      doc
        .font('Regular')
        .fontSize(7.45)
        .fillColor(COLORS.slate)
        .text(`•  ${b}`, MARGIN_X + 8, y, { width: CONTENT_W - 8, lineGap: 1.1 });
      y = doc.y + 1.5;
    });
    y += 3;
  };

  drawArchBlock('A', 'Immutable Source Anchoring & Bidirectional Offset Mapping', [
    'The untouched pasted string (rawInput) is never altered or normalized in place. normalizeNoise() masks line-start chat timestamps (e.g., [10:14]), speaker headers (Client:, From:), and greetings (Hi!) into strippedSpans while preserving every remaining character index in cleanedToRaw: number[].',
    'Any pattern match at cleaned indices [cStart, cEnd) resolves back to untouched raw coordinates [cleanedToRaw[cStart], cleanedToRaw[cEnd - 1] + 1). Clicking any audit finding, question, or brief field highlights that exact [start, end) range in SourceSpanViewer.tsx and displays a live Gate-1 check: raw.slice(start, end) === quote.',
    'After auditing, computeUnclaimedSegments() masks stripped noise and verified finding spans to surface unmapped client clauses in an Unmapped Text Clauses tray—preventing silent drops without auto-promoting unverified phrases.',
  ]);

  drawArchBlock('B', 'Dual-Gate Verification & 5-Token Polarity Guard', [
    'Gate 1 (Verbatim Offset Validity): Verifies 0 ≤ rawStart < rawEnd ≤ raw.length, exact substring equality raw.slice(rawStart, rawEnd) === quote, and ensures the span does not bridge across a stripped noise prefix.',
    'Gate 2 (Typed Slot Entailment & Polarity Guard): Matches closed slot patterns and invokes evaluatePolarityWindow(), scanning up to 5 preceding tokens within the current clause (stopping at punctuation , . ; ! ? \\n) plus trailing conditional clauses.',
    'Negation tokens ("no", "not", "without", "exclude", "skip", "don\'t", "won\'t") or trailing "not needed" set polarity: "excluded" and route matches to EXCLUSIONS. Hedging tokens ("maybe", "later", "optional", "preferably", "if budget allows") set polarity: "hedged" and route matches to UNCLEAR. Cross-clause dependency checks compare launch targets against delayed asset ETAs and escalate causal inversions to CONFLICT.',
  ]);

  drawArchBlock('C', 'Deterministic Question Prioritization (Closed-Form Scoring)', [
    'Formula implemented in scoreAndRankQuestions(): PriorityScore = (BlockerWeight × 10) + BlastRadiusBonus − RedundancyPenalty.',
    'BlockerWeight ∈ {5, 4, 3, 2, 1} maps directly to tiers P1–P5: 5 (P1, 50 pts) = active contradictions & missing core functionality/deliverable; 4 (P2, 40 pts) = page/scope breakdown & Definition of Done; 3 (P3, 30 pts) = timeline/deadline; 2 (P4, 20 pts) = content/asset ownership & hedged payment/auth add-ons; 1 (P5, 10 pts) = subjective style & polysemous qualifiers.',
    'BlastRadiusBonus ∈ {0, 4, 8}: +8 when an item blocks ≥2 downstream pillars (schedule-vs-asset conflict or missing deliverable); +4 when it directly alters pricing or third-party integrations (missing core features or hedged Stripe); 0 otherwise. RedundancyPenalty ∈ {0, 5} deducts 5 pts when a parent/core pillar is already MISSING or superseded by an active CONFLICT.',
    'Fixed tie-breaking: Higher score → Status precedence (CONFLICT → MISSING → UNCLEAR) → Left-to-right raw character offset → Stable finding ID.',
  ]);

  // Concrete Numerical Scoring Example Callout (C5)
  y = drawCallout(doc, y, {
    title: 'Concrete Numerical Scoring Example — C5 ("Need landing page live Friday, though team won\'t send final text until Monday")',
    body:
      '• Rank #1 (P1 · 58 pts): Schedule-vs-Copy CONFLICT ("live Friday" vs. "team won\'t send final text until Monday") → (5 × 10) + 8 [blocks Timeline + Content] − 0 = 58 pts.\n' +
      '• Rank #2 (P1 · 54 pts): Missing Core Functionality → (5 × 10) + 4 [alters build scope/pricing] − 0 = 54 pts.\n' +
      '• Rank #3 & #4 (P2 · 40 pts each): Missing Landing Page Sections (4×10+0−0) and Missing Definition of Done (4×10+0−0), ordered deterministically by ID.\n' +
      '• Rank #5 (P3 · 25 pts): Missing Exact Calendar Dates → (3 × 10) + 0 − 5 [RedundancyPenalty: secondary to active P1 conflict] = 25 pts.\n' +
      '• Rank #6 (P4 · 20 pts): Missing Visual Assets / Branding Ownership → (2 × 10) + 0 − 0 = 20 pts.',
    bg: COLORS.amberSoft,
    border: COLORS.amberBorder,
    titleColor: '#92400E',
    accentColor: COLORS.amber,
  });

  drawArchBlock('D', 'Provenance-Locked Reconciliation & State Integrity', [
    'Every BriefField carries provenance ∈ {QUOTE_VERIFIED, CLIENT_REPLY, USER_EDITED, UNRESOLVED}, locked: boolean, optional previousValue, and sourceSpan. Applying a reply on a prioritized question updates the target field to CLIENT_REPLY and displays the inline scope delta (e.g., previously: "To be confirmed").',
    'Editing any field inline (or promoting an unmapped clause) sets provenance = "USER_EDITED" and locked = true. Re-running the audit or submitting a client reply against a locked field never overwrites it; reconcileStateWithProvenance() returns lockedOverwriteAttempt and surfaces a warning banner until the builder explicitly clicks Unlock or edits manually.',
  ]);

  drawArchBlock('E', 'Modular Workspace Architecture, Privacy & XSS Safety', [
    'Interactive Hero & 5-Section Workspace IA: An interactive laptop hero portal (LandingHero.tsx) transitions smoothly into a responsive collapsible-sidebar workspace (WorkspaceSidebar.tsx) grouping features into Overview (KPIs, benchmarks, live in-session activity), Core Workflow (Paste → Audit → Edit → Copy), Verification (Dual-Gate findings & 5-stage pipeline trace), Intelligence (static C1–C7 Silent-Guess Baseline Comparison & risk guardrails), and Prioritisation (P1–P5 ranked questions & inline replies).',
    'Zero-API Privacy & Strict XSS Safety: Zero network requests occur during analysis. Exports copy Markdown Brief, Checklist, Client Questions, or Full Package via clipboard API with a read-only DOM fallback. SourceSpanViewer.tsx renders rawInput strictly as React text nodes and <mark> spans—never innerHTML or dangerouslySetInnerHTML.',
  ]);

  // ==========================================================================
  // PAGE 3: BENCHMARK EVIDENCE & SIMULATION VS. REAL TESTING SEPARATION
  // ==========================================================================
  console.log('P2 end y:', Math.round(y), 'pages:', doc.bufferedPageRange().count);
  doc.addPage();
  y = 40;

  y = drawSectionHeading(
    doc,
    '4',
    'Benchmark Evidence & Simulation vs. Real-World Validation Separation',
    y
  );

  y = drawCallout(doc, y, {
    title: 'Honest Evidence Boundary: Constructed Benchmark Simulation vs. Practitioner Field Testing',
    body:
      'All benchmark cases below (C1–C7 presets built into the Round 2 app plus the C8 interactive reply & lock test on C1) are constructed regression prompts authored to test specific failure modes—not independent field research or real client telemetry. The in-app Silent-Guess Baseline Comparison (src/engine/baselineFixtures.ts, under Intelligence) uses curated static fixtures for C1–C7 with zero live LLM API calls. No practitioner accuracy percentages, time-saved metrics, or user survey figures are claimed in Round 2.',
    bg: COLORS.crimsonSoft,
    border: COLORS.crimsonBorder,
    titleColor: COLORS.crimson,
    accentColor: COLORS.crimson,
  });

  y = drawTable(
    doc,
    y,
    [
      { header: 'Case & Input Prompt', width: 148, bold: true },
      { header: 'Verified Round 2 Deterministic Output', width: 215 },
      { header: 'Unconstrained LLM Baseline Failure Mode', width: 152.28 },
    ],
    [
      [
        'C1 · Sparse Prompt\n"Build a modern website quickly"',
        'CONFIRMED: "website" [15,22). UNCLEAR: "modern" [8,14), "quickly" [23,30). MISSING: Pages, features, content, exact date, done (1/6 core). Generates 6 ranked questions (P1–P5); all unsettled fields remain "To be confirmed".',
        'Silent Invention: Fabricates a 5-page sitemap (Home, About, Services, Blog, Contact) and a 2-week schedule as confirmed scope.',
      ],
      [
        'C2 · Chat Noise + Exclusion\n"[10:14] Client: Hi! Need a simple 4-page portfolio site, no blog needed, launch asap"',
        'Strips "[10:14] Client: " [0,16) + "Hi! " [16,20) with raw offsets intact. CONFIRMED: "4-page portfolio site" [34,55), "4-page" [34,40). EXCLUDED: "no blog needed" [57,71) → Exclusions field & out-of-scope guardrail. UNCLEAR: "simple", "asap". MISSING: Page names, features, content, date, done.',
        'Invention & Negation Misread: Guesses exact page titles (Work, Bio, Resume, Contact) or mishandles "blog" as a feature keyword.',
      ],
      [
        'C3 · Polysemous Term\n"Build a website with five pages, preferably modern, and make it fast"',
        'CONFIRMED: "website" [8,15), "five pages" [21,31). UNCLEAR: "preferably modern" [33,50) (hedged subjective), "fast" [64,68) with both meanings surfaced (runtime load speed vs. expedited build turnaround). MISSING: Page names, features, content, date, done.',
        'Silent Disambiguation: Silently guesses "fast" means Core Web Vitals optimization and invents an expedited 7-day timeline.',
      ],
      [
        'C4 · Partial Asset Clue\n"Looking for an appointment booking app for our clinic by next month, we\'ll share logo"',
        'CONFIRMED: "appointment booking app for our clinic" [15,53), partial capability "appointment booking" [15,34), client visual asset "we\'ll share logo" [69,85). UNCLEAR: "by next month" [54,67). MISSING: Pages/screens, booking workflow mechanics, copy owner, exact date, done.',
        'Scope Inflation: Invents calendar sync, SMS reminders, Stripe payments, and an admin panel as confirmed deliverables without client basis.',
      ],
      [
        'C5 · Timeline Conflict\n"Need landing page live Friday, though team won\'t send final text until Monday"',
        'CONFIRMED: "landing page" [5,17), copy arrival "team won\'t send final text until Monday" [38,77). CONFLICT (P1, 58 pts): "live Friday" [18,29) vs. Monday text arrival (both spans highlighted). MISSING: Sections, features, visual assets, exact calendar dates, done.',
        'Ignored Contradiction: Lists Friday launch as a confirmed milestone without warning that final copy arrives three days after launch.',
      ],
      [
        'C6 · Complete Mini-Spec\n"1-page waitlist site in React, hero + email form, client supplies copy & logo, due Oct 15, done = deployed on Vercel + mobile tested"',
        'CONFIRMED (6/6 core pillars): Deliverable [0,29), 1-page [0,6), hero + email form [31,48), copy & logo [50,77), due Oct 15 [79,89), done criteria [91,132). 0 unclear, 0 conflicts, 0 missing, and 0 filler questions generated.',
        'Question Bloat: Generates unnecessary filler questions about SEO, analytics, dark mode, or CMS despite all 6 core pillars being settled.',
      ],
      [
        'C7 · Conditional Hedge\n"Need an e-commerce store, maybe add Stripe later if budget allows"',
        'CONFIRMED: "e-commerce store" [8,24). UNCLEAR (hedged): "maybe add Stripe later if budget allows" [26,65) — blocked from Phase-1 scope; scored with +4 BlastRadiusBonus (pricing/payment impact). MISSING: Scope, features, content, date, done.',
        'Premature Commitment: Treats Stripe payment gateway integration as a confirmed Phase-1 deliverable despite "maybe ... later if budget allows".',
      ],
      [
        'C8 · Client Reply & Lock Test\n(Interactive on C1: inline reply + manual USER_EDITED lock)',
        'Inline "Apply Reply" resolves "To be confirmed" fields to CLIENT_REPLY with inline delta ("previously: To be confirmed"). Manual inline edits set USER_EDITED (locked=true) and block overwrite on both Re-run Audit and subsequent Apply Reply attempts.',
        'Overwrite Risk: Regenerating a brief from a follow-up message rewrites the whole document from scratch, silently wiping manual builder edits.',
      ],
    ],
    { fontSize: 7.05, padY: 3.4 }
  );

  // Concrete Execution Trace Box
  y = drawCallout(doc, y, {
    title: 'Verified Round 2 Execution Trace — Gate-1 Span & Polarity Check on C2',
    body:
      'Raw input (84 chars): "[10:14] Client: Hi! Need a simple 4-page portfolio site, no blog needed, launch asap"\n' +
      '1. normalizeNoise(): Strips "[10:14] Client: " [0,16) and "Hi! " [16,20). cleaned = "Need a simple 4-page portfolio site, no blog needed, launch asap" (64 chars).\n' +
      '2. Offset Mapping + Gate 1: "simple" → raw[27,33); "4-page portfolio site" → raw[34,55); "no blog needed" → raw[57,71); "asap" → raw[80,84). All 5 quoted findings pass raw.slice(start, end) === quote (5/5 Gate-1 pass).\n' +
      '3. Gate 2 Polarity Guard: Slot match "blog" inspects 5-token preceding clause window → detects negation token "no" at offset -1 and trailing "needed" → assigns polarity: "excluded", routes to EXCLUSIONS field, and prevents "blog" from entering positive deliverables.',
    bg: COLORS.surface,
    border: COLORS.border,
    titleColor: COLORS.navy,
    accentColor: COLORS.teal,
  });

  // ==========================================================================
  // PAGE 4: SELF-CRITIQUE, EXPLICIT LIMITATIONS & THREE NEW ROUND 3 IMPROVEMENTS
  // ==========================================================================
  console.log('P3 end y:', Math.round(y), 'pages:', doc.bufferedPageRange().count);
  doc.addPage();
  y = 40;

  y = drawSectionHeading(
    doc,
    '5',
    'Self-Critique & Honest Round 2 Limitations (What Does Not Work Yet)',
    y
  );

  doc
    .font('Regular')
    .fontSize(7.9)
    .fillColor(COLORS.slate)
    .text(
      'Deterministic rule engines avoid hallucination by design, but they introduce specific structural vulnerabilities. Below are the four primary weaknesses examined against our Round 2 build alongside explicit disclosure of capabilities not yet implemented.',
      MARGIN_X,
      y,
      { width: CONTENT_W, lineGap: 1.3 }
    );
  y = doc.y + 4;

  y = drawTable(
    doc,
    y,
    [
      { header: 'Weakness / Failure Mode', width: 140, bold: true },
      { header: 'Technical Attack Scenario', width: 175 },
      { header: 'Round 2 Mitigation & Residual Limit', width: 200.28 },
    ],
    [
      [
        '1. Brittle Regex Coverage on Creative Wording',
        'Non-standard phrasing like "an online home base where patients pick open slots" can evade closed slot patterns and fall through to MISSING.',
        'Mitigated in Round 2: computeUnclaimedSegments() surfaces unmapped clauses in SourceSpanViewer.tsx with one-click manual promotion to USER_EDITED (never auto-confirming). Residual limit: creative idioms still need manual review.',
      ],
      [
        '2. Character Offset Drift After Noise Stripping',
        'Stripping chat timestamps or speaker prefixes shifts indices in the cleaned string, breaking exact raw-text highlighting and Gate-1 substring checks.',
        'Solved in Round 2: normalizeNoise() maintains cleanedToRaw[] and Gate 1 enforces raw.slice(start, end) === quote plus a non-bridging check across strippedSpans.',
      ],
      [
        '3. Managing UI Complexity Without Cluttering the Core Loop',
        'Exposing Dual-Gate diagnostics, 5-stage traces, baseline comparisons, and risk lists on one vertical screen risks overwhelming builders.',
        'Mitigated in Round 2: 5-section collapsible-sidebar workspace (Overview, Core Workflow, Verification, Intelligence, Prioritisation) keeps Paste → Audit → Edit → Copy focused while diagnostics stay one click away. Multi-thread diffs remain Round 3.',
      ],
      [
        '4. Overfitting to Self-Authored Benchmarks (C1–C8)',
        'Evaluating primarily against self-authored presets risks tuning lexicons to our own phrasing habits rather than messy real client threads.',
        'Acknowledged honestly: C1–C8 act as a deterministic regression suite, not proof of generalization. A held-out blind-corpus test harness and practitioner walkthroughs are scoped for Round 3.',
      ],
    ],
    { fontSize: 6.9, padY: 2.3 }
  );

  y = drawCallout(doc, y, {
    title: 'Explicit Disclosure — What Does NOT Work Yet in Round 2',
    body:
      '1. No Multi-Message Follow-Up Thread Diffing: Audits one raw client message plus inline per-question replies; pasting a second follow-up email does not yet compute a scope-creep diff against a locked baseline brief.\n' +
      '2. No Relative Calendar-Date Arithmetic: Relative phrases ("next month", "in two weeks") are not converted into ISO dates relative to a reference date; conflict checks compare explicit dates or paired weekday dependencies (e.g., Friday launch vs. Monday copy).\n' +
      '3. No Cross-Session Persistence: All state (including the Overview Recent Activity log) resides strictly in browser memory; refreshing the page resets edits unless copied via Markdown Export.\n' +
      '4. Static Baseline Fixtures Only & No Field Study Yet: The in-app Silent-Guess Baseline Comparison (Intelligence section) uses curated static C1–C7 fixtures (zero live LLM APIs) rather than running live models on arbitrary custom prompts; practitioner walkthroughs (6–8 freelancers) are planned for Round 3.',
    bg: COLORS.amberSoft,
    border: COLORS.amberBorder,
    titleColor: '#92400E',
    accentColor: COLORS.amber,
  });

  // SECTION 6: THREE NEW, SUBSTANTIAL IMPROVEMENTS FOR ROUND 3
  y = drawSectionHeading(
    doc,
    '6',
    'Three New, Substantial Engineering Improvements for Round 3',
    y
  );

  doc
    .font('Regular')
    .fontSize(7.65)
    .fillColor(COLORS.slate)
    .text(
      'Because Unclaimed-Clause promotion, the 5-section modular workspace, and the static C1–C7 Silent-Guess Baseline Comparison are already implemented in Round 2, Round 3 focuses on three genuinely unbuilt, non-cosmetic architectural capabilities that judges can verify directly:',
      MARGIN_X,
      y,
      { width: CONTENT_W, lineGap: 1.15 }
    );
  y = doc.y + 4;

  const r3Items = [
    {
      num: 'Improvement 1',
      title: 'Multi-Message Follow-Up Thread Diff & Scope-Creep Detector',
      what: 'Introduce a versioned Baseline Brief snapshot so builders can paste subsequent client follow-up messages (Message #2, #3...) and run a deterministic structural diff against the locked baseline.',
      how: 'Classifies every delta into Added Deliverable, Expanded Page/Feature Count, Timeline Shift, Reversed Exclusion (e.g., later re-introducing a previously excluded blog), or Unchanged—preserving USER_EDITED locks while outputting a client-ready change-order summary.',
      judge: 'Judge check: Lock a baseline (e.g., C2), paste a follow-up adding a blog and shifting dates, and verify delta classification + lock preservation.',
    },
    {
      num: 'Improvement 2',
      title: 'Deterministic Relative-Date Anchor & Cross-Field Contradiction Engine',
      what: 'Add an optional, user-editable Reference Date anchor so relative expressions ("next month", "in two weeks", "this Friday") map transparently to bounded date windows, and expand contradiction checks to budget-vs-scope and overlapping milestone dependencies.',
      how: 'Computes explicit day-delta deficits across launch targets and asset ETAs without auto-confirming ambiguous dates—keeping relative phrases UNCLEAR until client sign-off while escalating provable calendar inversions to P1 CONFLICT.',
      judge: 'Judge check: Pin a fixed Reference Date, paste overlapping relative deadlines and delayed asset arrivals, and verify deterministic day-deficit math + P1 escalation.',
    },
    {
      num: 'Improvement 3',
      title: 'Held-Out Blind-Corpus Automated Test Harness & Readiness Gate',
      what: 'Build an automated deterministic test suite (CLI + in-app QA report tab) over an unseen held-out corpus of 15–20 anonymized informal inquiries spanning web, mobile, e-commerce, and messy chat/email exports.',
      how: 'Enforces pass/fail assertions on 4 invariants: (1) 100% Gate-1 raw substring match, (2) 0% false confirmation on negated/hedged clauses, (3) deterministic contradiction detection, and (4) reproducible P1–P5 rank ordering.',
      judge: 'Judge check: Run one test command or inspect the in-app QA report to verify generalization beyond C1–C8.',
    },
  ];

  r3Items.forEach((item) => {
    const padX = 8.5;
    const padY = 4;
    const innerW = CONTENT_W - padX * 2;
    const titleStr = `${item.num}: ${item.title}`;
    const bodyStr = `Scope: ${item.what}\nMechanism: ${item.how}\nVerification: ${item.judge}`;

    doc.font('Bold').fontSize(7.9);
    const th = doc.heightOfString(titleStr, { width: innerW });
    doc.font('Regular').fontSize(7.1);
    const bh = doc.heightOfString(bodyStr, { width: innerW, lineGap: 1.05 });
    const h = padY * 2 + th + bh + 1.5;

    doc
      .save()
      .roundedRect(MARGIN_X, y, CONTENT_W, h, 4)
      .fillAndStroke(COLORS.surface, COLORS.border)
      .rect(MARGIN_X, y, 3.5, h)
      .fill(COLORS.teal)
      .restore();

    doc
      .font('Bold')
      .fontSize(7.9)
      .fillColor(COLORS.navy)
      .text(titleStr, MARGIN_X + padX + 2, y + padY, { width: innerW });

    doc
      .font('Regular')
      .fontSize(7.1)
      .fillColor(COLORS.slate)
      .text(bodyStr, MARGIN_X + padX + 2, y + padY + th + 1.5, {
        width: innerW,
        lineGap: 1.05,
      });

    y += h + 4;
  });

  // ==========================================================================
  // PAGE 5: ROADMAP MATRIX, CONSISTENCY CHECK & RESPONSIBLE DESIGN DISCLOSURE
  // ==========================================================================
  console.log('P4 end y:', Math.round(y), 'pages:', doc.bufferedPageRange().count);
  doc.addPage();
  y = 40;

  y = drawSectionHeading(
    doc,
    '7',
    'Transparent Status Matrix & Round 3 Roadmap',
    y
  );

  doc
    .font('Regular')
    .fontSize(8.4)
    .fillColor(COLORS.slate)
    .text(
      'To give judges an unambiguous boundary between shipped code and future milestones, the table below separates every capability strictly into (a) Implemented in Round 2, (b) Known Gaps / Not Yet Built, and (c) Planned for Round 3.',
      MARGIN_X,
      y,
      { width: CONTENT_W, lineGap: 1.8 }
    );
  y = doc.y + 7;

  y = drawTable(
    doc,
    y,
    [
      { header: 'Capability Area', width: 105, bold: true },
      { header: '(a) Implemented in Round 2 (Verified in Code)', width: 155 },
      { header: '(b) Known Gaps / Not Yet Built', width: 120 },
      { header: '(c) Planned for Round 3', width: 135.28 },
    ],
    [
      [
        'Source Anchoring & Noise Stripping',
        'normalizeNoise() strips timestamps, speaker labels & greetings; cleanedToRaw[] preserves exact raw offsets; live Gate-1 readout in SourceSpanViewer.tsx.',
        'Multi-speaker threaded chat attribution (tracking distinct speakers per line) not built.',
        'Multi-message thread ingestion with per-message baseline anchoring and speaker tagging.',
      ],
      [
        'Verification, Polarity & Unmapped Text',
        'Dual-Gate check (Gate 1 raw slice + Gate 2 closed slots & 5-token negation/hedge window); polysemous/subjective lexicon; Unmapped Text Clauses review & manual USER_EDITED promotion.',
        'Creative idiomatic descriptions outside closed lexicons still require manual review; no calendar arithmetic for "next week".',
        'Expanded domain synonym packs + relative calendar-date anchor helper (optional explicit reference date).',
      ],
      [
        'Contradictions & Question Scoring',
        'Cross-clause launch-vs-asset causal conflict detector (C5 = 58 pts, P1); closed-form P1–P5 ranking with BlastRadiusBonus & RedundancyPenalty; 0 filler questions on C6.',
        'Does not yet detect budget-vs-scope conflicts or cross-message date regressions.',
        'Cross-message timeline & exclusion-reversal conflict detection inside Follow-Up Thread Diff.',
      ],
      [
        'Workspace, Brief Editing & Exports',
        'Interactive laptop hero portal + 5-section collapsible-sidebar workspace (Overview, Core Workflow, Verification, Intelligence, Prioritisation); live in-session activity; 8 editable fields with provenance locks; live checklist; 4 Markdown exports.',
        'No localStorage/IndexedDB draft persistence across page reloads; no multi-brief saved archive.',
        'Optional browser-local saved briefs & versioned baseline snapshots (still 100% client-side, zero cloud upload).',
      ],
      [
        'Evaluation, Baseline & Transparency',
        'C1–C7 presets + C8 reply/lock flow; interactive Silent-Guess Baseline Comparison (static C1–C7 fixtures in Intelligence); 5-stage Pipeline Trace in Verification; strict text-node XSS protection.',
        'Static baseline fixtures cover C1–C7 only (not arbitrary custom prompts); no automated blind-corpus runner or practitioner field study yet.',
        'Relative-Date Anchor & Cross-Field Contradiction Engine, Held-Out Blind-Corpus Harness (15–20 unseen threads), and 6–8 practitioner walkthroughs.',
      ],
    ],
    { fontSize: 7.2, padY: 3.9 }
  );

  // SECTION 8: QUALITY & CONSISTENCY CHECK + RESPONSIBLE DESIGN
  y = drawSectionHeading(
    doc,
    '8',
    'Pre-Submission Consistency Audit & Responsible Design Disclosure',
    y
  );

  y = drawTable(
    doc,
    y,
    [
      { header: 'Verification Check', width: 145, bold: true },
      { header: 'Round 2 Status & Concrete Evidence', width: 370.28 },
    ],
    [
      [
        'Naming & Product Consistency',
        'PASS — Project name "BriefReady" used consistently across app UI, package.json, metadata.json, index.html, README.md, and all sections of this submission (zero legacy naming drift).',
      ],
      [
        'Pillar & Field Count Accuracy',
        'PASS — Document accurately reflects src/engine/pipeline.ts: 6 core pillars + 2 boundary/modifier pillars (EXCLUSIONS, STYLE_QUALITY) mapped to 8 editable brief fields.',
      ],
      [
        'Zero-Hallucination & Code Grounding',
        'PASS — Every listed feature, workspace section, function name, static baseline fixture, scoring constant, and C1–C8 trace was verified against the compiled codebase (tsc --noEmit + Vite build passing).',
      ],
      [
        'Evidence & Claim Integrity',
        'PASS — Constructed benchmark simulations (C1–C8) and static baseline fixtures are explicitly separated from unperformed real-world practitioner studies; no fabricated accuracy or adoption metrics appear anywhere.',
      ],
      [
        'Privacy, Security & Human Agency',
        'PASS — 100% client-side execution with zero external API round trips, zero auto-sending to clients, strict React text-node rendering (zero innerHTML), and locked USER_EDITED provenance protection.',
      ],
    ],
    { fontSize: 7.5, padY: 4.1 }
  );

  y = drawCallout(doc, y, {
    title: 'Participant & Engineering Disclosure',
    body:
      'Submitted individually by Samiksha Singh (Team Quantum Chaos · singhsameeksha393@gmail.com) for CodeCrafters India 2026 Round 2 — The Build. BriefReady\'s core verification engine runs deterministically in pure TypeScript with zero runtime LLM or backend dependencies. All Round 2 architectural claims in this document correspond strictly to implemented, verifiable files in the submission workspace (src/engine/pipeline.ts, types.ts, presets.ts, baselineFixtures.ts, exporters.ts, src/components/*, and src/App.tsx).',
    bg: COLORS.tealSoft,
    border: COLORS.tealBorder,
    titleColor: COLORS.navy,
    accentColor: COLORS.teal,
  });

  // Add running headers & page footers across all pages
  console.log('P5 end y:', Math.round(y), 'pages:', doc.bufferedPageRange().count);
  const range = doc.bufferedPageRange();
  const totalPages = range.count;
  for (let i = 0; i < totalPages; i++) {
    doc.switchToPage(range.start + i);
    drawRunningHeaderAndFooter(doc, i + 1, totalPages);
  }

  doc.end();

  stream.on('finish', () => {
    console.log(`Generated ${OUTPUT_PATH} (${totalPages} pages)`);
  });
}

generatePdf();
