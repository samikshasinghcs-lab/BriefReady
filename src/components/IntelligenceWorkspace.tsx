import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  Ban,
  HelpCircle,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { BaselineComparisonPanel } from './BaselineComparisonPanel';
import type {
  AuditFinding,
  BriefField,
  BriefFieldKey,
  PipelineResult,
  UnclaimedSegment,
} from '../engine/types';

interface IntelligenceWorkspaceProps {
  activePresetId: string | null;
  fields: Record<BriefFieldKey, BriefField>;
  pipeline: PipelineResult;
  initialTab?: 'baseline' | 'risks';
  onSelectPreset: (presetId: string) => void;
  onInspectFindingInVerification: (finding: AuditFinding) => void;
  onPromoteUnclaimed: (segment: UnclaimedSegment, targetField: BriefFieldKey) => void;
}

export function IntelligenceWorkspace({
  activePresetId,
  fields,
  pipeline,
  initialTab = 'baseline',
  onSelectPreset,
  onInspectFindingInVerification,
  onPromoteUnclaimed,
}: IntelligenceWorkspaceProps) {
  const [subTab, setSubTab] = useState<'baseline' | 'risks'>(initialTab);
  const [promoteTarget, setPromoteTarget] = useState<BriefFieldKey>('coreFeatures');

  const conflicts = pipeline.findings.filter((f) => f.status === 'CONFLICT');
  const ambiguities = pipeline.findings.filter((f) => f.status === 'UNCLEAR');
  const exclusions = pipeline.findings.filter((f) => f.polarity === 'excluded');
  const unclaimed = pipeline.unclaimedSegments;

  return (
    <div className="space-y-5">
      {/* Compact Intelligence Header & Sub-Navigation */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#24242C] pb-3">
        <div className="space-y-1">
          <h1 className="font-editorial text-2xl sm:text-3xl font-normal tracking-tight text-[#EAE7E0]">
            Epistemic Intelligence
          </h1>
          <p className="text-xs text-[#8E8B84]">
            Compare static unconstrained silent-guess baselines against live deterministic audits, and inspect conflicts, polysemous terms, and exclusions.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Intelligence views"
          className="flex items-center gap-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'baseline'}
            onClick={() => setSubTab('baseline')}
            className={`pb-3 -mb-[13px] text-xs border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'baseline'
                ? 'border-[#B9B4A9] text-[#EAE7E0] font-semibold'
                : 'border-transparent text-[#88857E] hover:text-[#EAE7E0] font-medium'
            }`}
          >
            Silent-Guess Baseline
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'risks'}
            onClick={() => setSubTab('risks')}
            className={`pb-3 -mb-[13px] text-xs border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
              subTab === 'risks'
                ? 'border-[#B9B4A9] text-[#EAE7E0] font-semibold'
                : 'border-transparent text-[#88857E] hover:text-[#EAE7E0] font-medium'
            }`}
          >
            Conflicts, Ambiguities &amp; Exclusions ({conflicts.length + ambiguities.length + exclusions.length})
          </button>
        </div>
      </div>

      {subTab === 'baseline' ? (
        <BaselineComparisonPanel
          activePresetId={activePresetId}
          fields={fields}
          pipeline={pipeline}
          onSelectPreset={onSelectPreset}
          onClose={() => setSubTab('risks')}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Card 1: Active Schedule & Dependency Contradictions */}
          <section className="rounded-xl border border-[#24242C] bg-[#131317] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#EAE7E0]">
                <AlertTriangle className="w-4 h-4 text-[#E08585]" aria-hidden="true" />
                <span>Contradictions ({conflicts.length})</span>
              </div>
              <span className="font-mono text-[10.5px] text-[#7D7A74]">
                Cross-Clause Check
              </span>
            </div>

            {conflicts.length === 0 ? (
              <div className="rounded-lg bg-[#121E17] border border-[#243D2E] p-3.5 text-xs text-[#9ABEA7] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#84C49B] shrink-0" aria-hidden="true" />
                <span>No schedule or asset-dependency contradictions detected.</span>
              </div>
            ) : (
              <ul className="space-y-3">
                {conflicts.map((c) => (
                  <li
                    key={c.id}
                    className="rounded-lg bg-[#201315] border border-[#452328] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#F5C2C2] leading-snug">
                        {c.claim}
                      </p>
                      <button
                        type="button"
                        onClick={() => onInspectFindingInVerification(c)}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-[#E08585] hover:text-[#EAE7E0] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ArrowUpLeft className="w-3 h-3" aria-hidden="true" />
                        Inspect
                      </button>
                    </div>
                    {c.ambiguityNote && (
                      <p className="text-xs text-[#C8B2B5] leading-relaxed">
                        {c.ambiguityNote}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Card 2: Polysemous & Subjective Ambiguities */}
          <section className="rounded-xl border border-[#24242C] bg-[#131317] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#EAE7E0]">
                <HelpCircle className="w-4 h-4 text-[#DFB575]" aria-hidden="true" />
                <span>Ambiguities &amp; Hedges ({ambiguities.length})</span>
              </div>
              <span className="font-mono text-[10.5px] text-[#7D7A74]">
                5-Token Hedge Window
              </span>
            </div>

            {ambiguities.length === 0 ? (
              <div className="rounded-lg bg-[#121E17] border border-[#243D2E] p-3.5 text-xs text-[#9ABEA7] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#84C49B] shrink-0" aria-hidden="true" />
                <span>No polysemous qualifiers or soft hedges require disambiguation.</span>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {ambiguities.map((a) => (
                  <li
                    key={a.id}
                    className="rounded-lg bg-[#1A1610] border border-[#3B2F1D] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F2D5A5]">
                        {a.claim}
                      </span>
                      {a.span && (
                        <button
                          type="button"
                          onClick={() => onInspectFindingInVerification(a)}
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-[#DFB575] hover:text-[#EAE7E0] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ArrowUpLeft className="w-3 h-3" aria-hidden="true" />
                          [{a.span[0]}, {a.span[1]})
                        </button>
                      )}
                    </div>
                    {a.candidateMeanings && a.candidateMeanings.length > 0 && (
                      <ul className="list-disc list-inside text-[11.5px] text-[#D4C2A5] space-y-0.5">
                        {a.candidateMeanings.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Card 3: Negation Guard & Explicit Exclusions */}
          <section className="rounded-xl border border-[#24242C] bg-[#131317] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#EAE7E0]">
                <Ban className="w-4 h-4 text-[#B9B4A9]" aria-hidden="true" />
                <span>Confirmed Exclusions ({exclusions.length})</span>
              </div>
              <span className="font-mono text-[10.5px] text-[#7D7A74]">
                Polarity Guard
              </span>
            </div>

            {exclusions.length === 0 ? (
              <p className="text-xs text-[#7D7A74] py-2">
                No explicit out-of-scope exclusions stated in this message (defaults to &ldquo;None stated&rdquo;).
              </p>
            ) : (
              <ul className="divide-y divide-[#202028]">
                {exclusions.map((ex) => (
                  <li
                    key={ex.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="text-[#EAE7E0] font-medium">{ex.claim}</div>
                      {ex.quote && (
                        <div className="font-mono text-[11px] text-[#8E8B84] mt-0.5">
                          "{ex.quote}"
                        </div>
                      )}
                    </div>
                    {ex.span && (
                      <button
                        type="button"
                        onClick={() => onInspectFindingInVerification(ex)}
                        className="font-mono text-[11px] text-[#B9B4A9] hover:text-[#EAE7E0] shrink-0 cursor-pointer"
                      >
                        [{ex.span[0]}, {ex.span[1]})
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Card 4: Unmapped Client Clauses Tray */}
          <section className="rounded-xl border border-[#24242C] bg-[#131317] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[#EAE7E0]">
                Unmapped Clauses ({unclaimed.length})
              </div>

              {unclaimed.length > 0 && (
                <label className="flex items-center gap-1.5 text-xs text-[#8F8C85]">
                  <span>Route to</span>
                  <select
                    value={promoteTarget}
                    onChange={(e) =>
                      setPromoteTarget(e.target.value as BriefFieldKey)
                    }
                    className="text-xs border border-[#34343E] bg-[#0E0E11] rounded px-2 py-1 text-[#EAE7E0] focus:border-[#B9B4A9] focus:outline-none cursor-pointer"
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
              )}
            </div>

            {unclaimed.length === 0 ? (
              <p className="text-xs text-[#7D7A74] py-2">
                All substantive clauses in this client message have been mapped to typed slots or exclusions.
              </p>
            ) : (
              <ul className="divide-y divide-[#202028]">
                {unclaimed.map((seg) => (
                  <li
                    key={seg.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="font-mono text-[#EAE7E0]">
                      "{seg.text}"{' '}
                      <span className="text-[#7D7A74] tabular-nums">
                        [{seg.span[0]}, {seg.span[1]})
                      </span>
                    </div>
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
            )}
          </section>
        </div>
      )}
    </div>
  );
}
