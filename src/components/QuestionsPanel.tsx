import React, { useState } from 'react';
import { CheckCircle2, Crosshair, Lock, Send, ShieldCheck } from 'lucide-react';
import type { BriefField, BriefFieldKey, RankedQuestion } from '../engine/types';

interface QuestionsPanelProps {
  questions: RankedQuestion[];
  fields: Record<BriefFieldKey, BriefField>;
  onApplyReply: (question: RankedQuestion, replyText: string) => void;
  onJumpToQuestionSpan: (question: RankedQuestion) => void;
  onCopyQuestions: () => void;
  copiedKey: string | null;
}

export function QuestionsPanel({
  questions,
  fields,
  onApplyReply,
  onJumpToQuestionSpan,
  onCopyQuestions,
  copiedKey,
}: QuestionsPanelProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const openCount = questions.filter((q) => !q.resolved).length;
  const resolvedCount = questions.length - openCount;

  const getTierColor = (tier: RankedQuestion['priorityTier']): string => {
    switch (tier) {
      case 'P1':
        return 'text-red-700 font-semibold';
      case 'P2':
        return 'text-amber-700 font-semibold';
      case 'P3':
        return 'text-blue-700 font-semibold';
      case 'P4':
        return 'text-slate-700 font-semibold';
      case 'P5':
        return 'text-slate-500 font-semibold';
    }
  };

  const handleSubmit = (e: React.FormEvent, q: RankedQuestion) => {
    e.preventDefault();
    const val = (drafts[q.id] ?? '').trim();
    if (!val) return;
    onApplyReply(q, val);
    setDrafts((prev) => ({ ...prev, [q.id]: '' }));
  };

  return (
    <section
      id="questions"
      aria-label="Prioritized Clarifying Questions"
      className="bg-white border border-slate-200 rounded-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Prioritized Clarifying Questions (P1–P5)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {questions.length === 0
              ? 'Zero filler questions — all core pillars verified'
              : `${openCount} open · ${resolvedCount} resolved · Ranked by (Blocker × 10) + BlastRadius − Redundancy`}
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:border-slate-400 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedKey === 'questions' ? 'Copied Questions' : 'Copy Client Questions'}
        </button>
      </div>

      {questions.length === 0 ? (
        <div className="px-5 py-7 flex items-start gap-3 bg-emerald-50/40">
          <ShieldCheck
            className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-emerald-950">
              All 6 core pillars verified from verbatim quotes
            </p>
            <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
              No unresolved gaps, ambiguities, or timeline contradictions detected. BriefReady emits zero filler questions when scope is complete.
            </p>
          </div>
        </div>
      ) : (
        <ol className="divide-y divide-slate-200">
          {questions.map((q) => {
            const targetField = fields[q.targetFieldKey];
            const isTargetLocked =
              targetField?.provenance === 'USER_EDITED' && targetField?.locked;
            const draft = drafts[q.id] ?? '';

            return (
              <li
                key={q.id}
                className={`px-4 py-3.5 transition-colors ${
                  q.resolved ? 'bg-slate-50/70' : 'bg-white'
                }`}
              >
                {/* Unboxed metadata header row */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 tabular-nums">
                    <span className="font-mono font-semibold text-slate-900">
                      #{q.rank}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className={getTierColor(q.priorityTier)}>
                      {q.priorityTier}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-slate-700">
                      Score {q.score}
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      ({q.blockerWeight}×10 + {q.blastRadiusBonus} − {q.redundancyPenalty})
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-600">{q.pillarLabel}</span>
                  </div>

                  {(q.sourceSpan || q.conflictSpans?.length) && (
                    <button
                      type="button"
                      onClick={() => onJumpToQuestionSpan(q)}
                      className="inline-flex items-center gap-1 text-xs font-mono text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Crosshair className="w-3 h-3" aria-hidden="true" />
                      <span>
                        {q.conflictSpans?.length
                          ? 'Inspect conflict spans'
                          : `[${q.sourceSpan![0]}, ${q.sourceSpan![1]})`}
                      </span>
                    </button>
                  )}
                </div>

                {/* Question text */}
                <p
                  className={`text-sm mt-1.5 leading-snug ${
                    q.resolved
                      ? 'text-slate-500 line-through decoration-slate-300'
                      : 'text-slate-900 font-medium'
                  }`}
                >
                  {q.questionText}
                </p>

                <p className="text-xs text-slate-500 mt-1">{q.rationale}</p>

                {/* Applied reply confirmation or inline reply form */}
                {q.resolved && q.appliedReply ? (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs bg-emerald-50/70 border border-emerald-200 rounded px-3 py-2">
                    <div className="flex items-center gap-1.5 text-emerald-900">
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-emerald-700 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        Applied to <span className="font-semibold">{targetField.label}</span>:{' '}
                        <span className="font-mono">"{q.appliedReply}"</span>
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-medium text-emerald-800">
                      CLIENT_REPLY
                    </span>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => handleSubmit(e, q)}
                    className="mt-2.5 space-y-1.5"
                  >
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) =>
                          setDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder={`Paste client reply to update ${targetField.label}...`}
                        aria-label={`Client reply for ${targetField.label}`}
                        className="flex-1 min-w-0 text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                      />
                      <button
                        type="submit"
                        disabled={!draft.trim()}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        Apply Reply
                      </button>
                    </div>

                    {isTargetLocked && (
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
                        <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>
                          <strong>{targetField.label}</strong> is locked with{' '}
                          <span className="font-mono">USER_EDITED</span> provenance. Applying a reply will not overwrite your manual edit unless you unlock the field first.
                        </span>
                      </div>
                    )}
                  </form>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
