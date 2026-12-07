import React, { useMemo, useState } from 'react';
import {
  Bell,
  Clock,
  FileText,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BENCHMARK_PRESETS } from '../engine/presets';

interface AppDashboardOverviewProps {
  activePresetId: string | null;
  activeCaseCode: string;
  corePillarsSatisfied: number;
  totalCorePillars: number;
  openQuestionsCount: number;
  conflictCount: number;
  lockedCount: number;
  onSelectPresetAndInspect: (presetId: string) => void;
  onJumpToSection: (section: 'audit' | 'questions' | 'brief') => void;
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
  onSelectPresetAndInspect,
  onJumpToSection,
}: AppDashboardOverviewProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllCases, setShowAllCases] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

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

  return (
    <section
      aria-label="BriefReady Application Dashboard"
      className="relative rounded-2xl border border-[#24242C] bg-[#101013] p-5 sm:p-8 space-y-7 console-shadow"
    >
      {/* Top Row: Case C2 label + Search, Notification, Profile icons (matching Reference 2) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs tracking-[0.14em] text-[#9A9893]">
            Case {activeCaseCode}
          </span>
          {lockedCount > 0 && (
            <span className="font-mono text-[11px] text-[#B5B9D6] tabular-nums">
              · {lockedCount} locked edit{lockedCount === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <div className="relative flex items-center gap-2.5">
          {searchOpen ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#16161B] border border-[#32323C]">
              <Search className="w-3.5 h-3.5 text-[#9A9893]" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter C1–C7 audits..."
                aria-label="Filter benchmark audits"
                autoFocus
                className="w-36 sm:w-44 bg-transparent text-xs text-[#EAE7E0] placeholder:text-[#6F6D68] focus:outline-none"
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
              className="p-2 rounded-lg text-[#9A9893] hover:text-[#EAE7E0] hover:bg-[#19191F] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setNotificationsOpen((prev) => !prev)}
            aria-label="Toggle audit status notifications"
            aria-expanded={notificationsOpen}
            className="relative p-2 rounded-lg text-[#9A9893] hover:text-[#EAE7E0] hover:bg-[#19191F] transition-colors cursor-pointer"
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

          {/* Local Audit Status Popover */}
          {notificationsOpen && (
            <div className="absolute right-0 top-11 z-20 w-72 rounded-xl border border-[#2C2C35] bg-[#15151A] p-4 space-y-2.5 console-shadow">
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
                    100% browser-local execution. Zero external API or model requests.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#DFB575] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {openQuestionsCount} open clarifying question{openQuestionsCount === 1 ? '' : 's'} · {conflictCount} conflict{conflictCount === 1 ? '' : 's'} detected.
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Greeting & Subtitle (exact Reference 2 typography & spacing) */}
      <div className="space-y-1.5">
        <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-[-0.015em] text-[#EAE7E0]">
          Good morning, Samiksha.
        </h1>
        <p className="text-sm sm:text-[15px] text-[#8E8B84]">
          Here&apos;s what needs your attention before kickoff.
        </p>
      </div>

      {/* Three Metric Cards (Reference 2 layout: 1/6 Core Pillars, 6 Pending Qs, 0 Conflicts) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onJumpToSection('brief')}
          className="text-left rounded-xl border border-[#23232B] bg-[#141418] hover:border-[#3A3A46] hover:bg-[#17171C] p-5 space-y-3 transition-colors cursor-pointer"
        >
          <FileText className="w-4 h-4 text-[#B9B4A9]" aria-hidden="true" />
          <div className="space-y-1">
            <div className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#EAE7E0] tabular-nums leading-none">
              {corePillarsSatisfied}/{totalCorePillars}
            </div>
            <div className="text-xs text-[#8E8B84]">Core Pillars</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onJumpToSection('questions')}
          className="text-left rounded-xl border border-[#23232B] bg-[#141418] hover:border-[#3A3A46] hover:bg-[#17171C] p-5 space-y-3 transition-colors cursor-pointer"
        >
          <Clock className="w-4 h-4 text-[#DFB575]" aria-hidden="true" />
          <div className="space-y-1">
            <div className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#EAE7E0] tabular-nums leading-none">
              {openQuestionsCount}
            </div>
            <div className="text-xs text-[#8E8B84]">Pending Qs</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onJumpToSection('audit')}
          className="text-left rounded-xl border border-[#23232B] bg-[#141418] hover:border-[#3A3A46] hover:bg-[#17171C] p-5 space-y-3 transition-colors cursor-pointer"
        >
          <ShieldAlert
            className={`w-4 h-4 ${
              conflictCount > 0 ? 'text-[#E08585]' : 'text-[#84C49B]'
            }`}
            aria-hidden="true"
          />
          <div className="space-y-1">
            <div className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#EAE7E0] tabular-nums leading-none">
              {conflictCount}
            </div>
            <div className="text-xs text-[#8E8B84]">Conflicts</div>
          </div>
        </button>
      </div>

      {/* Benchmark Audits Panel (exact Reference 2 hierarchy) */}
      <div className="rounded-xl border border-[#23232B] bg-[#131317] p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <h2 className="text-sm font-medium text-[#D6D2C9]">
            Benchmark Audits
          </h2>
          <button
            type="button"
            onClick={() => setShowAllCases((prev) => !prev)}
            className="text-xs text-[#9A9893] hover:text-[#EAE7E0] underline underline-offset-4 decoration-[#3A3A44] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showAllCases ? 'Show Featured (3)' : 'Show All Cases (C1–C7)'}
          </button>
        </div>

        {visibleAudits.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#7D7A74]">
            No benchmark audits matching &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <ul className="divide-y divide-[#1F1F27]">
            {visibleAudits.map((audit) => {
              const isCurrent = activePresetId === audit.id;
              return (
                <li
                  key={audit.id}
                  className="py-3.5 first:pt-2 last:pb-1 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <FileText
                      className="w-4 h-4 text-[#8A8780] shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#EAE7E0] truncate">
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
                    className={`px-4 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
      </div>
    </section>
  );
}
