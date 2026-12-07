import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  Clock,
  FileText,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BENCHMARK_PRESETS } from '../engine/presets';
import type { BriefField, BriefFieldKey, RankedQuestion } from '../engine/types';
import type { WorkspaceSection } from './WorkspaceSidebar';

export interface AuditActivityEntry {
  id: string;
  timeLabel: string;
  caseCode: string;
  action: string;
  detail: string;
}

interface AppDashboardOverviewProps {
  activePresetId: string | null;
  activeCaseCode: string;
  corePillarsSatisfied: number;
  totalCorePillars: number;
  openQuestionsCount: number;
  conflictCount: number;
  lockedCount: number;
  fields: Record<BriefFieldKey, BriefField>;
  questions: RankedQuestion[];
  recentActivity: AuditActivityEntry[];
  onNewAudit: () => void;
  onSelectPresetAndInspect: (presetId: string) => void;
  onNavigateSection: (section: WorkspaceSection) => void;
}

const FEATURED_BENCHMARK_AUDITS = [
  {
    id: 'c2',
    filename: 'C2_Portfolio_Exclusion.msg',
    meta: 'Negation Guard · Chat noise stripped',
  },
  {
    id: 'c5',
    filename: 'C5_Timeline_Conflict.msg',
    meta: 'P1 Conflict · Score 58 flagged',
  },
  {
    id: 'c6',
    filename: 'C6_Complete_Spec.msg',
    meta: '6/6 Pillars Verified · 0 filler Qs',
  },
];

export function AppDashboardOverview({
  activePresetId,
  activeCaseCode,
  corePillarsSatisfied,
  totalCorePillars,
  openQuestionsCount,
  conflictCount,
  lockedCount,
  fields,
  questions,
  recentActivity,
  onNewAudit,
  onSelectPresetAndInspect,
  onNavigateSection,
}: AppDashboardOverviewProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllCases, setShowAllCases] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [rightTab, setRightTab] = useState<'active' | 'activity'>('active');

  const allCaseRows = useMemo(() => {
    const featuredMap = new Map(FEATURED_BENCHMARK_AUDITS.map((f) => [f.id, f]));
    return BENCHMARK_PRESETS.map((p) => {
      const featured = featuredMap.get(p.id);
      return {
        id: p.id,
        code: p.code,
        filename:
          featured?.filename ??
          `${p.code}_${p.shortLabel.replace(/[^A-Za-z0-9]+/g, '_')}.msg`,
        meta: featured?.meta ?? p.expectedHighlight,
      };
    });
  }, []);

  const visibleAudits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return allCaseRows.filter(
        (row) =>
          row.filename.toLowerCase().includes(q) ||
          row.meta.toLowerCase().includes(q) ||
          row.code.toLowerCase().includes(q)
      );
    }
    if (showAllCases) return allCaseRows;
    return FEATURED_BENCHMARK_AUDITS;
  }, [allCaseRows, searchQuery, showAllCases]);

  const topOpenQuestions = useMemo(
    () => questions.filter((q) => !q.resolved).slice(0, 3),
    [questions]
  );

  const resolvedFieldCount = useMemo(
    () =>
      (Object.values(fields) as BriefField[]).filter(
        (f) => f.provenance !== 'UNRESOLVED'
      ).length,
    [fields]
  );

  return (
    <div className="space-y-5">
      {/* Compact Executive Header Row */}
      <div className="rounded-xl border border-[#23232B] bg-[#111115] px-5 py-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tracking-[0.14em] text-[#9A9893] uppercase">
            <span>Case {activeCaseCode}</span>
            <span className="text-[#34343E]" aria-hidden="true">
              /
            </span>
            <span>Local Epistemic Engine</span>
          </div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-normal tracking-[-0.015em] text-[#EAE7E0]">
            Good morning, Samiksha.
          </h1>
          <p className="text-xs sm:text-sm text-[#8E8B84]">
            Here&apos;s what needs your attention before kickoff.
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onNewAudit}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded-lg hover:bg-[#CCC7BC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Audit</span>
          </button>

          {searchOpen ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#16161B] border border-[#32323C]">
              <Search className="w-3.5 h-3.5 text-[#9A9893]" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter C1–C7 audits..."
                aria-label="Filter benchmark audits"
                autoFocus
                className="w-36 sm:w-40 bg-transparent text-xs text-[#EAE7E0] placeholder:text-[#6F6D68] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                aria-label="Close search"
                className="text-[#88857E] hover:text-[#EAE7E0] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search benchmark audits"
              className="p-2 rounded-lg text-[#9A9893] bg-[#16161B] border border-[#26262F] hover:text-[#EAE7E0] hover:border-[#3A3A46] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setNotificationsOpen((prev) => !prev)}
            aria-label="Toggle audit status notifications"
            aria-expanded={notificationsOpen}
            className="relative p-2 rounded-lg text-[#9A9893] bg-[#16161B] border border-[#26262F] hover:text-[#EAE7E0] hover:border-[#3A3A46] transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            {conflictCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E08585]"
              />
            )}
          </button>

          <div
            title="Samiksha Singh · BriefReady Local Workspace"
            aria-label="Profile: Samiksha"
            className="w-8 h-8 rounded-full bg-[#C8C3B8] text-[#0B0B0D] text-xs font-bold inline-flex items-center justify-center select-none"
          >
            S
          </div>

          {notificationsOpen && (
            <div className="absolute right-0 top-12 z-20 w-72 rounded-xl border border-[#2C2C35] bg-[#15151A] p-4 space-y-2.5 console-shadow">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#EAE7E0]">
                  Audit Status · Case {activeCaseCode}
                </span>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  aria-label="Close notifications"
                  className="text-[#88857E] hover:text-[#EAE7E0] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="space-y-2 text-xs text-[#A6A39C]">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#84C49B] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    100% browser-local deterministic engine. Zero external API calls.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#DFB575] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {openQuestionsCount} open question{openQuestionsCount === 1 ? '' : 's'} · {conflictCount} conflict{conflictCount === 1 ? '' : 's'} detected.
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Balanced 4-Column KPI Metric Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateSection('workflow')}
          className="text-left rounded-xl border border-[#23232B] bg-[#131317] hover:border-[#3A3A46] hover:bg-[#17171C] p-4 space-y-2.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <FileText className="w-4 h-4 text-[#B9B4A9]" aria-hidden="true" />
            <span className="text-[10.5px] font-mono text-[#7D7A74]">Workflow</span>
          </div>
          <div>
            <div className="text-2xl font-semibold tracking-tight text-[#EAE7E0] tabular-nums leading-none">
              {corePillarsSatisfied}/{totalCorePillars}
            </div>
            <div className="text-xs text-[#8E8B84] mt-1">Core Pillars</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('prioritisation')}
          className="text-left rounded-xl border border-[#23232B] bg-[#131317] hover:border-[#3A3A46] hover:bg-[#17171C] p-4 space-y-2.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <Clock className="w-4 h-4 text-[#DFB575]" aria-hidden="true" />
            <span className="text-[10.5px] font-mono text-[#7D7A74]">P1–P5</span>
          </div>
          <div>
            <div className="text-2xl font-semibold tracking-tight text-[#EAE7E0] tabular-nums leading-none">
              {openQuestionsCount}
            </div>
            <div className="text-xs text-[#8E8B84] mt-1">Pending Qs</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('verification')}
          className="text-left rounded-xl border border-[#23232B] bg-[#131317] hover:border-[#3A3A46] hover:bg-[#17171C] p-4 space-y-2.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <ShieldAlert
              className={`w-4 h-4 ${
                conflictCount > 0 ? 'text-[#E08585]' : 'text-[#84C49B]'
              }`}
              aria-hidden="true"
            />
            <span className="text-[10.5px] font-mono text-[#7D7A74]">Dual-Gate</span>
          </div>
          <div>
            <div className="text-2xl font-semibold tracking-tight text-[#EAE7E0] tabular-nums leading-none">
              {conflictCount}
            </div>
            <div className="text-xs text-[#8E8B84] mt-1">Conflicts</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('workflow')}
          className="text-left rounded-xl border border-[#23232B] bg-[#131317] hover:border-[#3A3A46] hover:bg-[#17171C] p-4 space-y-2.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <Lock className="w-4 h-4 text-[#B5B9D6]" aria-hidden="true" />
            <span className="text-[10.5px] font-mono text-[#7D7A74]">Provenance</span>
          </div>
          <div>
            <div className="text-2xl font-semibold tracking-tight text-[#EAE7E0] tabular-nums leading-none">
              {lockedCount}
            </div>
            <div className="text-xs text-[#8E8B84] mt-1">Locked Edits</div>
          </div>
        </button>
      </div>

      {/* Balanced 2-Column Lower Grid: Benchmark Audits + Active Work / Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Benchmark Audits */}
        <section
          aria-label="Benchmark Audits"
          className="xl:col-span-7 rounded-xl border border-[#23232B] bg-[#131317] p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <div>
              <h2 className="text-sm font-semibold text-[#EAE7E0]">
                Benchmark Audits
              </h2>
              <p className="text-xs text-[#7E7B74] mt-0.5">
                Load any verified benchmark scenario directly into the Core Workflow.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAllCases((prev) => !prev)}
              className="text-xs text-[#B9B4A9] hover:text-[#EAE7E0] underline underline-offset-4 decoration-[#3A3A44] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showAllCases ? 'Show Featured (3)' : 'Show All Cases (C1–C7)'}
            </button>
          </div>

          {visibleAudits.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#7D7A74]">
              No benchmark audits matching &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <ul className="divide-y divide-[#1F1F27]">
              {visibleAudits.map((audit) => {
                const isCurrent = activePresetId === audit.id;
                return (
                  <li
                    key={audit.id}
                    className="py-3 first:pt-2 last:pb-1 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText
                        className="w-4 h-4 text-[#8A8780] shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium text-[#EAE7E0] truncate">
                          {audit.filename}
                        </div>
                        <div className="text-xs text-[#7E7B74] mt-0.5 truncate">
                          {audit.meta}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectPresetAndInspect(audit.id)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isCurrent
                          ? 'bg-[#C4BFB4] text-[#0B0B0D] border-[#C4BFB4] font-semibold hover:bg-[#D4CFC4]'
                          : 'bg-[#19191F] text-[#D8D4CC] border-[#2E2E37] hover:border-[#B9B4A9] hover:text-[#EAE7E0]'
                      }`}
                    >
                      View →
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right: Active Work & Recent Activity */}
        <section
          aria-label="Active brief status and recent audit activity"
          className="xl:col-span-5 rounded-xl border border-[#23232B] bg-[#131317] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#22222A] pb-2.5">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setRightTab('active')}
                className={`pb-2.5 -mb-[11px] text-xs border-b-2 transition-colors cursor-pointer ${
                  rightTab === 'active'
                    ? 'border-[#B9B4A9] text-[#EAE7E0] font-semibold'
                    : 'border-transparent text-[#88857E] hover:text-[#EAE7E0] font-medium'
                }`}
              >
                Active Work
              </button>
              <button
                type="button"
                onClick={() => setRightTab('activity')}
                className={`pb-2.5 -mb-[11px] text-xs border-b-2 transition-colors cursor-pointer tabular-nums ${
                  rightTab === 'activity'
                    ? 'border-[#B9B4A9] text-[#EAE7E0] font-semibold'
                    : 'border-transparent text-[#88857E] hover:text-[#EAE7E0] font-medium'
                }`}
              >
                Recent Activity ({recentActivity.length})
              </button>
            </div>

            <span className="font-mono text-[11px] text-[#7D7A74] tabular-nums">
              {resolvedFieldCount}/8 fields set
            </span>
          </div>

          {rightTab === 'active' ? (
            <div className="space-y-4">
              {/* Active Brief Snapshot */}
              <div className="rounded-lg bg-[#0E0E11] border border-[#22222A] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#EAE7E0]">
                    Active Brief · Case {activeCaseCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('workflow')}
                    className="inline-flex items-center gap-1 text-[#B9B4A9] hover:text-[#EAE7E0] font-medium cursor-pointer"
                  >
                    <span>Open Workflow</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11.5px] pt-1">
                  <div>
                    <div className="text-[#75726C]">Deliverable</div>
                    <div className="text-[#D6D2C9] font-medium truncate mt-0.5">
                      {fields.deliverableType.value}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#75726C]">Timeline</div>
                    <div className="text-[#D6D2C9] font-medium truncate mt-0.5">
                      {fields.timeline.value}
                    </div>
                  </div>
                </div>
              </div>

              {/* Top Priority Questions Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#C8C5BE]">
                    Top Pending Questions
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('prioritisation')}
                    className="text-[#B9B4A9] hover:text-[#EAE7E0] cursor-pointer"
                  >
                    Resolve all →
                  </button>
                </div>

                {topOpenQuestions.length === 0 ? (
                  <div className="rounded-lg bg-[#121E17] border border-[#243D2E] px-3.5 py-3 text-xs text-[#9ABEA7] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#84C49B] shrink-0" aria-hidden="true" />
                    <span>Zero pending questions — all core pillars verified.</span>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {topOpenQuestions.map((q) => (
                      <li
                        key={q.id}
                        className="rounded-lg bg-[#16161B] border border-[#24242D] px-3 py-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                          <span
                            className={
                              q.priorityTier === 'P1'
                                ? 'text-[#E08585] font-semibold'
                                : q.priorityTier === 'P2'
                                ? 'text-[#DFB575] font-semibold'
                                : 'text-[#B9B4A9]'
                            }
                          >
                            #{q.rank} · {q.priorityTier} · Score {q.score}
                          </span>
                          <span className="text-[#75726C]">{q.pillarLabel}</span>
                        </div>
                        <p className="text-xs text-[#EAE7E0] leading-snug line-clamp-2">
                          {q.questionText}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[#1F1F27] max-h-[300px] overflow-y-auto pr-1">
              {recentActivity.map((entry) => (
                <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="inline-flex items-center gap-1.5 text-[#B9B4A9]">
                      <Activity className="w-3 h-3" aria-hidden="true" />
                      <span>{entry.action}</span>
                    </span>
                    <span className="text-[#6F6D68] tabular-nums">
                      {entry.caseCode} · {entry.timeLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#A6A39C] leading-snug">
                    {entry.detail}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
