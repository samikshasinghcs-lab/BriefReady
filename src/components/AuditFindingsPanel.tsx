import React, { useMemo, useState } from 'react';
import { Crosshair } from 'lucide-react';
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
    if (finding.polarity === 'excluded') return 'text-slate-700 font-semibold';
    switch (finding.status) {
      case 'CONFIRMED':
        return 'text-emerald-700 font-semibold';
      case 'CONFLICT':
        return 'text-red-700 font-semibold';
      case 'UNCLEAR':
        return 'text-amber-700 font-semibold';
      case 'MISSING':
        return 'text-red-700 font-semibold';
    }
  };

  const getStatusLabel = (finding: AuditFinding): string => {
    if (finding.polarity === 'excluded') return 'CONFIRMED EXCLUSION';
    return finding.status;
  };

  return (
    <section
      aria-label="Audit Findings"
      className="bg-white border border-slate-200 rounded-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Dual-Gate Audit Findings
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any quoted finding to inspect its exact raw character span above.
          </p>
        </div>

        {/* Interactive segmented filter control */}
        <div
          role="tablist"
          aria-label="Filter audit findings"
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md"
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
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-slate-500">
          {findings.length === 0
            ? 'No findings yet. Paste a client message or select a benchmark preset to run the audit.'
            : `No findings match the "${filter.toLowerCase()}" filter.`}
        </div>
      ) : (
        <ul className="divide-y divide-slate-200">
          {filtered.map((finding) => {
            const isSelected = selectedFindingId === finding.id;
            const hasSpan = Boolean(finding.span || finding.conflictSpans?.length);

            return (
              <li
                key={finding.id}
                className={`px-4 py-3.5 transition-colors ${
                  isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50/80'
                }`}
              >
                {/* Unboxed metadata header row (Zero-Pill discipline) */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={getStatusTextClass(finding)}>
                      {getStatusLabel(finding)}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-medium text-slate-700">
                      {finding.pillarLabel}
                    </span>
                    {finding.polarity !== 'positive' &&
                      finding.polarity !== 'unresolved' && (
                        <>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-500 font-mono">
                            polarity: {finding.polarity}
                          </span>
                        </>
                      )}
                  </div>

                  {/* Interactive character span jump button */}
                  {hasSpan && finding.span && (
                    <button
                      type="button"
                      onClick={() => onSelectFinding(finding)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                        isSelected
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-blue-600 hover:text-blue-700'
                      }`}
                    >
                      <Crosshair className="w-3 h-3" aria-hidden="true" />
                      <span>
                        [{finding.span[0]}, {finding.span[1]})
                      </span>
                    </button>
                  )}
                </div>

                {/* Primary claim */}
                <p className="text-sm font-medium text-slate-900 mt-1.5">
                  {finding.claim}
                </p>

                {/* Verbatim quote(s) */}
                {finding.conflictSpans && finding.conflictSpans.length > 0 ? (
                  <div className="mt-2 space-y-1.5">
                    {finding.conflictSpans.map((cs, idx) => (
                      <button
                        key={`${finding.id}-cs-${idx}`}
                        type="button"
                        onClick={() => onSelectFinding(finding)}
                        className="w-full text-left flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 text-xs bg-red-50/70 border border-red-200 rounded hover:border-red-400 transition-colors cursor-pointer"
                      >
                        <span className="text-red-900">
                          <span className="font-semibold">{cs.label}:</span>{' '}
                          <span className="font-mono">"{cs.quote}"</span>
                        </span>
                        <span className="font-mono text-red-700 tabular-nums">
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
                      className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-mono text-slate-700 hover:text-blue-700 text-left cursor-pointer"
                    >
                      <span className="text-slate-400">Quote:</span>
                      <span className="underline decoration-slate-300 underline-offset-2">
                        "{finding.quote}"
                      </span>
                    </button>
                  )
                )}

                {/* Ambiguity / contradiction explanation & candidate meanings */}
                {finding.ambiguityNote && (
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    {finding.ambiguityNote}
                  </p>
                )}

                {finding.candidateMeanings && finding.candidateMeanings.length > 0 && (
                  <div className="mt-2 text-xs text-slate-600 bg-amber-50/70 border border-amber-200 rounded px-3 py-2">
                    <div className="font-medium text-amber-900 mb-1">
                      Candidate meanings (requires explicit client choice):
                    </div>
                    <ul className="list-disc list-inside space-y-0.5 text-amber-950">
                      {finding.candidateMeanings.map((meaning, idx) => (
                        <li key={idx}>{meaning}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Gate 2 verification note */}
                <p className="mt-1.5 text-[11px] text-slate-400">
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
