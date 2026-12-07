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
      aria-label="Silent-Guess Baseline Comparison"
      className="bg-white border border-slate-200 rounded-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Silent-Guess Baseline Comparison
            {fixture ? ` — ${fixture.presetCode}: ${fixture.failureHeadline}` : ''}
          </h2>
          <p className="text-xs text-slate-500">
            Static reference fixtures illustrating unconstrained brief-generator failure modes vs. BriefReady&apos;s deterministic audit (zero live LLM or API calls).
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
          Close Comparison
        </button>
      </div>

      {/* Explicit Static Fixture Mode Disclosure */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-start gap-2 text-xs text-slate-600">
        <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong className="text-slate-800">Static Reference Fixture Mode:</strong>{' '}
          The unconstrained baseline entries below are pre-recorded benchmark examples demonstrating silent invention, negation misreads, ignored conflicts, and filler questions. BriefReady makes zero external model calls.
        </span>
      </div>

      {!fixture ? (
        <div className="px-4 py-6 space-y-3 text-sm text-slate-600">
          <p>
            Static baseline fixtures are available for benchmark presets{' '}
            <span className="font-mono text-xs text-slate-800">C1–C7</span>. Custom pasted messages are audited purely locally without generating a synthetic baseline.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {(['c1', 'c2', 'c5', 'c6', 'c7'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPreset(id)}
                className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-slate-300 rounded-md hover:border-blue-600 hover:bg-blue-50/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Load {id.toUpperCase()} Comparison
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-4 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">{fixture.summary}</p>

          <div className="overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold w-40">Brief Field</th>
                  <th className="py-2.5 px-3 font-semibold">
                    Unconstrained Baseline Fixture (No Source Span)
                  </th>
                  <th className="py-2.5 px-3 font-semibold">
                    BriefReady Deterministic Output (Live Audit)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 align-top">
                {fixture.unconstrainedClaims.map((claim, idx) => {
                  const actualField = fields[claim.fieldKey];
                  const spanLabel = actualField?.sourceSpan
                    ? `[${actualField.sourceSpan[0]}, ${actualField.sourceSpan[1]})`
                    : null;

                  return (
                    <tr key={`${fixture.presetId}-${claim.fieldKey}-${idx}`}>
                      <td className="py-3 px-3 font-medium text-slate-900">
                        <div>{claim.fieldLabel}</div>
                        <div className="text-[11px] text-red-700 font-semibold mt-0.5">
                          {claim.failureCategory}
                        </div>
                      </td>

                      <td className="py-3 px-3 bg-red-50/30">
                        <div className="flex items-start gap-1.5 text-slate-900 font-medium">
                          <AlertTriangle
                            className="w-3.5 h-3.5 text-red-700 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{claim.fabricatedValue}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                          {claim.riskExplanation}
                        </p>
                        <div className="text-[11px] font-mono text-red-700 mt-1">
                          Source anchor: NONE (fabricated assumption)
                        </div>
                      </td>

                      <td className="py-3 px-3 bg-emerald-50/25">
                        <div className="flex items-start gap-1.5 text-slate-900 font-medium">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{actualField ? actualField.value : 'To be confirmed'}</span>
                        </div>
                        {actualField?.conflictWarning && (
                          <p className="text-[11px] text-red-700 mt-1 font-medium">
                            Flagged: {actualField.conflictWarning}
                          </p>
                        )}
                        <div className="text-[11px] font-mono text-slate-600 mt-1 tabular-nums">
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="border border-red-200 bg-red-50/30 rounded-md p-3 space-y-1.5">
                <div className="text-xs font-semibold text-red-800">
                  Unconstrained Baseline Fixture: Question Bloat ({fixture.paddedQuestions.length} filler questions)
                </div>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-700">
                  {fixture.paddedQuestions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>

              <div className="border border-emerald-200 bg-emerald-50/30 rounded-md p-3 space-y-1.5">
                <div className="text-xs font-semibold text-emerald-900 tabular-nums">
                  BriefReady Deterministic Output: {pipeline.questions.length} clarifying questions
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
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
