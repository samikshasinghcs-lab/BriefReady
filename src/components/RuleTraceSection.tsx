import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { BriefField, BriefFieldKey, PipelineResult } from '../engine/types';

interface RuleTraceSectionProps {
  pipeline: PipelineResult;
  fields: Record<BriefFieldKey, BriefField>;
  defaultExpanded?: boolean;
}

export function RuleTraceSection({
  pipeline,
  fields,
  defaultExpanded = false,
}: RuleTraceSectionProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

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
      className="bg-[#131316] border border-[#26262C] rounded-lg overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="w-full flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-left hover:bg-[#17171B] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          {expanded ? (
            <ChevronDown className="w-4 h-4 text-[#B9B4A9]" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[#7D7A74]" aria-hidden="true" />
          )}
          <span className="font-mono text-[11px] font-medium tracking-wider text-[#B9B4A9]">
            06
          </span>
          <span className="font-editorial text-lg font-normal tracking-tight text-[#EAE7E0]">
            Deterministic 5-Stage Pipeline Trace
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#8F8C85] tabular-nums">
          <span>
            Gate 1:{' '}
            <strong className="font-mono font-medium text-[#EAE7E0]">
              {pipeline.trace.gate1Passed}/{pipeline.trace.gate1Checked}
            </strong>{' '}
            exact spans
          </span>
          <span className="text-[#3A3A44]" aria-hidden="true">
            ·
          </span>
          <span>
            <strong className="font-mono font-medium text-[#EAE7E0]">
              {pipeline.trace.candidatesExtracted}
            </strong>{' '}
            slot candidates
          </span>
          <span className="text-[#3A3A44]" aria-hidden="true">
            ·
          </span>
          <span>
            <strong className="font-mono font-medium text-[#EAE7E0]">
              {pipeline.trace.questionsGenerated}
            </strong>{' '}
            ranked questions
          </span>
          <span className="text-[#3A3A44]" aria-hidden="true">
            ·
          </span>
          <span>
            <strong className="font-mono font-medium text-[#B5B9D6]">
              {provenanceCounts.USER_EDITED}
            </strong>{' '}
            locked edits
          </span>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-[#26262C] px-6 py-6 space-y-6 bg-[#0E0E11]">
          {/* 5-Stage Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#26262C] rounded-md bg-[#131316] divide-y sm:divide-y-0 lg:divide-x divide-[#26262C] text-xs">
            <div className="p-4 space-y-1.5">
              <div className="font-mono text-[11.5px] font-semibold text-[#EAE7E0]">
                1. normalizeNoise()
              </div>
              <p className="text-[#9A9893] leading-relaxed tabular-nums">
                Raw {pipeline.trace.rawLength} chars → Cleaned{' '}
                {pipeline.trace.cleanedLength} chars ({pipeline.trace.strippedCount}{' '}
                stripped prefix{pipeline.trace.strippedCount === 1 ? '' : 'es'})
              </p>
            </div>

            <div className="p-4 space-y-1.5">
              <div className="font-mono text-[11.5px] font-semibold text-[#EAE7E0]">
                2. extractTypedSlots()
              </div>
              <p className="text-[#9A9893] leading-relaxed tabular-nums">
                Extracted {pipeline.trace.candidatesExtracted} typed slot matches across 5-token negation and hedge windows.
              </p>
            </div>

            <div className="p-4 space-y-1.5">
              <div className="font-mono text-[11.5px] font-semibold text-[#EAE7E0]">
                3. verifyDualGate()
              </div>
              <p className="text-[#9A9893] leading-relaxed tabular-nums">
                Gate 1 verified {pipeline.trace.gate1Passed}/{pipeline.trace.gate1Checked} verbatim substrings; {pipeline.trace.exclusionsCount} excluded, {pipeline.trace.conflictCount} conflicts.
              </p>
            </div>

            <div className="p-4 space-y-1.5">
              <div className="font-mono text-[11.5px] font-semibold text-[#EAE7E0]">
                4. scoreAndRankQuestions()
              </div>
              <p className="text-[#9A9893] leading-relaxed tabular-nums">
                Scored {pipeline.trace.questionsGenerated} clarifying questions deterministically from P1 to P5.
              </p>
            </div>

            <div className="p-4 space-y-1.5">
              <div className="font-mono text-[11.5px] font-semibold text-[#EAE7E0]">
                5. reconcileStateWithProvenance()
              </div>
              <p className="text-[#9A9893] leading-relaxed tabular-nums">
                {provenanceCounts.QUOTE_VERIFIED} quote · {provenanceCounts.CLIENT_REPLY} reply · {provenanceCounts.USER_EDITED} locked · {provenanceCounts.UNRESOLVED} unresolved.
              </p>
            </div>
          </div>

          {/* Stripped Chat Noise Table */}
          {pipeline.offsetMap.strippedSpans.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#EAE7E0]">
                Stripped Chat Noise (Preserved in Raw Offset Map)
              </h3>
              <div className="overflow-x-auto border border-[#26262C] rounded-md bg-[#131316]">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-[#17171B] text-[#9A9893] border-b border-[#26262C]">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Raw Span</th>
                      <th className="py-2.5 px-4 font-medium">Stripped Text</th>
                      <th className="py-2.5 px-4 font-medium">Classification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#202026]">
                    {pipeline.offsetMap.strippedSpans.map((sp, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-4 font-mono text-[#B9B4A9] tabular-nums">
                          [{sp.start}, {sp.end})
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[#EAE7E0]">
                          "{sp.text}"
                        </td>
                        <td className="py-2.5 px-4 text-[#9A9893]">{sp.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Question Scoring Breakdown Table */}
          {pipeline.questions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#EAE7E0]">
                Closed-Form Priority Scoring Audit
              </h3>
              <div className="overflow-x-auto border border-[#26262C] rounded-md bg-[#131316]">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-[#17171B] text-[#9A9893] border-b border-[#26262C]">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Rank</th>
                      <th className="py-2.5 px-4 font-medium">Tier</th>
                      <th className="py-2.5 px-4 font-medium">Pillar</th>
                      <th className="py-2.5 px-4 font-medium text-right">Blocker × 10</th>
                      <th className="py-2.5 px-4 font-medium text-right">Blast Radius</th>
                      <th className="py-2.5 px-4 font-medium text-right">Redundancy</th>
                      <th className="py-2.5 px-4 font-medium text-right">Total Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#202026] tabular-nums">
                    {pipeline.questions.map((q) => (
                      <tr key={q.id}>
                        <td className="py-2.5 px-4 font-mono text-[#EAE7E0]">#{q.rank}</td>
                        <td className="py-2.5 px-4 font-semibold text-[#EAE7E0]">
                          {q.priorityTier}
                        </td>
                        <td className="py-2.5 px-4 text-[#A6A39C]">{q.pillarLabel}</td>
                        <td className="py-2.5 px-4 font-mono text-right text-[#A6A39C]">
                          {q.blockerWeight * 10}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-right text-[#A6A39C]">
                          +{q.blastRadiusBonus}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-right text-[#A6A39C]">
                          −{q.redundancyPenalty}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-right text-[#EAE7E0]">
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
