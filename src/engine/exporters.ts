import type {
  BriefField,
  BriefFieldKey,
  DeliverableChecklistItem,
  RankedQuestion,
} from './types';

const FIELD_ORDER: BriefFieldKey[] = [
  'deliverableType',
  'pagesOrScope',
  'coreFeatures',
  'contentOwnership',
  'timeline',
  'definitionOfDone',
  'exclusions',
  'styleDirection',
];

export function formatMarkdownBrief(fields: Record<BriefFieldKey, BriefField>): string {
  const lines: string[] = [
    '# Project Brief (Epistemic Review)',
    '',
    '> Every field below is strictly grounded in verified client quotes, explicit client replies, or locked builder edits. Unsettled items remain `To be confirmed`.',
    '',
    '| Pillar | Confirmed / Current Value | Provenance | Source Anchor |',
    '| --- | --- | --- | --- |',
  ];

  for (const key of FIELD_ORDER) {
    const f = fields[key];
    const safeVal = f.value.replace(/\|/g, '\\|');
    const anchor =
      f.sourceSpan && f.sourceQuote
        ? `"${f.sourceQuote.replace(/\|/g, '\\|')}" [${f.sourceSpan[0]}, ${f.sourceSpan[1]})`
        : f.provenance === 'CLIENT_REPLY'
        ? 'Client reply'
        : f.provenance === 'USER_EDITED'
        ? 'Manual edit (locked)'
        : '—';
    lines.push(`| ${f.label} | ${safeVal} | ${f.provenance} | ${anchor} |`);
  }

  return lines.join('\n');
}

export function formatDeliverablesChecklist(checklist: DeliverableChecklistItem[]): string {
  const lines: string[] = ['# Deliverables & Readiness Checklist', ''];

  const scopeItems = checklist.filter((i) => i.status !== 'EXCLUDED');
  const excludedItems = checklist.filter((i) => i.status === 'EXCLUDED');

  for (const item of scopeItems) {
    const box = item.checked ? '[x]' : '[ ]';
    lines.push(`- ${box} ${item.label} (${item.provenance})`);
  }

  if (excludedItems.length > 0) {
    lines.push('', '## Confirmed Out-of-Scope Exclusions', '');
    for (const ex of excludedItems) {
      lines.push(`- [x] ${ex.label} (${ex.provenance})`);
    }
  }

  return lines.join('\n');
}

export function formatClientQuestions(questions: RankedQuestion[]): string {
  const openQuestions = questions.filter((q) => !q.resolved);
  if (openQuestions.length === 0) {
    return [
      '# Client Clarifying Questions',
      '',
      'All core project brief pillars are confirmed. No clarifying questions are needed before kickoff.',
    ].join('\n');
  }

  const lines: string[] = [
    '# Client Clarifying Questions (Prioritized)',
    '',
    'Hi! Before locking scope and schedule, could you please confirm the items below?',
    '',
  ];

  openQuestions.forEach((q, idx) => {
    lines.push(
      `${idx + 1}. [${q.priorityTier} · ${q.pillarLabel}] ${q.questionText}`
    );
  });

  return lines.join('\n');
}

export function formatFullPackage(
  rawInput: string,
  fields: Record<BriefFieldKey, BriefField>,
  checklist: DeliverableChecklistItem[],
  questions: RankedQuestion[]
): string {
  return [
    formatMarkdownBrief(fields),
    '',
    '---',
    '',
    formatDeliverablesChecklist(checklist),
    '',
    '---',
    '',
    formatClientQuestions(questions),
    '',
    '---',
    '',
    '## Original Untouched Client Message',
    '',
    '```text',
    rawInput,
    '```',
  ].join('\n');
}
