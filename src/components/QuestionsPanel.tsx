import React, { useState } from 'react';
import { ArrowUpLeft, Check, CheckCircle2, Lock, Send, ShieldCheck } from 'lucide-react';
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
        return 'text-[#E08585] font-semibold';
      case 'P2':
        return 'text-[#DFB575] font-semibold';
      case 'P3':
        return 'text-[#D4CFC4] font-semibold';
      case 'P4':
        return 'text-[#A6A39C] font-semibold';
      case 'P5':
        return 'text-[#7D7A74] font-semibold';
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
      className="space-y-4"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-3.5 border-b border-[#26262C]">
        <div className="space-y-1">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-[11px] font-medium tracking-wider text-[#B9B4A9] tabular-nums">
              04
            </span>
            <h2 className="font-editorial text-2xl font-normal tracking-tight text-[#EAE7E0]">
              Clarifying Questions (P1–P5)
            </h2>
          </div>
          <p className="text-xs text-[#8F8C85] tabular-nums">
            {questions.length === 0
              ? 'Zero filler questions — all core pillars verified'
              : `${openCount} open · ${resolvedCount} resolved · Score = (Blocker × 10) + BlastRadius − Redundancy`}
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#EAE7E0] bg-[#16161A] border border-[#34343D] rounded hover:border-[#B9B4A9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedKey === 'questions' && (
            <Check className="w-3.5 h-3.5 text-[#84C49B]" aria-hidden="true" />
          )}
          {copiedKey === 'questions' ? 'Copied Questions' : 'Copy Client Questions'}
        </button>
      </div>

      {questions.length === 0 ? (
        <div className="px-5 py-6 flex items-start gap-3.5 bg-[#121E17] border border-[#243D2E] rounded-md">
          <ShieldCheck
            className="w-5 h-5 text-[#84C49B] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-[#C6E9D2]">
              All 6 core pillars verified from verbatim quotes
            </p>
            <p className="text-xs text-[#9ABEA7] mt-1 leading-relaxed">
              No unresolved gaps, ambiguities, or timeline contradictions detected. BriefReady emits zero filler questions when scope is complete.
            </p>
          </div>
        </div>
      ) : (
        <ol className="divide-y divide-[#202026] border-b border-[#26262C]">
          {questions.map((q) => {
            const targetField = fields[q.targetFieldKey];
            const isTargetLocked =
              targetField?.provenance === 'USER_EDITED' && targetField?.locked;
            const draft = drafts[q.id] ?? '';

            return (
              <li
                key={q.id}
                className={`py-4 px-3.5 -mx-3.5 transition-colors rounded-md ${
                  q.resolved ? 'bg-[#121215]/70' : 'hover:bg-[#18181D]'
                }`}
              >
                {/* Metadata row */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 tabular-nums">
                    <span className="font-mono font-semibold text-[#EAE7E0]">
                      #{q.rank}
                    </span>
                    <span className="text-[#3A3A44]" aria-hidden="true">
                      ·
                    </span>
                    <span className={getTierColor(q.priorityTier)}>
                      {q.priorityTier}
                    </span>
                    <span className="text-[#3A3A44]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-[#D4CFC4] font-medium">
                      Score {q.score}
                    </span>
                    <span className="text-[#7D7A74] font-mono text-[11px]">
                      ({q.blockerWeight}×10 + {q.blastRadiusBonus} − {q.redundancyPenalty})
                    </span>
                    <span className="text-[#3A3A44]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#A6A39C] font-medium">
                      {q.pillarLabel}
                    </span>
                  </div>

                  {(q.sourceSpan || q.conflictSpans?.length) && (
                    <button
                      type="button"
                      onClick={() => onJumpToQuestionSpan(q)}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11.5px] font-mono text-[#D4CFC4] bg-[#121215] border border-[#34343D] rounded hover:border-[#B9B4A9] transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
                    >
                      <ArrowUpLeft className="w-3 h-3" aria-hidden="true" />
                      <span>
                        {q.conflictSpans?.length
                          ? 'Inspect conflict spans'
                          : `[${q.sourceSpan![0]}, ${q.sourceSpan![1]})`}
                      </span>
                    </button>
                  )}
                </div>

                {/* Question prose */}
                <p
                  className={`text-[14.5px] mt-2 leading-snug ${
                    q.resolved
                      ? 'text-[#75726C] line-through decoration-[#45454D]'
                      : 'text-[#EAE7E0] font-medium'
                  }`}
                >
                  {q.questionText}
                </p>

                <p className="text-xs text-[#8F8C85] mt-1 leading-relaxed">
                  {q.rationale}
                </p>

                {/* Applied reply confirmation or inline reply form */}
                {q.resolved && q.appliedReply ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs bg-[#121E17] border border-[#243D2E] rounded px-3.5 py-2">
                    <div className="flex items-center gap-2 text-[#C6E9D2]">
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[#84C49B] shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        Applied to{' '}
                        <span className="font-semibold text-[#EAE7E0]">
                          {targetField.label}
                        </span>
                        :{' '}
                        <span className="font-mono text-[#EAE7E0]">
                          "{q.appliedReply}"
                        </span>
                      </span>
                    </div>
                    <span className="font-mono text-[10.5px] tracking-wide font-medium text-[#84C49B]">
                      CLIENT_REPLY
                    </span>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => handleSubmit(e, q)}
                    className="mt-3 space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) =>
                          setDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder={`Record client reply to resolve ${targetField.label}...`}
                        aria-label={`Client reply for ${targetField.label}`}
                        className="flex-1 min-w-0 text-xs px-3 py-2 bg-[#0C0C0F] border border-[#2D2D35] rounded text-[#EAE7E0] placeholder:text-[#66645F] focus:border-[#B9B4A9] focus:outline-none transition-colors"
                      />
                      <button
                        type="submit"
                        disabled={!draft.trim()}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded hover:bg-[#CCC7BC] disabled:bg-[#232329] disabled:text-[#63615C] disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Send className="w-3 h-3" aria-hidden="true" />
                        Apply Reply
                      </button>
                    </div>

                    {isTargetLocked && (
                      <div className="flex items-start gap-2 text-[11.5px] text-[#E6C792] bg-[#1F1A12] border border-[#3E321F] rounded px-3 py-2">
                        <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#DFB575]" aria-hidden="true" />
                        <span>
                          <strong className="font-semibold text-[#F2D5A5]">
                            {targetField.label}
                          </strong>{' '}
                          is locked with{' '}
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
