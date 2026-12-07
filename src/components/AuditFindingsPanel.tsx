import React, { useMemo, useState } from 'react';
import { ArrowUpLeft } from 'lucide-react';
import type { AuditFinding, FindingStatus } from '../engine/types';

interface AuditFindingsPanelProps {
  findings: AuditFinding[];
  selectedFindingId: string | null;
  onSelectFinding: (finding: AuditFinding) => void;
}

type FilterOption = 'ALL' | FindingStatus;

export function AuditFindingsPanel({
  findings,
  selectedFindingId,
  onSelectFinding,
}: AuditFindingsPanelProps) {
  const [filter, setFilter] = useState<FilterOption>('ALL');

  const counts = useMemo(() => {
    return {
      ALL: findings.length,
      CONFIRMED: findings.filter((f) => f.status === 'CONFIRMED').length,
      CONFLICT: findings.filter((f) => f.status === 'CONFLICT').length,
      UNCLEAR: findings.filter((f) => f.status === 'UNCLEAR').length,
      MISSING: findings.filter((f) => f.status === 'MISSING').length,
    };
  }, [findings]);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return findings;
    return findings.filter((f) => f.status === filter);
  }, [findings, filter]);

  const filterTabs: Array<{ key: FilterOption; label: string }> = [
    { key: 'ALL', label: 'All' },
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'CONFLICT', label: 'Conflicts' },
    { key: 'UNCLEAR', label: 'Unclear' },
    { key: 'MISSING', label: 'Missing' },
  ];

  const getStatusTextClass = (finding: AuditFinding): string => {
    if (finding.polarity === 'excluded') return 'text-[#A6A39C] font-semibold';
    switch (finding.status) {
      case 'CONFIRMED':
        return 'text-[#84C49B] font-semibold';
      case 'CONFLICT':
        return 'text-[#E08585] font-semibold';
      case 'UNCLEAR':
        return 'text-[#DFB575] font-semibold';
      case 'MISSING':
        return 'text-[#E08585] font-semibold';
    }
  };

  const getStatusLabel = (finding: AuditFinding): string => {
    if (finding.polarity === 'excluded') return 'Confirmed Exclusion';
    switch (finding.status) {
      case 'CONFIRMED':
        return 'Confirmed';
      case 'CONFLICT':
        return 'Conflict';
      case 'UNCLEAR':
        return 'Unclear';
      case 'MISSING':
        return 'Missing';
    }
  };

  return (
    <section
      id="audit"
      aria-label="Dual-Gate Audit Findings"
      className="space-y-4"
    >
      {/* Editorial Section Header */}
      <div className="space-y-3">
        <div className="space-y-1">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-[11px] font-medium tracking-wider text-[#B9B4A9] tabular-nums">
              03
            </span>
            <h2 className="font-editorial text-2xl font-normal tracking-tight text-[#EAE7E0]">
              Dual-Gate Audit Ledger
            </h2>
          </div>
          <p className="text-xs text-[#8F8C85]">
            Select any coordinate to inspect its exact verbatim match in the manuscript.
          </p>
        </div>

        {/* Hairline Tab Rail */}
        <div
          role="tablist"
          aria-label="Filter audit findings"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#26262C]"
        >
          {filterTabs.map((tab) => {
            const isActive = filter === tab.key;
            const count = counts[tab.key];
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFilter(tab.key)}
                className={`pb-2.5 -mb-px text-xs border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                  isActive
                    ? 'border-[#B9B4A9] text-[#EAE7E0] font-semibold'
                    : 'border-transparent text-[#8F8C85] hover:text-[#EAE7E0] font-medium'
                }`}
              >
                {tab.label}{' '}
                <span className="font-mono text-[11px] text-[#75726C] ml-0.5">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#7D7A74] border-b border-[#26262C]">
          {findings.length === 0
            ? 'No findings yet. Paste a client message or choose a benchmark case.'
            : `No audit findings in the "${filter.toLowerCase()}" category.`}
        </div>
      ) : (
        <ul className="divide-y divide-[#202026] border-b border-[#26262C]">
          {filtered.map((finding) => {
            const isSelected = selectedFindingId === finding.id;
            const hasSpan = Boolean(finding.span || finding.conflictSpans?.length);

            return (
              <li
                key={finding.id}
                className={`py-4 px-3.5 -mx-3.5 transition-colors rounded-md ${
                  isSelected ? 'bg-[#1D1D22]' : 'hover:bg-[#18181D]'
                }`}
              >
                {/* Metadata line */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={getStatusTextClass(finding)}>
                      {getStatusLabel(finding)}
                    </span>
                    <span className="text-[#3A3A44]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#C8C5BE] font-medium">
                      {finding.pillarLabel}
                    </span>
                    {finding.polarity !== 'positive' &&
                      finding.polarity !== 'unresolved' && (
                        <>
                          <span className="text-[#3A3A44]" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono text-[11px] text-[#8F8C85]">
                            polarity: {finding.polarity}
                          </span>
                        </>
                      )}
                  </div>

                  {hasSpan && finding.span && (
                    <button
                      type="button"
                      onClick={() => onSelectFinding(finding)}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11.5px] font-mono rounded border transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                        isSelected
                          ? 'bg-[#B9B4A9] text-[#0B0B0D] border-[#B9B4A9] font-medium'
                          : 'bg-[#121215] text-[#D4CFC4] border-[#34343D] hover:border-[#B9B4A9]'
                      }`}
                    >
                      <ArrowUpLeft className="w-3 h-3" aria-hidden="true" />
                      <span>
                        [{finding.span[0]}, {finding.span[1]})
                      </span>
                    </button>
                  )}
                </div>

                {/* Claim prose */}
                <p className="text-[14.5px] font-medium text-[#EAE7E0] mt-1.5 leading-snug">
                  {finding.claim}
                </p>

                {/* Verbatim quote or paired conflict spans */}
                {finding.conflictSpans && finding.conflictSpans.length > 0 ? (
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {finding.conflictSpans.map((cs, idx) => (
                      <button
                        key={`${finding.id}-cs-${idx}`}
                        type="button"
                        onClick={() => onSelectFinding(finding)}
                        className="text-left flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs bg-[#241416] border border-[#452328] rounded hover:border-[#E08585] transition-colors cursor-pointer"
                      >
                        <span className="text-[#F0C4C4]">
                          <span className="font-semibold">{cs.label}:</span>{' '}
                          <span className="font-mono">"{cs.quote}"</span>
                        </span>
                        <span className="font-mono text-[11px] text-[#E08585] tabular-nums">
                          [{cs.span[0]}, {cs.span[1]})
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  finding.quote && (
                    <button
                      type="button"
                      onClick={() => onSelectFinding(finding)}
                      className="mt-1.5 inline-flex items-baseline gap-1.5 text-xs font-mono text-[#B9B4A9] hover:text-[#EAE7E0] text-left cursor-pointer"
                    >
                      <span className="font-sans text-[#7D7A74]">Source:</span>
                      <span className="underline decoration-[#45433E] underline-offset-4 hover:decoration-[#B9B4A9]">
                        "{finding.quote}"
                      </span>
                    </button>
                  )
                )}

                {finding.ambiguityNote && (
                  <p className="mt-2 text-xs text-[#A6A39C] leading-relaxed">
                    {finding.ambiguityNote}
                  </p>
                )}

                {finding.candidateMeanings && finding.candidateMeanings.length > 0 && (
                  <div className="mt-2.5 px-3.5 py-2.5 bg-[#1F1A12] border border-[#3E321F] rounded text-xs">
                    <div className="font-medium text-[#DFB575] mb-1">
                      Candidate meanings (requires explicit client confirmation):
                    </div>
                    <ul className="list-disc list-inside space-y-0.5 text-[#D8C5A5]">
                      {finding.candidateMeanings.map((meaning, idx) => (
                        <li key={idx}>{meaning}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="mt-1.5 text-[11px] text-[#75726C]">
                  {finding.gate2Note}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
