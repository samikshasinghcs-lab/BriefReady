import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { BriefField, BriefFieldKey, PipelineResult } from '../engine/types';

interface RuleTraceSectionProps {
  pipeline: PipelineResult;
  fields: Record<BriefFieldKey, BriefField>;
}

export function RuleTraceSection({ pipeline, fields }: RuleTraceSectionProps) {
  const [expanded, setExpanded] = useState(false);

  const provenanceCounts = (Object.values(fields) as BriefField[]).reduce(
    (acc, f) => {
      acc[f.provenance] = (acc[f.provenance] ?? 0) + 1;
      return acc;
    },
    {
      QUOTE_VERIFIED: 0,
      CLIENT_REPLY: 0,
      USER_EDITED: 0,
      UNRESOLVED: 0,
    }
  );

  return (
    <section
      id="rule-trace"
      aria-label="Deterministic 5-Stage Pipeline Trace"
      className="bg-white border border-slate-200 rounded-lg"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          {expanded ? (
            <ChevronDown className="w-4 h-4 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-500" aria-hidden="true" />
          )}
          <span className="text-sm font-semibold text-slate-900">
            Deterministic 5-Stage Pipeline Trace
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
          <span>
            Gate 1: {pipeline.trace.gate1Passed}/{pipeline.trace.gate1Checked} exact spans
          </span>
          <span aria-hidden="true">·</span>
          <span>{pipeline.trace.candidatesExtracted} slot candidates</span>
          <span aria-hidden="true">·</span>
          <span>{pipeline.trace.questionsGenerated} ranked questions</span>
          <span aria-hidden="true">·</span>
          <span>{provenanceCounts.USER_EDITED} locked edits</span>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-200 px-4 py-4 space-y-4">
          {/* Stage Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70">
              <div className="font-mono font-semibold text-slate-900">
                1. normalizeNoise()
              </div>
              <p className="text-slate-600 mt-1 tabular-nums">
                Raw {pipeline.trace.rawLength} chars → Cleaned{' '}
                {pipeline.trace.cleanedLength} chars ({pipeline.trace.strippedCount}{' '}
                stripped prefix{pipeline.trace.strippedCount === 1 ? '' : 'es'})
              </p>
            </div>

            <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70">
              <div className="font-mono font-semibold text-slate-900">
                2. extractTypedSlots()
              </div>
              <p className="text-slate-600 mt-1 tabular-nums">
                Extracted {pipeline.trace.candidatesExtracted} typed slot matches across 5-token negation/hedge windows.
              </p>
            </div>

            <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70">
              <div className="font-mono font-semibold text-slate-900">
                3. verifyDualGate()
              </div>
              <p className="text-slate-600 mt-1 tabular-nums">
                Gate 1 verified {pipeline.trace.gate1Passed}/{pipeline.trace.gate1Checked} verbatim substrings; {pipeline.trace.exclusionsCount} excluded, {pipeline.trace.conflictCount} conflicts.
              </p>
            </div>

            <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70">
              <div className="font-mono font-semibold text-slate-900">
                4. scoreAndRankQuestions()
              </div>
              <p className="text-slate-600 mt-1 tabular-nums">
                Scored {pipeline.trace.questionsGenerated} clarifying questions deterministically from P1 to P5.
              </p>
            </div>

            <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70">
              <div className="font-mono font-semibold text-slate-900">
                5. reconcileStateWithProvenance()
              </div>
              <p className="text-slate-600 mt-1 tabular-nums">
                {provenanceCounts.QUOTE_VERIFIED} quote · {provenanceCounts.CLIENT_REPLY} reply · {provenanceCounts.USER_EDITED} locked · {provenanceCounts.UNRESOLVED} unresolved.
              </p>
            </div>
          </div>

          {/* Stripped Chat Noise Table */}
          {pipeline.offsetMap.strippedSpans.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-800 mb-1.5">
                Stripped Chat Noise (Preserved in Raw Offset Map)
              </h3>
              <div className="overflow-x-auto border border-slate-200 rounded-md">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3 font-medium">Raw Span</th>
                      <th className="py-2 px-3 font-medium">Stripped Text</th>
                      <th className="py-2 px-3 font-medium">Classification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pipeline.offsetMap.strippedSpans.map((sp, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3 font-mono text-slate-700 tabular-nums">
                          [{sp.start}, {sp.end})
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-900">
                          "{sp.text}"
                        </td>
                        <td className="py-2 px-3 text-slate-600">{sp.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Question Scoring Breakdown Table */}
          {pipeline.questions.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-800 mb-1.5">
                Closed-Form Priority Scoring Audit
              </h3>
              <div className="overflow-x-auto border border-slate-200 rounded-md">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3 font-medium">Rank</th>
                      <th className="py-2 px-3 font-medium">Tier</th>
                      <th className="py-2 px-3 font-medium">Pillar</th>
                      <th className="py-2 px-3 font-medium text-right">Blocker × 10</th>
                      <th className="py-2 px-3 font-medium text-right">Blast Radius</th>
                      <th className="py-2 px-3 font-medium text-right">Redundancy</th>
                      <th className="py-2 px-3 font-medium text-right">Total Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {pipeline.questions.map((q) => (
                      <tr key={q.id}>
                        <td className="py-2 px-3 font-mono text-slate-800">#{q.rank}</td>
                        <td className="py-2 px-3 font-semibold text-slate-800">
                          {q.priorityTier}
                        </td>
                        <td className="py-2 px-3 text-slate-700">{q.pillarLabel}</td>
                        <td className="py-2 px-3 font-mono text-right text-slate-700">
                          {q.blockerWeight * 10}
                        </td>
                        <td className="py-2 px-3 font-mono text-right text-slate-700">
                          +{q.blastRadiusBonus}
                        </td>
                        <td className="py-2 px-3 font-mono text-right text-slate-700">
                          −{q.redundancyPenalty}
                        </td>
                        <td className="py-2 px-3 font-mono font-semibold text-right text-slate-900">
                          {q.score}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
