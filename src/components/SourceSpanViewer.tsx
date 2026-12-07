import React, { useMemo } from 'react';
import { Check, Plus } from 'lucide-react';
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
  highlightIndex: number;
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
        ? 'bg-[#36171B] text-[#F5C2C2] border-b-2 border-[#E08585] px-1 rounded-[2px] font-medium'
        : 'bg-[#302413] text-[#F2D5A5] border-b-2 border-[#DFB575] px-1 rounded-[2px] font-medium';
    }
    if (status === 'UNCLEAR') {
      return 'bg-[#302413] text-[#F2D5A5] border-b-2 border-[#DFB575] px-1 rounded-[2px] font-medium';
    }
    if (status === 'EXCLUDED') {
      return 'bg-[#222227] text-[#A6A39C] border-b border-[#75726C] px-1 line-through decoration-[#75726C]';
    }
    if (status === 'UNCLAIMED') {
      return 'bg-[#262520] text-[#EAE7E0] border-b-2 border-[#B9B4A9] px-1 rounded-[2px] font-medium';
    }
    return 'bg-[#17281E] text-[#C6E9D2] border-b-2 border-[#84C49B] px-1 rounded-[2px] font-medium';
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
      aria-label="Untouched Verbatim Manuscript"
      className="pt-6 space-y-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <span className="font-mono text-[11px] font-medium tracking-wider text-[#B9B4A9] tabular-nums">
            02
          </span>
          <h2 className="font-editorial text-xl font-normal tracking-tight text-[#EAE7E0]">
            Verbatim Manuscript
          </h2>
        </div>

        <div className="flex items-center gap-2.5 text-[11px] font-mono text-[#7D7A74] tabular-nums">
          <span>{rawInput.length} chars</span>
          {offsetMap.strippedSpans.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{offsetMap.strippedSpans.length} stripped</span>
            </>
          )}
          {activeHighlight && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onClearHighlight}
                className="font-sans text-[#B9B4A9] hover:text-[#EAE7E0] font-medium underline underline-offset-4 decoration-[#45433E] hover:decoration-[#B9B4A9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear mark
              </button>
            </>
          )}
        </div>
      </div>

      {rawInput.length === 0 ? (
        <div className="py-8 px-5 bg-[#0D0D10] border border-[#24242A] rounded-md text-sm text-[#7D7A74] italic">
          Paste a client message above or choose a benchmark case (C1–C7) to anchor exact verbatim spans.
        </div>
      ) : (
        <div className="bg-[#0C0C0F] border border-[#26262C] rounded-md overflow-hidden">
          {/* Specimen Index Bar */}
          <div className="px-4 py-2 bg-[#141418] border-b border-[#24242A] flex items-center justify-between gap-2 text-[10.5px] font-mono uppercase tracking-[0.12em] text-[#7D7A74]">
            <span>Immutable Raw Source</span>
            <span className="tabular-nums">Index [0, {rawInput.length})</span>
          </div>

          {/* Verbatim Text Specimen */}
          <div className="px-5 py-5">
            <div
              className="font-mono text-[13.5px] leading-[1.9] text-[#EAE7E0] whitespace-pre-wrap break-words"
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
                      className="text-[#6E6C67] underline decoration-dotted decoration-[#45454D] underline-offset-4"
                      title="Chat header stripped for slot parsing while exact raw character indices remain preserved"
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
          </div>

          {/* Gate-1 Verbatim Proof Bar */}
          {gate1Readout && activeHighlight && (
            <div className="bg-[#151519] px-5 py-3.5 border-t border-[#26262C] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#EAE7E0]">
                  {activeHighlight.label}
                </span>
                <span className="font-mono text-[10.5px] tracking-wider uppercase text-[#84C49B] inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  Gate 1 Verified
                </span>
              </div>
              <div className="space-y-1">
                {gate1Readout.map((item, idx) => (
                  <div
                    key={`${item.start}-${item.end}-${idx}`}
                    className="text-[11.5px] font-mono text-[#A6A39C] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums"
                  >
                    {item.tag && (
                      <span className="font-sans font-semibold text-[#EAE7E0]">
                        {item.tag}:
                      </span>
                    )}
                    <span className="text-[#D4CFC4]">
                      raw.slice({item.start}, {item.end})
                    </span>
                    <span className="text-[#5C5A55]" aria-hidden="true">
                      ===
                    </span>
                    <span className="text-[#EAE7E0]">"{item.sliced}"</span>
                    <span className="text-[#44444C]" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={
                        item.verified
                          ? 'text-[#84C49B] font-medium'
                          : 'text-[#E08585] font-medium'
                      }
                    >
                      {item.verified ? 'Exact Match' : 'Mismatch'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Unmapped Client Clauses Review Tray */}
      {unclaimedSegments.length > 0 && (
        <div className="pt-4 border-t border-[#24242A] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[#A6A39C]">
              <span className="font-semibold text-[#DFB575]">
                Unmapped Clauses ({unclaimedSegments.length})
              </span>
              <span className="text-[#4A4A52] mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>Surfaced for review, never auto-confirmed</span>
            </div>

            <label className="flex items-center gap-1.5 text-xs text-[#8F8C85]">
              <span>Route to</span>
              <select
                value={promoteTarget}
                onChange={(e) => setPromoteTarget(e.target.value as BriefFieldKey)}
                className="text-xs border-b border-[#3A3A44] bg-[#121215] py-0.5 px-1 text-[#EAE7E0] font-medium focus:border-[#B9B4A9] focus:outline-none cursor-pointer"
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

          <ul className="divide-y divide-[#202026] border-t border-b border-[#26262C]">
            {unclaimedSegments.map((seg) => (
              <li
                key={seg.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs hover:bg-[#19191E] transition-colors px-2 -mx-2 rounded"
              >
                <button
                  type="button"
                  onClick={() => onSelectUnclaimed(seg)}
                  className="text-left font-mono text-[#EAE7E0] hover:text-[#B9B4A9] flex items-center gap-2 cursor-pointer"
                >
                  <span>"{seg.text}"</span>
                  <span className="text-[#7D7A74] tabular-nums">
                    [{seg.span[0]}, {seg.span[1]})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onPromoteUnclaimed(seg, promoteTarget)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#B9B4A9] hover:text-[#EAE7E0] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add as User Edit
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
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
