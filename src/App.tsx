import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Check, Copy, GitCompareArrows, Play, RotateCcw, Trash2 } from 'lucide-react';
import { BENCHMARK_PRESETS } from './engine/presets';
import {
  buildDeliverablesChecklist,
  reconcileStateWithProvenance,
  runEpistemicPipeline,
} from './engine/pipeline';
import { formatClientQuestions, formatFullPackage } from './engine/exporters';
import type {
  AuditFinding,
  BriefField,
  BriefFieldKey,
  DeliverableChecklistItem,
  PipelineResult,
  RankedQuestion,
  UnclaimedSegment,
} from './engine/types';
import {
  buildHighlightFromFinding,
  SourceSpanViewer,
  type ActiveSpanHighlight,
} from './components/SourceSpanViewer';
import { AuditFindingsPanel } from './components/AuditFindingsPanel';
import { QuestionsPanel } from './components/QuestionsPanel';
import { EditableBriefPanel } from './components/EditableBriefPanel';
import { RuleTraceSection } from './components/RuleTraceSection';
import { BaselineComparisonPanel } from './components/BaselineComparisonPanel';

const INITIAL_PRESET = BENCHMARK_PRESETS[1]; // C2: Chat Noise + Exclusion

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe clipboard permissions
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [activePresetId, setActivePresetId] = useState<string | null>(INITIAL_PRESET.id);
  const [rawInput, setRawInput] = useState<string>(INITIAL_PRESET.rawMessage);

  // Initial deterministic audit run
  const initialPipeline = useMemo(
    () => runEpistemicPipeline(INITIAL_PRESET.rawMessage, null),
    []
  );

  const [pipeline, setPipeline] = useState<PipelineResult>(initialPipeline);
  const [fields, setFields] = useState<Record<BriefFieldKey, BriefField>>(
    initialPipeline.reconciled.fields
  );
  const [questions, setQuestions] = useState<RankedQuestion[]>(
    initialPipeline.questions
  );
  const [checklist, setChecklist] = useState<DeliverableChecklistItem[]>(
    initialPipeline.reconciled.checklist
  );
  const [lockedNotice, setLockedNotice] = useState<{
    fieldKey: BriefFieldKey;
    fieldLabel: string;
    attemptedReply: string;
  } | null>(null);

  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(
    () => initialPipeline.findings.find((f) => f.span !== null)?.id ?? null
  );
  const [activeHighlight, setActiveHighlight] = useState<ActiveSpanHighlight | null>(
    () => {
      const firstQuoted = initialPipeline.findings.find((f) => f.span !== null);
      return firstQuoted ? buildHighlightFromFinding(firstQuoted) : null;
    }
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showBaselineComparison, setShowBaselineComparison] = useState<boolean>(false);
  const sourceViewerRef = useRef<HTMLDivElement | null>(null);

  const triggerCopyFeedback = useCallback((key: string, text: string) => {
    void copyTextSafely(text).then((ok) => {
      if (ok) {
        setCopiedKey(key);
        window.setTimeout(() => {
          setCopiedKey((current) => (current === key ? null : current));
        }, 1800);
      }
    });
  }, []);

  // Re-run audit on current rawInput while STRICTLY preserving USER_EDITED locks
  const executeAudit = useCallback(
    (
      nextRaw: string,
      preserveFields: Record<BriefFieldKey, BriefField> | null
    ) => {
      const result = runEpistemicPipeline(nextRaw, preserveFields);
      setPipeline(result);
      setFields(result.reconciled.fields);
      setQuestions(result.questions);
      setChecklist(result.reconciled.checklist);
      setLockedNotice(null);

      // Auto-select first conflict or first quoted span for immediate visual grounding
      const priorityFinding =
        result.findings.find((f) => f.status === 'CONFLICT') ??
        result.findings.find((f) => f.span !== null) ??
        null;
      setSelectedFindingId(priorityFinding?.id ?? null);
      setActiveHighlight(
        priorityFinding ? buildHighlightFromFinding(priorityFinding) : null
      );
    },
    []
  );

  // Switch to a benchmark preset (starts a clean review session for that message)
  const handleSelectPreset = (presetId: string) => {
    const preset = BENCHMARK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setRawInput(preset.rawMessage);
    executeAudit(preset.rawMessage, null);
  };

  // Live input edit: re-runs audit deterministically while preserving USER_EDITED locks
  const handleRawInputChange = (value: string) => {
    setRawInput(value);
    const matchingPreset = BENCHMARK_PRESETS.find((p) => p.rawMessage === value);
    setActivePresetId(matchingPreset ? matchingPreset.id : null);
    executeAudit(value, fields);
  };

  // Explicit "Re-run Audit" button (also demonstrates USER_EDITED lock preservation)
  const handleManualReAudit = () => {
    executeAudit(rawInput, fields);
  };

  const handleClearAll = () => {
    setActivePresetId(null);
    setRawInput('');
    executeAudit('', null);
  };

  const scrollSourceIntoView = () => {
    sourceViewerRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  };

  const handleSelectFinding = (finding: AuditFinding) => {
    setSelectedFindingId(finding.id);
    const hl = buildHighlightFromFinding(finding);
    setActiveHighlight(hl);
    if (hl) scrollSourceIntoView();
  };

  const handleJumpToQuestionSpan = (question: RankedQuestion) => {
    if (question.conflictSpans && question.conflictSpans.length > 0) {
      setSelectedFindingId(question.sourceFindingId);
      setActiveHighlight({
        label: question.questionText,
        status: 'CONFLICT',
        spans: question.conflictSpans.map((cs) => ({
          start: cs.span[0],
          end: cs.span[1],
          tag: cs.label,
          quote: cs.quote,
        })),
      });
      scrollSourceIntoView();
      return;
    }
    if (!question.sourceSpan) return;
    const [start, end] = question.sourceSpan;
    setSelectedFindingId(question.sourceFindingId);
    setActiveHighlight({
      label: `${question.priorityTier} · ${question.pillarLabel}`,
      status: 'UNCLEAR',
      spans: [
        {
          start,
          end,
          quote: rawInput.slice(start, end),
        },
      ],
    });
    scrollSourceIntoView();
  };

  const handleJumpToFieldSpan = (field: BriefField) => {
    if (!field.sourceSpan || !field.sourceQuote) return;
    const [start, end] = field.sourceSpan;
    setSelectedFindingId(null);
    setActiveHighlight({
      label: `${field.label} (${field.provenance})`,
      status: field.key === 'exclusions' ? 'EXCLUDED' : 'CONFIRMED',
      spans: [
        {
          start,
          end,
          quote: field.sourceQuote,
        },
      ],
    });
    scrollSourceIntoView();
  };

  const handleSelectUnclaimed = (segment: UnclaimedSegment) => {
    setSelectedFindingId(null);
    setActiveHighlight({
      label: 'Unmapped Client Clause',
      status: 'UNCLAIMED',
      spans: [
        {
          start: segment.span[0],
          end: segment.span[1],
          quote: segment.text,
        },
      ],
    });
    scrollSourceIntoView();
  };

  // Promote an unclaimed segment explicitly as USER_EDITED (never silently QUOTE_VERIFIED)
  const handlePromoteUnclaimed = (
    segment: UnclaimedSegment,
    targetField: BriefFieldKey
  ) => {
    const existing = fields[targetField];
    const nextValue =
      existing.value === existing.defaultPlaceholder
        ? segment.text
        : `${existing.value}; ${segment.text}`;
    handleEditField(targetField, nextValue);
  };

  // Apply inline client reply to a prioritized question
  const handleApplyReply = (question: RankedQuestion, replyText: string) => {
    const reconciled = reconcileStateWithProvenance(pipeline.findings, fields, {
      questionId: question.id,
      targetFieldKey: question.targetFieldKey,
      replyText,
    });

    if (reconciled.lockedOverwriteAttempt) {
      setLockedNotice(reconciled.lockedOverwriteAttempt);
      return;
    }

    setLockedNotice(null);
    setFields(reconciled.fields);
    setChecklist(reconciled.checklist);
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === question.id
          ? { ...q, resolved: true, appliedReply: replyText }
          : q
      )
    );
  };

  // Inline manual edit of any brief field -> sets USER_EDITED + locks field
  const handleEditField = (key: BriefFieldKey, newValue: string) => {
    const updatedFields: Record<BriefFieldKey, BriefField> = {
      ...fields,
      [key]: {
        ...fields[key],
        previousValue: fields[key].value,
        value: newValue,
        provenance: 'USER_EDITED',
        locked: true,
        conflictWarning: undefined,
      },
    };
    setFields(updatedFields);
    setChecklist(buildDeliverablesChecklist(updatedFields, pipeline.findings));
    setLockedNotice(null);
  };

  // Explicitly unlock a USER_EDITED field and restore audited value
  const handleUnlockField = (key: BriefFieldKey) => {
    const withoutLock: Record<BriefFieldKey, BriefField> = {
      ...fields,
      [key]: {
        ...fields[key],
        provenance: 'UNRESOLVED',
        locked: false,
      },
    };
    const reconciled = reconcileStateWithProvenance(
      pipeline.findings,
      withoutLock
    );
    setFields(reconciled.fields);
    setChecklist(reconciled.checklist);
    setLockedNotice(null);
  };

  const handleToggleChecklistItem = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const activePreset = BENCHMARK_PRESETS.find((p) => p.id === activePresetId);

  const lockedCount = (Object.values(fields) as BriefField[]).filter(
    (f) => f.locked
  ).length;
  const openQuestionsCount = questions.filter((q) => !q.resolved).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar: Exact 3-zone contract (Wordmark — 4 single-line links — 1 primary CTA) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#source"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            BriefReady
          </a>

          <nav
            aria-label="Workspace sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#source"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Source &amp; Audit
            </a>
            <a
              href="#questions"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Questions
            </a>
            <a
              href="#brief"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Brief &amp; Export
            </a>
            <a
              href="#rule-trace"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Rule Trace
            </a>
          </nav>

          <button
            type="button"
            onClick={() =>
              triggerCopyFeedback(
                'header-full',
                formatFullPackage(rawInput, fields, checklist, questions)
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'header-full' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
            )}
            {copiedKey === 'header-full' ? 'Copied Package' : 'Copy Full Package'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Sub-header & Benchmark Preset Strip */}
        <section
          aria-label="Epistemic overview and benchmark presets"
          className="space-y-3"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
            <div className="space-y-1 max-w-3xl">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 text-balance">
                Epistemic Project Brief Review
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Separates verbatim client facts, exclusions, ambiguities, and timeline contradictions without inventing unstated scope. Every unsettled field stays strictly{' '}
                <span className="font-mono text-xs text-slate-800">To be confirmed</span>.
              </p>
            </div>

            {/* Quiet unboxed summary strip (Zero-Pill discipline, tabular numerals) */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums border-t lg:border-t-0 border-slate-200 pt-2 lg:pt-0">
              <span>
                Core pillars:{' '}
                <strong className="text-slate-900 font-semibold">
                  {pipeline.trace.corePillarsSatisfied}/{pipeline.trace.totalCorePillars}
                </strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>
                Confirmed:{' '}
                <strong className="text-emerald-700 font-semibold">
                  {pipeline.trace.confirmedCount}
                </strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>
                Conflicts:{' '}
                <strong
                  className={
                    pipeline.trace.conflictCount > 0
                      ? 'text-red-700 font-semibold'
                      : 'text-slate-700 font-semibold'
                  }
                >
                  {pipeline.trace.conflictCount}
                </strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>
                Unclear:{' '}
                <strong className="text-amber-700 font-semibold">
                  {pipeline.trace.unclearCount}
                </strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>
                Open questions:{' '}
                <strong className="text-slate-900 font-semibold">
                  {openQuestionsCount}
                </strong>
              </span>
              {lockedCount > 0 && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    Locked edits:{' '}
                    <strong className="text-indigo-700 font-semibold">
                      {lockedCount}
                    </strong>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* One-Click Benchmark Presets (C1–C7) */}
          <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                Benchmark Presets (One-Click Audit)
              </span>
              {activePreset && (
                <span className="text-xs text-slate-500">
                  {activePreset.code}: {activePreset.expectedHighlight}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {BENCHMARK_PRESETS.map((preset) => {
                  const isActive = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-white'
                      }`}
                    >
                      <span className="font-mono font-semibold mr-1.5">
                        {preset.code}
                      </span>
                      <span>{preset.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-expanded={showBaselineComparison}
                onClick={() => setShowBaselineComparison((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showBaselineComparison
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-800 border-slate-300 hover:border-slate-500 hover:bg-slate-50'
                }`}
              >
                <GitCompareArrows className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {showBaselineComparison
                    ? 'Hide Baseline Comparison'
                    : 'Compare Silent-Guess Baseline'}
                </span>
              </button>
            </div>
          </div>

          {showBaselineComparison && (
            <BaselineComparisonPanel
              activePresetId={activePresetId}
              fields={fields}
              pipeline={pipeline}
              onSelectPreset={handleSelectPreset}
              onClose={() => setShowBaselineComparison(false)}
            />
          )}
        </section>

        {/* Primary 2-Column Workbench */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN: Raw Input + Source Span Viewer + Audit Findings */}
          <div id="source" className="xl:col-span-5 space-y-5">
            {/* Raw Client Message Input */}
            <section
              aria-label="Raw Client Message Input"
              className="bg-white border border-slate-200 rounded-lg"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Raw Client Message
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Paste informal client messages from chat, direct messages, or email. Processed 100% locally in your browser.
                  </p>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <textarea
                  value={rawInput}
                  onChange={(e) => handleRawInputChange(e.target.value)}
                  rows={4}
                  placeholder="Paste informal client message here (e.g., [10:14] Client: Need a 4-page portfolio site, no blog needed, launch asap)..."
                  aria-label="Raw client message"
                  className="w-full font-mono text-[13px] leading-relaxed p-3 bg-slate-50 border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 resize-y"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleManualReAudit}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      Re-run Audit
                    </button>

                    <button
                      type="button"
                      onClick={() => executeAudit(rawInput, null)}
                      title="Re-audit and reset all brief fields including locked manual edits"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Reset Locks
                    </button>

                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Clear
                    </button>
                  </div>

                  <span className="text-xs text-slate-500 tabular-nums">
                    {rawInput.length} chars · 0 network requests
                  </span>
                </div>
              </div>
            </section>

            {/* Untouched Source Span Viewer */}
            <div ref={sourceViewerRef}>
              <SourceSpanViewer
                rawInput={rawInput}
                offsetMap={pipeline.offsetMap}
                activeHighlight={activeHighlight}
                unclaimedSegments={pipeline.unclaimedSegments}
                onSelectUnclaimed={handleSelectUnclaimed}
                onPromoteUnclaimed={handlePromoteUnclaimed}
                onClearHighlight={() => {
                  setActiveHighlight(null);
                  setSelectedFindingId(null);
                }}
              />
            </div>

            {/* Dual-Gate Audit Findings List */}
            <AuditFindingsPanel
              findings={pipeline.findings}
              selectedFindingId={selectedFindingId}
              onSelectFinding={handleSelectFinding}
            />
          </div>

          {/* RIGHT COLUMN: Prioritized Questions + Provenance-Locked Editable Brief */}
          <div className="xl:col-span-7 space-y-5">
            <QuestionsPanel
              questions={questions}
              fields={fields}
              onApplyReply={handleApplyReply}
              onJumpToQuestionSpan={handleJumpToQuestionSpan}
              onCopyQuestions={() =>
                triggerCopyFeedback('questions', formatClientQuestions(questions))
              }
              copiedKey={copiedKey}
            />

            <EditableBriefPanel
              rawInput={rawInput}
              fields={fields}
              checklist={checklist}
              questions={questions}
              lockedNotice={lockedNotice}
              onDismissLockedNotice={() => setLockedNotice(null)}
              onEditField={handleEditField}
              onUnlockField={handleUnlockField}
              onToggleChecklistItem={handleToggleChecklistItem}
              onJumpToFieldSpan={handleJumpToFieldSpan}
              onCopy={(kind, text) => triggerCopyFeedback(kind, text)}
              copiedKey={copiedKey}
            />
          </div>
        </div>

        {/* Deterministic 5-Stage Pipeline Trace */}
        <RuleTraceSection pipeline={pipeline} fields={fields} />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            BriefReady — Epistemic Project Brief Review (CodeCrafters India 2026 Round 2 · Samiksha Singh / Team Quantum Chaos)
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span>
              100% browser-local deterministic engine · Zero APIs · Safe text-node rendering
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <a
              href="/BriefReady_Round2_Submission.pdf"
              download="BriefReady_Round2_Submission.pdf"
              className="font-medium text-blue-700 hover:text-blue-900 underline underline-offset-2 whitespace-nowrap shrink-0"
            >
              Download Round 2 Submission PDF
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
