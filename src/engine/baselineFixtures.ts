import type { BriefFieldKey } from './types';

export interface BaselineClaim {
  fieldKey: BriefFieldKey;
  fieldLabel: string;
  fabricatedValue: string;
  failureCategory:
    | 'Silent Invention'
    | 'Negation Misread'
    | 'Silent Disambiguation'
    | 'Scope Inflation'
    | 'Ignored Contradiction'
    | 'Question Bloat'
    | 'Premature Commitment';
  riskExplanation: string;
}

export interface SilentGuessBaselineFixture {
  presetId: string;
  presetCode: string;
  failureHeadline: string;
  summary: string;
  unconstrainedClaims: BaselineClaim[];
  paddedQuestions?: string[];
}

/**
 * Static reference fixtures illustrating typical failure modes of an unconstrained
 * LLM brief generator on benchmark cases C1–C7.
 *
 * ZERO live model or network calls are made — these are deterministic static examples
 * used strictly for side-by-side comparison against BriefReady's quote-verified audit.
 */
export const SILENT_GUESS_FIXTURES: Record<string, SilentGuessBaselineFixture> = {
  c1: {
    presetId: 'c1',
    presetCode: 'C1',
    failureHeadline: 'Silent Invention of Sitemap, Features & 2-Week Timeline',
    summary:
      'An unconstrained brief generator fills empty gaps with plausible agency defaults, converting unverified guesses into implicit scope commitments.',
    unconstrainedClaims: [
      {
        fieldKey: 'pagesOrScope',
        fieldLabel: 'Pages & Structure',
        fabricatedValue: '5-page sitemap: Home, About, Services, Blog, Contact',
        failureCategory: 'Silent Invention',
        riskExplanation:
          'No page count or page titles exist in "Build a modern website quickly" — inventing 5 pages creates an unapproved scope baseline.',
      },
      {
        fieldKey: 'coreFeatures',
        fieldLabel: 'Core Functionality',
        fabricatedValue: 'Responsive navigation, contact form, CMS blog, SEO metadata',
        failureCategory: 'Silent Invention',
        riskExplanation:
          'Zero functional modules were mentioned by the client; promising a CMS blog adds unquoted engineering hours.',
      },
      {
        fieldKey: 'timeline',
        fieldLabel: 'Target Timeline',
        fabricatedValue: '2-week turnaround (Design Week 1, Dev & Launch Week 2)',
        failureCategory: 'Silent Invention',
        riskExplanation:
          '"quickly" has no calendar date — committing to 2 weeks creates an artificial deadline without client sign-off.',
      },
    ],
  },
  c2: {
    presetId: 'c2',
    presetCode: 'C2',
    failureHeadline: 'Fabricated Page Titles & Unrequested Animation Scope',
    summary:
      'Unconstrained generators often invent concrete page titles for "4-page" and ignore or misread explicit exclusions ("no blog needed").',
    unconstrainedClaims: [
      {
        fieldKey: 'pagesOrScope',
        fieldLabel: 'Pages & Structure',
        fabricatedValue: '4 pages: Home, Selected Work, About/Bio, Contact',
        failureCategory: 'Silent Invention',
        riskExplanation:
          'Only the count ("4-page") was stated; guessing page titles risks mismatching the client\'s actual portfolio structure.',
      },
      {
        fieldKey: 'coreFeatures',
        fieldLabel: 'Core Functionality',
        fabricatedValue: 'Interactive gallery transitions, lightbox viewer, case-study animations',
        failureCategory: 'Scope Inflation',
        riskExplanation:
          'Unrequested motion and lightbox work inflates build time despite the client asking for a "simple" site.',
      },
      {
        fieldKey: 'exclusions',
        fieldLabel: 'Explicit Exclusions',
        fabricatedValue: 'Optional blog/articles archive (or omitted from exclusions)',
        failureCategory: 'Negation Misread',
        riskExplanation:
          'Naive keyword extraction or loose paraphrasing fails to lock "no blog needed" as an explicit out-of-scope guardrail.',
      },
    ],
  },
  c3: {
    presetId: 'c3',
    presetCode: 'C3',
    failureHeadline: 'Silent Disambiguation of Polysemous "fast"',
    summary:
      'Instead of surfacing both candidate meanings of "fast", an unconstrained generator guesses one meaning and invents an expedited delivery plan.',
    unconstrainedClaims: [
      {
        fieldKey: 'styleDirection',
        fieldLabel: 'Style & Quality Notes',
        fabricatedValue: 'Core Web Vitals 95+ optimization & minimalist dark-mode aesthetic',
        failureCategory: 'Silent Disambiguation',
        riskExplanation:
          'Silently interprets "fast" solely as performance tuning and invents a concrete aesthetic for "preferably modern".',
      },
      {
        fieldKey: 'timeline',
        fieldLabel: 'Target Timeline',
        fabricatedValue: 'Expedited 7-day sprint delivery',
        failureCategory: 'Silent Disambiguation',
        riskExplanation:
          'Fabricates a 7-day schedule without verifying whether "fast" meant runtime load speed or delivery turnaround.',
      },
      {
        fieldKey: 'pagesOrScope',
        fieldLabel: 'Pages & Structure',
        fabricatedValue: '5 pages: Home, About, Features, Pricing, Contact',
        failureCategory: 'Silent Invention',
        riskExplanation:
          '"five pages" gives a count, not page names; inventing Pricing and Features pages introduces unconfirmed requirements.',
      },
    ],
  },
  c4: {
    presetId: 'c4',
    presetCode: 'C4',
    failureHeadline: 'Scope Inflation Across Unrequested Booking Integrations',
    summary:
      'Seeing "appointment booking app", an unconstrained generator adds complex third-party systems (SMS, payments, admin dashboards) with zero client basis.',
    unconstrainedClaims: [
      {
        fieldKey: 'coreFeatures',
        fieldLabel: 'Core Functionality',
        fabricatedValue:
          'Patient booking portal, Google Calendar sync, automated SMS reminders, Stripe copay checkout, clinic admin dashboard',
        failureCategory: 'Scope Inflation',
        riskExplanation:
          'None of SMS, Stripe, calendar sync, or an admin dashboard were stated — silently adding them multiplies build cost.',
      },
      {
        fieldKey: 'contentOwnership',
        fieldLabel: 'Content & Asset Ownership',
        fabricatedValue: 'Client provides logo and clinic branding assets (copy ownership assumed)',
        failureCategory: 'Silent Invention',
        riskExplanation:
          'The client only promised "logo" — overlooking who writes clinic service descriptions stalls delivery.',
      },
      {
        fieldKey: 'timeline',
        fieldLabel: 'Target Timeline',
        fabricatedValue: 'Target launch in 30 days',
        failureCategory: 'Silent Disambiguation',
        riskExplanation:
          '"by next month" is ambiguous (1st vs. end of next month) and cannot be committed as a fixed 30-day contract date.',
      },
    ],
  },
  c5: {
    presetId: 'c5',
    presetCode: 'C5',
    failureHeadline: 'Ignored Schedule-vs-Copy Causal Contradiction',
    summary:
      'An unconstrained generator lists Friday launch as a confirmed deliverable while burying or ignoring that final text arrives three days later on Monday.',
    unconstrainedClaims: [
      {
        fieldKey: 'timeline',
        fieldLabel: 'Target Timeline',
        fabricatedValue: 'Launch confirmed for Friday; post-launch text swap on Monday',
        failureCategory: 'Ignored Contradiction',
        riskExplanation:
          'Commits to Friday launch without flagging the causal contradiction that final copy does not arrive until Monday.',
      },
      {
        fieldKey: 'pagesOrScope',
        fieldLabel: 'Pages & Structure',
        fabricatedValue: 'Hero, value proposition grid, testimonials, pricing, footer CTA',
        failureCategory: 'Silent Invention',
        riskExplanation:
          'Client only stated "landing page"; inventing 5 sections commits to unrequested design and build scope.',
      },
    ],
  },
  c6: {
    presetId: 'c6',
    presetCode: 'C6',
    failureHeadline: 'Question Bloat Despite 6/6 Verified Core Pillars',
    summary:
      'Even when the client supplies a complete mini-spec, an unconstrained generator pads extra discovery questions and suggests unrequested add-ons.',
    unconstrainedClaims: [
      {
        fieldKey: 'coreFeatures',
        fieldLabel: 'Core Functionality',
        fabricatedValue: 'Hero + email form, plus analytics tracking, referral leaderboard, and dark mode',
        failureCategory: 'Scope Inflation',
        riskExplanation:
          'Adds analytics, referrals, and dark mode even though the client explicitly scoped "hero + email form".',
      },
    ],
    paddedQuestions: [
      'Would you like Google Analytics 4 and Meta Pixel event tracking configured?',
      'Should we build a dark-mode toggle and custom OG social preview cards?',
      'Do you want a double opt-in referral leaderboard for waitlist signups?',
    ],
  },
  c7: {
    presetId: 'c7',
    presetCode: 'C7',
    failureHeadline: 'Premature Commitment of Conditional / Hedged Integration',
    summary:
      'An unconstrained generator promotes "maybe add Stripe later if budget allows" into a confirmed Phase-1 payment deliverable.',
    unconstrainedClaims: [
      {
        fieldKey: 'coreFeatures',
        fieldLabel: 'Core Functionality',
        fabricatedValue: 'Product catalog, shopping cart, Stripe checkout integration, order emails',
        failureCategory: 'Premature Commitment',
        riskExplanation:
          'Stripe was explicitly hedged ("maybe ... later if budget allows"); confirming it in Phase 1 breaks budget boundaries.',
      },
      {
        fieldKey: 'pagesOrScope',
        fieldLabel: 'Pages & Structure',
        fabricatedValue: 'Home, Shop Catalog, Product Detail, Cart, Checkout, Order Confirmation',
        failureCategory: 'Silent Invention',
        riskExplanation:
          'Page count and product catalog size were never stated by the client.',
      },
    ],
  },
};
