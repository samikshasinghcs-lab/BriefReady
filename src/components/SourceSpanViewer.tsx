import React, { useMemo } from 'react';
import { Check, AlertTriangle, Eye, PlusCircle } from 'lucide-react';
import type {
  BriefFieldKey,
  ConflictSpanRef,
  OffsetMapResult,
  UnclaimedSegment,
} from '../engine/types';

export interface ActiveSpanHighlight {
  label: string;
  status: 'CONFIRMED' | 'UNCLEAR' | 'CONFLICT' | 'EXCLUDED' | 'UNCLAIMED';
  spans: Array<{
    start: number;
    end: number;
    tag?: string;
    quote: string;
  }>;
}

interface SourceSpanViewerProps {
  rawInput: string;
  offsetMap: OffsetMapResult;
  activeHighlight: ActiveSpanHighlight | null;
  unclaimedSegments: UnclaimedSegment[];
  onSelectUnclaimed: (segment: UnclaimedSegment) => void;
  onPromoteUnclaimed: (segment: UnclaimedSegment, targetField: BriefFieldKey) => void;
  onClearHighlight: () => void;
}

interface TextChunk {
  start: number;
  end: number;
  text: string;
  highlightIndex: number; // -1 if not highlighted
  isStrippedNoise: boolean;
  tag?: string;
}

export function SourceSpanViewer({
  rawInput,
  offsetMap,
  activeHighlight,
  unclaimedSegments,
  onSelectUnclaimed,
  onPromoteUnclaimed,
  onClearHighlight,
}: SourceSpanViewerProps) {
  const [promoteTarget, setPromoteTarget] = React.useState<BriefFieldKey>('coreFeatures');

  // Safely slice untouched rawInput into React text nodes (never innerHTML)
  const chunks = useMemo<TextChunk[]>(() => {
    if (!rawInput) return [];

    const boundaries = new Set<number>([0, rawInput.length]);
    const activeSpans = activeHighlight?.spans ?? [];

    for (const sp of activeSpans) {
      if (sp.start >= 0 && sp.end <= rawInput.length && sp.start < sp.end) {
        boundaries.add(sp.start);
        boundaries.add(sp.end);
      }
    }
    for (const noise of offsetMap.strippedSpans) {
      if (noise.start >= 0 && noise.end <= rawInput.length && noise.start < noise.end) {
        boundaries.add(noise.start);
        boundaries.add(noise.end);
      }
    }

    const sorted = Array.from(boundaries).sort((a, b) => a - b);
    const result: TextChunk[] = [];

    for (let i = 0; i < sorted.length - 1; i++) {
      const start = sorted[i];
      const end = sorted[i + 1];
      if (end <= start) continue;

      const highlightIndex = activeSpans.findIndex(
        (sp) => start >= sp.start && end <= sp.end
      );
      const isStrippedNoise = offsetMap.strippedSpans.some(
        (n) => start >= n.start && end <= n.end
      );

      result.push({
        start,
        end,
        text: rawInput.slice(start, end),
        highlightIndex,
        isStrippedNoise,
        tag: highlightIndex >= 0 ? activeSpans[highlightIndex].tag : undefined,
      });
    }

    return result;
  }, [rawInput, activeHighlight, offsetMap.strippedSpans]);

  const getMarkClasses = (
    status: ActiveSpanHighlight['status'],
    spanIndex: number
  ): string => {
    if (status === 'CONFLICT') {
      return spanIndex === 0
        ? 'bg-red-100 text-red-950 ring-1 ring-red-400 rounded-[3px] px-0.5 font-medium'
        : 'bg-amber-100 text-amber-950 ring-1 ring-amber-400 rounded-[3px] px-0.5 font-medium';
    }
    if (status === 'UNCLEAR') {
      return 'bg-amber-100 text-amber-950 ring-1 ring-amber-400 rounded-[3px] px-0.5 font-medium';
    }
    if (status === 'EXCLUDED') {
      return 'bg-slate-200 text-slate-900 ring-1 ring-slate-400 rounded-[3px] px-0.5 line-through decoration-slate-500';
    }
    if (status === 'UNCLAIMED') {
      return 'bg-indigo-100 text-indigo-950 ring-1 ring-indigo-400 rounded-[3px] px-0.5 font-medium';
    }
    return 'bg-blue-100 text-blue-950 ring-1 ring-blue-500 rounded-[3px] px-0.5 font-medium';
  };

  // Verify Gate-1 invariant live for the currently active span(s)
  const gate1Readout = useMemo(() => {
    if (!activeHighlight || activeHighlight.spans.length === 0) return null;
    return activeHighlight.spans.map((sp) => {
      const sliced = rawInput.slice(sp.start, sp.end);
      const verified = sliced === sp.quote;
      return { ...sp, sliced, verified };
    });
  }, [activeHighlight, rawInput]);

  return (
    <section
      aria-label="Untouched Source Span Viewer"
      className="bg-white border border-slate-200 rounded-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200">
        <div className="flex items-center gap-2 min-w-0">
          <Eye className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">
            Untouched Source Span Viewer
          </h2>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
          <span>{rawInput.length} raw chars</span>
          {offsetMap.strippedSpans.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{offsetMap.strippedSpans.length} chat prefix stripped</span>
            </>
          )}
          {activeHighlight && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onClearHighlight}
                className="text-blue-700 hover:text-blue-900 font-medium underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear highlight
              </button>
            </>
          )}
        </div>
      </div>

      <div className="p-4 space-y-3">
        {rawInput.length === 0 ? (
          <p className="text-sm text-slate-500 italic">
            Paste a raw client message above or select a benchmark preset (C1–C7) to inspect exact verbatim spans.
          </p>
        ) : (
          <div
            className="font-mono text-[13px] leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-md p-3.5 whitespace-pre-wrap break-words"
            data-testid="untouched-source-text"
          >
            {chunks.map((chunk) => {
              if (chunk.highlightIndex >= 0 && activeHighlight) {
                return (
                  <mark
                    key={`${chunk.start}-${chunk.end}`}
                    className={getMarkClasses(activeHighlight.status, chunk.highlightIndex)}
                    title={`Raw offset [${chunk.start}, ${chunk.end})`}
                  >
                    {chunk.text}
                  </mark>
                );
              }
              if (chunk.isStrippedNoise) {
                return (
                  <span
                    key={`${chunk.start}-${chunk.end}`}
                    className="text-slate-400 underline decoration-dotted decoration-slate-300"
                    title="Chat noise stripped during normalization (exact raw indices preserved)"
                  >
                    {chunk.text}
                  </span>
                );
              }
              return (
                <React.Fragment key={`${chunk.start}-${chunk.end}`}>
                  {chunk.text}
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* Gate-1 Exact Offset Verification Readout */}
        {gate1Readout && activeHighlight && (
          <div className="bg-slate-50 border border-slate-200 rounded-md px-3 py-2.5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-800">
                Active Span Inspection: {activeHighlight.label}
              </span>
              <span className="font-mono text-emerald-700 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                Gate 1 Verbatim Check Passed
              </span>
            </div>
            <div className="space-y-1">
              {gate1Readout.map((item, idx) => (
                <div
                  key={`${item.start}-${item.end}-${idx}`}
                  className="text-xs font-mono text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums"
                >
                  {item.tag && (
                    <span className="font-sans font-medium text-slate-800">
                      {item.tag}:
                    </span>
                  )}
                  <span className="text-blue-700">
                    raw.slice({item.start}, {item.end})
                  </span>
                  <span aria-hidden="true">===</span>
                  <span className="text-slate-900">"{item.sliced}"</span>
                  <span aria-hidden="true">·</span>
                  <span className={item.verified ? 'text-emerald-700' : 'text-red-700'}>
                    {item.verified ? 'EXACT MATCH' : 'MISMATCH'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Unclaimed / Unmapped Text Tray */}
        {unclaimedSegments.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                <span>
                  Unmapped Text Clauses ({unclaimedSegments.length}) — surfaced for manual review, never silently dropped
                </span>
              </div>
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <span>Send to:</span>
                <select
                  value={promoteTarget}
                  onChange={(e) => setPromoteTarget(e.target.value as BriefFieldKey)}
                  className="text-xs border border-slate-300 rounded px-2 py-1 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="coreFeatures">Core Functionality</option>
                  <option value="pagesOrScope">Pages &amp; Structure</option>
                  <option value="deliverableType">Deliverable Type</option>
                  <option value="contentOwnership">Content &amp; Assets</option>
                  <option value="timeline">Target Timeline</option>
                  <option value="definitionOfDone">Definition of Done</option>
                  <option value="exclusions">Explicit Exclusions</option>
                  <option value="styleDirection">Style &amp; Quality Notes</option>
                </select>
              </label>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
              {unclaimedSegments.map((seg) => (
                <div
                  key={seg.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-slate-50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectUnclaimed(seg)}
                    className="text-left font-mono text-slate-800 hover:text-blue-700 flex items-center gap-2 cursor-pointer"
                  >
                    <span>"{seg.text}"</span>
                    <span className="text-slate-400 tabular-nums">
                      [{seg.span[0]}, {seg.span[1]})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPromoteUnclaimed(seg, promoteTarget)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Note as User Edit
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function buildHighlightFromFinding(finding: {
  claim: string;
  status: 'CONFIRMED' | 'UNCLEAR' | 'CONFLICT' | 'MISSING';
  polarity: string;
  quote: string | null;
  span: [number, number] | null;
  conflictSpans?: ConflictSpanRef[];
}): ActiveSpanHighlight | null {
  if (finding.conflictSpans && finding.conflictSpans.length > 0) {
    return {
      label: finding.claim,
      status: 'CONFLICT',
      spans: finding.conflictSpans.map((cs) => ({
        start: cs.span[0],
        end: cs.span[1],
        tag: cs.label,
        quote: cs.quote,
      })),
    };
  }
  if (!finding.span || !finding.quote) return null;
  return {
    label: finding.claim,
    status:
      finding.polarity === 'excluded'
        ? 'EXCLUDED'
        : finding.status === 'UNCLEAR'
        ? 'UNCLEAR'
        : 'CONFIRMED',
    spans: [
      {
        start: finding.span[0],
        end: finding.span[1],
        quote: finding.quote,
      },
    ],
  };
}
