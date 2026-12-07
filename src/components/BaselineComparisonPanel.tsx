import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { SILENT_GUESS_FIXTURES } from '../engine/baselineFixtures';
import type { BriefField, BriefFieldKey, PipelineResult } from '../engine/types';

interface BaselineComparisonPanelProps {
  activePresetId: string | null;
  fields: Record<BriefFieldKey, BriefField>;
  pipeline: PipelineResult;
  onSelectPreset: (presetId: string) => void;
  onClose: () => void;
}

export function BaselineComparisonPanel({
  activePresetId,
  fields,
  pipeline,
  onSelectPreset,
  onClose,
}: BaselineComparisonPanelProps) {
  const fixture = activePresetId ? SILENT_GUESS_FIXTURES[activePresetId] : null;

  return (
    <section
      id="baseline-comparison"
      aria-label="Silent-Guess Baseline Comparison"
      className="bg-[#131316] border border-[#2A2A32] rounded-lg overflow-hidden console-shadow"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-4 bg-[#17171B] border-b border-[#26262C]">
        <div className="space-y-1">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#B9B4A9]">
            Comparative Audit · Static Reference Fixture
          </div>
          <h2 className="font-editorial text-xl font-normal tracking-tight text-[#EAE7E0]">
            Silent-Guess Baseline Comparison
            {fixture ? ` — ${fixture.presetCode}: ${fixture.failureHeadline}` : ''}
          </h2>
          <p className="text-xs text-[#9A9893]">
            Pre-recorded unconstrained brief-generator failure modes versus BriefReady&apos;s live deterministic audit (zero live model or API calls).
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#D6D2C9] bg-[#121215] border border-[#34343D] rounded hover:border-[#B9B4A9] hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
          Close Comparison
        </button>
      </div>

      {/* Explicit Static Fixture Mode Disclosure */}
      <div className="px-6 py-3 bg-[#0E0E11] border-b border-[#26262C] flex items-start gap-2.5 text-xs text-[#A6A39C]">
        <Info className="w-4 h-4 text-[#B9B4A9] shrink-0 mt-0.5" aria-hidden="true" />
        <span className="leading-relaxed">
          <strong className="text-[#EAE7E0] font-semibold">
            Static Reference Fixture Mode:
          </strong>{' '}
          The unconstrained baseline entries below are pre-recorded benchmark examples demonstrating silent invention, negation misreads, ignored conflicts, and filler questions. BriefReady makes zero external model calls.
        </span>
      </div>

      {!fixture ? (
        <div className="px-6 py-6 space-y-4 text-sm text-[#A6A39C]">
          <p>
            Static baseline fixtures are available for benchmark cases{' '}
            <span className="font-mono text-xs text-[#EAE7E0]">C1–C7</span>. Custom pasted messages are audited purely locally without generating a synthetic baseline.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {(['c1', 'c2', 'c5', 'c6', 'c7'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPreset(id)}
                className="px-3 py-1.5 text-xs font-medium text-[#EAE7E0] bg-[#18181D] border border-[#34343D] rounded hover:border-[#B9B4A9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Load {id.toUpperCase()} Comparison
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-6 space-y-5">
          <p className="text-xs text-[#A6A39C] leading-relaxed max-w-4xl">
            {fixture.summary}
          </p>

          <div className="overflow-x-auto border border-[#26262C] rounded-md">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-[#17171B] text-[#A6A39C] border-b border-[#26262C]">
                <tr>
                  <th className="py-3 px-4 font-semibold w-44">Brief Field</th>
                  <th className="py-3 px-4 font-semibold">
                    Unconstrained Baseline Fixture (No Source Span)
                  </th>
                  <th className="py-3 px-4 font-semibold">
                    BriefReady Deterministic Output (Live Audit)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#202026] align-top">
                {fixture.unconstrainedClaims.map((claim, idx) => {
                  const actualField = fields[claim.fieldKey];
                  const spanLabel = actualField?.sourceSpan
                    ? `[${actualField.sourceSpan[0]}, ${actualField.sourceSpan[1]})`
                    : null;

                  return (
                    <tr key={`${fixture.presetId}-${claim.fieldKey}-${idx}`}>
                      <td className="py-3.5 px-4 font-medium text-[#EAE7E0]">
                        <div>{claim.fieldLabel}</div>
                        <div className="text-[11px] text-[#E08585] font-semibold mt-0.5">
                          {claim.failureCategory}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 bg-[#1D1214]">
                        <div className="flex items-start gap-2 text-[#EAE7E0] font-medium">
                          <AlertTriangle
                            className="w-3.5 h-3.5 text-[#E08585] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{claim.fabricatedValue}</span>
                        </div>
                        <p className="text-[11.5px] text-[#B5A3A6] mt-1.5 leading-relaxed">
                          {claim.riskExplanation}
                        </p>
                        <div className="text-[11px] font-mono text-[#E08585] mt-1.5">
                          Source anchor: NONE (fabricated assumption)
                        </div>
                      </td>

                      <td className="py-3.5 px-4 bg-[#111B15]">
                        <div className="flex items-start gap-2 text-[#EAE7E0] font-medium">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-[#84C49B] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{actualField ? actualField.value : 'To be confirmed'}</span>
                        </div>
                        {actualField?.conflictWarning && (
                          <p className="text-[11.5px] text-[#E08585] mt-1.5 font-medium">
                            Flagged: {actualField.conflictWarning}
                          </p>
                        )}
                        <div className="text-[11px] font-mono text-[#9ABEA7] mt-1.5 tabular-nums">
                          Provenance: {actualField ? actualField.provenance : 'UNRESOLVED'}
                          {spanLabel ? ` · Raw span ${spanLabel}` : ' · No silent fabrication'}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {fixture.paddedQuestions && fixture.paddedQuestions.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div className="border border-[#452328] bg-[#1D1214] rounded-md p-4 space-y-2">
                <div className="text-xs font-semibold text-[#E08585]">
                  Unconstrained Baseline Fixture: Question Bloat ({fixture.paddedQuestions.length} filler questions)
                </div>
                <ul className="list-disc list-inside space-y-1 text-xs text-[#C8B8BA]">
                  {fixture.paddedQuestions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>

              <div className="border border-[#243D2E] bg-[#111B15] rounded-md p-4 space-y-2">
                <div className="text-xs font-semibold text-[#84C49B] tabular-nums">
                  BriefReady Deterministic Output: {pipeline.questions.length} clarifying questions
                </div>
                <p className="text-xs text-[#A9C7B5] leading-relaxed">
                  All {pipeline.trace.corePillarsSatisfied}/{pipeline.trace.totalCorePillars} core pillars are verified with verbatim character spans. BriefReady suppresses filler discovery questions once core scope, assets, timeline, and acceptance criteria are settled.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
