import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Menu,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { BENCHMARK_PRESETS } from './engine/presets';
import {
  buildDeliverablesChecklist,
  reconcileStateWithProvenance,
  runEpistemicPipeline,
} from './engine/pipeline';
import { formatClientQuestions, formatFullPackage } from './engine/exporters';
import type {
  AuditFinding,
  BriefField,
  BriefFieldKey,
  DeliverableChecklistItem,
  PipelineResult,
  RankedQuestion,
  UnclaimedSegment,
} from './engine/types';
import {
  buildHighlightFromFinding,
  SourceSpanViewer,
  type ActiveSpanHighlight,
} from './components/SourceSpanViewer';
import { AuditFindingsPanel } from './components/AuditFindingsPanel';
import { QuestionsPanel } from './components/QuestionsPanel';
import { EditableBriefPanel } from './components/EditableBriefPanel';
import { RuleTraceSection } from './components/RuleTraceSection';
import { LandingHero, type PortalOrigin } from './components/LandingHero';
import {
  AppDashboardOverview,
  type AuditActivityEntry,
} from './components/AppDashboardOverview';
import {
  WorkspaceSidebar,
  type WorkspaceSection,
} from './components/WorkspaceSidebar';
import { IntelligenceWorkspace } from './components/IntelligenceWorkspace';

const INITIAL_PRESET = BENCHMARK_PRESETS[1]; // C2: Chat Noise + Exclusion

type ViewMode = 'landing' | 'app';

const DEFAULT_PORTAL_ORIGIN: PortalOrigin = {
  x: 160,
  y: -24,
  scaleX: 0.42,
  scaleY: 0.42,
};

const SECTION_META: Record<
  WorkspaceSection,
  { title: string; subtitle: string }
> = {
  overview: {
    title: 'Overview',
    subtitle: 'Workspace readiness, active brief, and benchmark audits',
  },
  workflow: {
    title: 'Core Workflow',
    subtitle: 'PASTE → AUDIT → EDIT → COPY',
  },
  verification: {
    title: 'Verification',
    subtitle: 'Dual-Gate span grounding and 5-stage deterministic pipeline trace',
  },
  intelligence: {
    title: 'Intelligence',
    subtitle: 'Silent-Guess baseline comparison and scope risk guardrails',
  },
  prioritisation: {
    title: 'Prioritisation',
    subtitle: 'Closed-form P1–P5 clarifying questions and client reply reconciliation',
  },
};

function formatNowTime(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe clipboard permissions
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const prefersReducedMotion = useReducedMotion();
  const [viewMode, setViewMode] = useState<ViewMode>('landing');
  const [portalOrigin, setPortalOrigin] = useState<PortalOrigin>(DEFAULT_PORTAL_ORIGIN);

  const [activeSection, setActiveSection] = useState<WorkspaceSection>('overview');
  const [verificationTab, setVerificationTab] = useState<'findings' | 'trace'>('findings');
  const [intelligenceTab, setIntelligenceTab] = useState<'baseline' | 'risks'>('baseline');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activePresetId, setActivePresetId] = useState<string | null>(INITIAL_PRESET.id);
  const [rawInput, setRawInput] = useState<string>(INITIAL_PRESET.rawMessage);

  // Initial deterministic audit run (C2 by default -> 1/6 Core Pillars, 6 Pending Qs, 0 Conflicts)
  const initialPipeline = useMemo(
    () => runEpistemicPipeline(INITIAL_PRESET.rawMessage, null),
    []
  );

  const [pipeline, setPipeline] = useState<PipelineResult>(initialPipeline);
  const [fields, setFields] = useState<Record<BriefFieldKey, BriefField>>(
    initialPipeline.reconciled.fields
  );
  const [questions, setQuestions] = useState<RankedQuestion[]>(
    initialPipeline.questions
  );
  const [checklist, setChecklist] = useState<DeliverableChecklistItem[]>(
    initialPipeline.reconciled.checklist
  );
  const [lockedNotice, setLockedNotice] = useState<{
    fieldKey: BriefFieldKey;
    fieldLabel: string;
    attemptedReply: string;
  } | null>(null);

  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(
    () => initialPipeline.findings.find((f) => f.span !== null)?.id ?? null
  );
  const [activeHighlight, setActiveHighlight] = useState<ActiveSpanHighlight | null>(
    () => {
      const firstQuoted = initialPipeline.findings.find((f) => f.span !== null);
      return firstQuoted ? buildHighlightFromFinding(firstQuoted) : null;
    }
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [recentActivity, setRecentActivity] = useState<AuditActivityEntry[]>(() => [
    {
      id: 'init-c2',
      timeLabel: formatNowTime(),
      caseCode: INITIAL_PRESET.code,
      action: 'Initial Audit',
      detail: `Verified ${initialPipeline.trace.confirmedCount} facts, ${initialPipeline.trace.exclusionsCount} exclusion, ${initialPipeline.questions.length} ranked questions.`,
    },
  ]);

  const sourceViewerRef = useRef<HTMLDivElement | null>(null);
  const messageInputRef = useRef<HTMLTextAreaElement | null>(null);

  const logActivity = useCallback(
    (caseCode: string, action: string, detail: string) => {
      setRecentActivity((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timeLabel: formatNowTime(),
          caseCode,
          action,
          detail,
        },
        ...prev.slice(0, 14),
      ]);
    },
    []
  );

  const triggerCopyFeedback = useCallback((key: string, text: string) => {
    void copyTextSafely(text).then((ok) => {
      if (ok) {
        setCopiedKey(key);
        window.setTimeout(() => {
          setCopiedKey((current) => (current === key ? null : current));
        }, 1800);
      }
    });
  }, []);

  // Re-run audit on current rawInput while STRICTLY preserving USER_EDITED locks
  const executeAudit = useCallback(
    (
      nextRaw: string,
      preserveFields: Record<BriefFieldKey, BriefField> | null
    ) => {
      const result = runEpistemicPipeline(nextRaw, preserveFields);
      setPipeline(result);
      setFields(result.reconciled.fields);
      setQuestions(result.questions);
      setChecklist(result.reconciled.checklist);
      setLockedNotice(null);

      const priorityFinding =
        result.findings.find((f) => f.status === 'CONFLICT') ??
        result.findings.find((f) => f.span !== null) ??
        null;
      setSelectedFindingId(priorityFinding?.id ?? null);
      setActiveHighlight(
        priorityFinding ? buildHighlightFromFinding(priorityFinding) : null
      );
      return result;
    },
    []
  );

  const activePreset = BENCHMARK_PRESETS.find((p) => p.id === activePresetId);
  const activeCaseCode = activePreset ? activePreset.code : 'Custom';

  // Switch to a benchmark preset (starts a clean review session for that message)
  const handleSelectPreset = useCallback(
    (presetId: string) => {
      const preset = BENCHMARK_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setActivePresetId(preset.id);
      setRawInput(preset.rawMessage);
      const res = executeAudit(preset.rawMessage, null);
      logActivity(
        preset.code,
        'Loaded Benchmark',
        `${preset.shortLabel} — ${res.trace.corePillarsSatisfied}/${res.trace.totalCorePillars} core pillars, ${res.questions.length} questions.`
      );
    },
    [executeAudit, logActivity]
  );

  // Enter full-screen BriefReady application from Landing Hero laptop portal
  const handleEnterApp = useCallback(
    (options?: {
      origin?: PortalOrigin | null;
      openBaseline?: boolean;
      section?: WorkspaceSection;
      presetId?: string;
    }) => {
      setPortalOrigin(options?.origin ?? DEFAULT_PORTAL_ORIGIN);
      if (options?.presetId) {
        handleSelectPreset(options.presetId);
      }
      if (options?.openBaseline) {
        setActiveSection('intelligence');
        setIntelligenceTab('baseline');
      } else if (options?.section) {
        setActiveSection(options.section);
      } else {
        setActiveSection('overview');
      }

      setViewMode('app');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [handleSelectPreset]
  );

  // Reverse transition: Dashboard -> Landing Hero
  const handleReturnToLanding = useCallback(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setViewMode('landing');
  }, []);

  // Start a clean New Audit in Core Workflow
  const handleNewAudit = useCallback(() => {
    setActivePresetId(null);
    setRawInput('');
    executeAudit('', null);
    setActiveSection('workflow');
    logActivity('Custom', 'New Audit', 'Cleared workspace for a fresh client message.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => {
      messageInputRef.current?.focus();
    }, 120);
  }, [executeAudit, logActivity]);

  // Live input edit: re-runs audit deterministically while preserving USER_EDITED locks
  const handleRawInputChange = (value: string) => {
    setRawInput(value);
    const matchingPreset = BENCHMARK_PRESETS.find((p) => p.rawMessage === value);
    setActivePresetId(matchingPreset ? matchingPreset.id : null);
    executeAudit(value, fields);
  };

  const handleManualReAudit = () => {
    const res = executeAudit(rawInput, fields);
    logActivity(
      activeCaseCode,
      'Re-ran Audit',
      `Dual-Gate checked ${res.trace.gate1Passed}/${res.trace.gate1Checked} verbatim spans (locks preserved).`
    );
  };

  const handleResetLocks = () => {
    executeAudit(rawInput, null);
    logActivity(
      activeCaseCode,
      'Reset Locks',
      'Restored all brief fields from deterministic source quotes.'
    );
  };

  const handleClearAll = () => {
    setActivePresetId(null);
    setRawInput('');
    executeAudit('', null);
    logActivity('Custom', 'Cleared Input', 'Reset client message and audit ledger.');
  };

  const scrollSourceIntoView = () => {
    sourceViewerRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  };

  const handleSelectPresetAndInspect = (presetId: string) => {
    handleSelectPreset(presetId);
    setActiveSection('workflow');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectFinding = (finding: AuditFinding) => {
    setSelectedFindingId(finding.id);
    const hl = buildHighlightFromFinding(finding);
    setActiveHighlight(hl);
    if (hl) scrollSourceIntoView();
  };

  const handleInspectFindingInVerification = (finding: AuditFinding) => {
    setSelectedFindingId(finding.id);
    setActiveHighlight(buildHighlightFromFinding(finding));
    setVerificationTab('findings');
    setActiveSection('verification');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToQuestionSpan = (question: RankedQuestion) => {
    if (question.conflictSpans && question.conflictSpans.length > 0) {
      setSelectedFindingId(question.sourceFindingId);
      setActiveHighlight({
        label: question.questionText,
        status: 'CONFLICT',
        spans: question.conflictSpans.map((cs) => ({
          start: cs.span[0],
          end: cs.span[1],
          tag: cs.label,
          quote: cs.quote,
        })),
      });
      scrollSourceIntoView();
      return;
    }
    if (!question.sourceSpan) return;
    const [start, end] = question.sourceSpan;
    setSelectedFindingId(question.sourceFindingId);
    setActiveHighlight({
      label: `${question.priorityTier} · ${question.pillarLabel}`,
      status: 'UNCLEAR',
      spans: [
        {
          start,
          end,
          quote: rawInput.slice(start, end),
        },
      ],
    });
    scrollSourceIntoView();
  };

  const handleJumpToFieldSpan = (field: BriefField) => {
    if (!field.sourceSpan || !field.sourceQuote) return;
    const [start, end] = field.sourceSpan;
    setSelectedFindingId(null);
    setActiveHighlight({
      label: `${field.label} (${field.provenance})`,
      status: field.key === 'exclusions' ? 'EXCLUDED' : 'CONFIRMED',
      spans: [
        {
          start,
          end,
          quote: field.sourceQuote,
        },
      ],
    });
    scrollSourceIntoView();
  };

  const handleSelectUnclaimed = (segment: UnclaimedSegment) => {
    setSelectedFindingId(null);
    setActiveHighlight({
      label: 'Unmapped Client Clause',
      status: 'UNCLAIMED',
      spans: [
        {
          start: segment.span[0],
          end: segment.span[1],
          quote: segment.text,
        },
      ],
    });
    scrollSourceIntoView();
  };

  // Inline manual edit of any brief field -> sets USER_EDITED + locks field
  const handleEditField = (key: BriefFieldKey, newValue: string) => {
    const updatedFields: Record<BriefFieldKey, BriefField> = {
      ...fields,
      [key]: {
        ...fields[key],
        previousValue: fields[key].value,
        value: newValue,
        provenance: 'USER_EDITED',
        locked: true,
        conflictWarning: undefined,
      },
    };
    setFields(updatedFields);
    setChecklist(buildDeliverablesChecklist(updatedFields, pipeline.findings));
    setLockedNotice(null);
    logActivity(
      activeCaseCode,
      'Locked Edit',
      `Locked ${fields[key].label} with USER_EDITED provenance.`
    );
  };

  // Promote an unclaimed segment explicitly as USER_EDITED (never silently QUOTE_VERIFIED)
  const handlePromoteUnclaimed = (
    segment: UnclaimedSegment,
    targetField: BriefFieldKey
  ) => {
    const existing = fields[targetField];
    const nextValue =
      existing.value === existing.defaultPlaceholder
        ? segment.text
        : `${existing.value}; ${segment.text}`;
    handleEditField(targetField, nextValue);
  };

  // Apply inline client reply to a prioritized question
  const handleApplyReply = (question: RankedQuestion, replyText: string) => {
    const reconciled = reconcileStateWithProvenance(pipeline.findings, fields, {
      questionId: question.id,
      targetFieldKey: question.targetFieldKey,
      replyText,
    });

    if (reconciled.lockedOverwriteAttempt) {
      setLockedNotice(reconciled.lockedOverwriteAttempt);
      return;
    }

    setLockedNotice(null);
    setFields(reconciled.fields);
    setChecklist(reconciled.checklist);
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === question.id
          ? { ...q, resolved: true, appliedReply: replyText }
          : q
      )
    );
    logActivity(
      activeCaseCode,
      'Applied Reply',
      `Updated ${fields[question.targetFieldKey].label} with CLIENT_REPLY provenance.`
    );
  };

  // Explicitly unlock a USER_EDITED field and restore audited value
  const handleUnlockField = (key: BriefFieldKey) => {
    const withoutLock: Record<BriefFieldKey, BriefField> = {
      ...fields,
      [key]: {
        ...fields[key],
        provenance: 'UNRESOLVED',
        locked: false,
      },
    };
    const reconciled = reconcileStateWithProvenance(
      pipeline.findings,
      withoutLock
    );
    setFields(reconciled.fields);
    setChecklist(reconciled.checklist);
    setLockedNotice(null);
    logActivity(
      activeCaseCode,
      'Unlocked Field',
      `Unlocked ${fields[key].label} and restored audited value.`
    );
  };

  const handleToggleChecklistItem = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const lockedCount = (Object.values(fields) as BriefField[]).filter(
    (f) => f.locked
  ).length;
  const openQuestionsCount = questions.filter((q) => !q.resolved).length;

  const portalEase = [0.22, 1, 0.36, 1] as const;
  const currentMeta = SECTION_META[activeSection];

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#EAE7E0] overflow-x-clip">
      <AnimatePresence mode="wait">
        {viewMode === 'landing' ? (
          <motion.div
            key="landing-view"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.04 }
            }
            animate={{ opacity: 1, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.08, filter: 'blur(4px)' }
            }
            transition={{
              duration: prefersReducedMotion ? 0.15 : 0.45,
              ease: portalEase,
            }}
          >
            <LandingHero
              corePillarsSatisfied={pipeline.trace.corePillarsSatisfied}
              totalCorePillars={pipeline.trace.totalCorePillars}
              openQuestionsCount={openQuestionsCount}
              conflictCount={pipeline.trace.conflictCount}
              activeCaseCode={activeCaseCode}
              onEnterApp={handleEnterApp}
            />
          </motion.div>
        ) : (
          <motion.div
            key="app-view"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    x: portalOrigin.x,
                    y: portalOrigin.y,
                    scale: Math.max(0.32, portalOrigin.scaleX),
                    borderRadius: '18px',
                  }
            }
            animate={{
              opacity: 1,
              x: 0,
              y: 0,
              scale: 1,
              borderRadius: '0px',
            }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    x: portalOrigin.x,
                    y: portalOrigin.y,
                    scale: Math.max(0.32, portalOrigin.scaleX),
                    borderRadius: '18px',
                  }
            }
            transition={{
              duration: prefersReducedMotion ? 0.15 : 0.58,
              ease: portalEase,
            }}
            className="min-h-screen flex bg-[#0A0A0B] text-[#EAE7E0] origin-center"
          >
            {/* Persistent Collapsible Sidebar (Desktop) + Slide-Over Drawer (Mobile) */}
            <WorkspaceSidebar
              activeSection={activeSection}
              onSelectSection={(sec) => {
                setActiveSection(sec);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onNewAudit={handleNewAudit}
              onReturnToLanding={handleReturnToLanding}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
              mobileOpen={mobileMenuOpen}
              onCloseMobile={() => setMobileMenuOpen(false)}
              counts={{
                findings: pipeline.findings.length,
                conflicts: pipeline.trace.conflictCount,
                openQuestions: openQuestionsCount,
                unclear: pipeline.trace.unclearCount,
                coreSatisfied: pipeline.trace.corePillarsSatisfied,
                totalCore: pipeline.trace.totalCorePillars,
              }}
            />

            {/* Main Modular Workspace Column */}
            <div className="flex-1 min-w-0 flex flex-col min-h-screen">
              {/* Compact Workspace Top Bar */}
              <header className="sticky top-0 z-30 h-14 bg-[#0B0B0E]/95 backdrop-blur-md border-b border-[#1E1E25] px-4 sm:px-6 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    aria-label="Open navigation menu"
                    className="md:hidden p-1.5 rounded-md text-[#B0ADA6] hover:text-[#EAE7E0] hover:bg-[#19191F] transition-colors cursor-pointer"
                  >
                    <Menu className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <div className="min-w-0 flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#EAE7E0] whitespace-nowrap">
                      {currentMeta.title}
                    </span>
                    <span
                      className="hidden sm:inline text-[#3A3A44]"
                      aria-hidden="true"
                    >
                      ·
                    </span>
                    <span className="hidden sm:inline text-[#88857E] truncate">
                      {currentMeta.subtitle}
                    </span>
                  </div>
                </div>

                {/* Right Controls: Quick Benchmark Switcher + Primary Copy CTA */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <label className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#8F8C85]">
                    <span className="sr-only">Active benchmark case</span>
                    <select
                      value={activePresetId ?? 'custom'}
                      onChange={(e) => {
                        if (e.target.value === 'custom') {
                          handleNewAudit();
                        } else {
                          handleSelectPreset(e.target.value);
                        }
                      }}
                      className="bg-[#141418] border border-[#2C2C35] rounded-md px-2.5 py-1.5 text-xs font-mono text-[#EAE7E0] focus:border-[#B9B4A9] focus:outline-none cursor-pointer"
                    >
                      {BENCHMARK_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code}: {p.shortLabel}
                        </option>
                      ))}
                      {!activePresetId && (
                        <option value="custom">Custom Message</option>
                      )}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      triggerCopyFeedback(
                        'header-full',
                        formatFullPackage(rawInput, fields, checklist, questions)
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded-md hover:bg-[#CCC7BC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedKey === 'header-full' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <span>Copy Package</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </header>

              {/* Compact Focused Main View (Zero Long Vertical Stack) */}
              <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 py-6">
                {activeSection === 'overview' && (
                  <AppDashboardOverview
                    activePresetId={activePresetId}
                    activeCaseCode={activeCaseCode}
                    corePillarsSatisfied={pipeline.trace.corePillarsSatisfied}
                    totalCorePillars={pipeline.trace.totalCorePillars}
                    openQuestionsCount={openQuestionsCount}
                    conflictCount={pipeline.trace.conflictCount}
                    lockedCount={lockedCount}
                    fields={fields}
                    questions={questions}
                    recentActivity={recentActivity}
                    onNewAudit={handleNewAudit}
                    onSelectPresetAndInspect={handleSelectPresetAndInspect}
                    onNavigateSection={(sec) => {
                      setActiveSection(sec);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                )}

                {activeSection === 'workflow' && (
                  <div className="space-y-5">
                    {/* Focused PASTE -> AUDIT -> EDIT -> COPY Stage Strip + Preset Bar */}
                    <div className="rounded-xl border border-[#23232B] bg-[#121216] px-4 py-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono text-[11px] font-semibold text-[#EAE7E0]">
                            1. PASTE
                          </span>
                          <span className="text-[#454550]" aria-hidden="true">
                            →
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-[#B9B4A9]">
                            2. AUDIT
                          </span>
                          <span className="text-[#454550]" aria-hidden="true">
                            →
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-[#B9B4A9]">
                            3. EDIT
                          </span>
                          <span className="text-[#454550]" aria-hidden="true">
                            →
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-[#84C49B]">
                            4. COPY
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#8E8B84] tabular-nums">
                          <span>
                            Core:{' '}
                            <strong className="font-mono text-[#EAE7E0]">
                              {pipeline.trace.corePillarsSatisfied}/
                              {pipeline.trace.totalCorePillars}
                            </strong>
                          </span>
                          <span className="text-[#34343D]" aria-hidden="true">
                            ·
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveSection('verification')}
                            className="text-[#B9B4A9] hover:text-[#EAE7E0] underline underline-offset-4 decoration-[#3A3A44] cursor-pointer"
                          >
                            Inspect {pipeline.findings.length} Dual-Gate findings
                          </button>
                          <span className="text-[#34343D]" aria-hidden="true">
                            ·
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveSection('prioritisation')}
                            className="text-[#DFB575] hover:text-[#EAE7E0] underline underline-offset-4 decoration-[#3A3A44] cursor-pointer"
                          >
                            {openQuestionsCount} open Qs
                          </button>
                        </div>
                      </div>

                      <div
                        role="tablist"
                        aria-label="Benchmark presets"
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        {BENCHMARK_PRESETS.map((preset) => {
                          const isActive = activePresetId === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              onClick={() => handleSelectPreset(preset.id)}
                              className={`px-2.5 py-1 text-xs rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isActive
                                  ? 'bg-[#B9B4A9] text-[#0B0B0D] border-[#B9B4A9] font-semibold'
                                  : 'bg-[#17171C] text-[#A6A39C] border-[#26262F] hover:border-[#4A4A54] hover:text-[#EAE7E0]'
                              }`}
                            >
                              <span
                                className={`font-mono mr-1 ${
                                  isActive ? 'text-[#2B2925]' : 'text-[#B9B4A9]'
                                }`}
                              >
                                {preset.code}
                              </span>
                              <span>{preset.shortLabel}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Side-by-Side 2-Column Core Workflow Grid */}
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                      {/* Left: Paste Client Message + Live Verbatim Quote Grounding */}
                      <div className="xl:col-span-5 rounded-xl border border-[#23232B] bg-[#111115] p-5 space-y-5 xl:sticky xl:top-20">
                        <section
                          aria-label="Raw Client Message Input"
                          className="space-y-3"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono text-[11px] font-medium text-[#B9B4A9]">
                                01
                              </span>
                              <h2 className="font-editorial text-xl font-normal text-[#EAE7E0]">
                                Client Message
                              </h2>
                            </div>
                            <span className="text-[11px] font-mono text-[#7D7A74] tabular-nums">
                              {rawInput.length} chars · 0 network
                            </span>
                          </div>

                          <textarea
                            ref={messageInputRef}
                            value={rawInput}
                            onChange={(e) => handleRawInputChange(e.target.value)}
                            rows={4}
                            placeholder="Paste informal client message here (e.g., [10:14] Client: Simple 4-page portfolio site, no blog needed, launch asap)..."
                            aria-label="Raw client message"
                            className="w-full font-mono text-[13px] leading-relaxed p-3.5 bg-[#0A0A0D] border border-[#2C2C34] rounded-md text-[#EAE7E0] placeholder:text-[#66645F] focus:border-[#B9B4A9] focus:outline-none resize-y"
                          />

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={handleManualReAudit}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded hover:bg-[#CCC7BC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Play className="w-3 h-3" aria-hidden="true" />
                              Re-run Audit
                            </button>

                            <button
                              type="button"
                              onClick={handleResetLocks}
                              title="Re-audit and reset all brief fields including locked manual edits"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#EAE7E0] bg-[#16161B] border border-[#32323A] rounded hover:border-[#B9B4A9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" aria-hidden="true" />
                              Reset Locks
                            </button>

                            <button
                              type="button"
                              onClick={handleClearAll}
                              className="ml-auto inline-flex items-center gap-1 py-1.5 text-xs font-medium text-[#8F8C85] hover:text-[#E08585] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Clear
                            </button>
                          </div>
                        </section>

                        <div
                          ref={sourceViewerRef}
                          className="border-t border-[#22222A]"
                        >
                          <SourceSpanViewer
                            rawInput={rawInput}
                            offsetMap={pipeline.offsetMap}
                            activeHighlight={activeHighlight}
                            unclaimedSegments={pipeline.unclaimedSegments}
                            onSelectUnclaimed={handleSelectUnclaimed}
                            onPromoteUnclaimed={handlePromoteUnclaimed}
                            onClearHighlight={() => {
                              setActiveHighlight(null);
                              setSelectedFindingId(null);
                            }}
                          />
                        </div>
                      </div>

                      {/* Right: Edit & Copy Project Brief + Deliverables */}
                      <div className="xl:col-span-7 rounded-xl border border-[#23232B] bg-[#131317] p-5 sm:p-6">
                        <EditableBriefPanel
                          rawInput={rawInput}
                          fields={fields}
                          checklist={checklist}
                          questions={questions}
                          lockedNotice={lockedNotice}
                          onDismissLockedNotice={() => setLockedNotice(null)}
                          onEditField={handleEditField}
                          onUnlockField={handleUnlockField}
                          onToggleChecklistItem={handleToggleChecklistItem}
                          onJumpToFieldSpan={handleJumpToFieldSpan}
                          onCopy={(kind, text) => triggerCopyFeedback(kind, text)}
                          copiedKey={copiedKey}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'verification' && (
                  <div className="space-y-5">
                    {/* Verification Sub-Navigation Tabs */}
                    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#24242C] pb-3">
                      <div className="space-y-1">
                        <h1 className="font-editorial text-2xl sm:text-3xl font-normal tracking-tight text-[#EAE7E0]">
                          Dual-Gate Verification
                        </h1>
                        <p className="text-xs text-[#8E8B84] tabular-nums">
                          Gate 1 verified {pipeline.trace.gate1Passed}/
                          {pipeline.trace.gate1Checked} verbatim substrings ·{' '}
                          {pipeline.trace.candidatesExtracted} typed slot candidates.
                        </p>
                      </div>

                      <div
                        role="tablist"
                        aria-label="Verification views"
                        className="flex items-center gap-5"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={verificationTab === 'findings'}
                          onClick={() => setVerificationTab('findings')}
                          className={`pb-3 -mb-[13px] text-xs border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            verificationTab === 'findings'
                              ? 'border-[#B9B4A9] text-[#EAE7E0] font-semibold'
                              : 'border-transparent text-[#88857E] hover:text-[#EAE7E0] font-medium'
                          }`}
                        >
                          Dual-Gate Findings &amp; Spans
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={verificationTab === 'trace'}
                          onClick={() => setVerificationTab('trace')}
                          className={`pb-3 -mb-[13px] text-xs border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            verificationTab === 'trace'
                              ? 'border-[#B9B4A9] text-[#EAE7E0] font-semibold'
                              : 'border-transparent text-[#88857E] hover:text-[#EAE7E0] font-medium'
                          }`}
                        >
                          5-Stage Pipeline Trace
                        </button>
                      </div>
                    </div>

                    {verificationTab === 'findings' ? (
                      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                        <div
                          ref={sourceViewerRef}
                          className="xl:col-span-5 rounded-xl border border-[#23232B] bg-[#111115] px-5 pb-5 xl:sticky xl:top-20"
                        >
                          <SourceSpanViewer
                            rawInput={rawInput}
                            offsetMap={pipeline.offsetMap}
                            activeHighlight={activeHighlight}
                            unclaimedSegments={pipeline.unclaimedSegments}
                            onSelectUnclaimed={handleSelectUnclaimed}
                            onPromoteUnclaimed={handlePromoteUnclaimed}
                            onClearHighlight={() => {
                              setActiveHighlight(null);
                              setSelectedFindingId(null);
                            }}
                          />
                        </div>

                        <div className="xl:col-span-7 rounded-xl border border-[#23232B] bg-[#131317] p-5 sm:p-6">
                          <AuditFindingsPanel
                            findings={pipeline.findings}
                            selectedFindingId={selectedFindingId}
                            onSelectFinding={handleSelectFinding}
                          />
                        </div>
                      </div>
                    ) : (
                      <RuleTraceSection
                        pipeline={pipeline}
                        fields={fields}
                        defaultExpanded={true}
                      />
                    )}
                  </div>
                )}

                {activeSection === 'intelligence' && (
                  <IntelligenceWorkspace
                    activePresetId={activePresetId}
                    fields={fields}
                    pipeline={pipeline}
                    initialTab={intelligenceTab}
                    onSelectPreset={handleSelectPreset}
                    onInspectFindingInVerification={
                      handleInspectFindingInVerification
                    }
                    onPromoteUnclaimed={handlePromoteUnclaimed}
                  />
                )}

                {activeSection === 'prioritisation' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                      {/* Left: Ranked Questions & Inline Client Reply Reconciliation */}
                      <div className="xl:col-span-7 rounded-xl border border-[#23232B] bg-[#131317] p-5 sm:p-6">
                        <QuestionsPanel
                          questions={questions}
                          fields={fields}
                          onApplyReply={handleApplyReply}
                          onJumpToQuestionSpan={handleJumpToQuestionSpan}
                          onCopyQuestions={() =>
                            triggerCopyFeedback(
                              'questions',
                              formatClientQuestions(questions)
                            )
                          }
                          copiedKey={copiedKey}
                        />
                      </div>

                      {/* Right: Closed-Form Scoring Audit + Live Span Proof */}
                      <div className="xl:col-span-5 space-y-5 xl:sticky xl:top-20">
                        <section
                          aria-label="Closed-Form Priority Formula"
                          className="rounded-xl border border-[#23232B] bg-[#121216] p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h2 className="text-sm font-semibold text-[#EAE7E0]">
                              Closed-Form Priority Scoring
                            </h2>
                            <span className="font-mono text-[10.5px] text-[#B9B4A9]">
                              Deterministic P1–P5
                            </span>
                          </div>
                          <div className="rounded-md bg-[#0B0B0E] border border-[#22222A] px-3 py-2 font-mono text-[11.5px] text-[#D4CFC4]">
                            Score = (BlockerWeight × 10) + BlastRadius − Redundancy
                          </div>

                          {questions.length > 0 && (
                            <div className="overflow-x-auto border border-[#22222A] rounded-md">
                              <table className="w-full text-[11.5px] text-left border-collapse tabular-nums">
                                <thead className="bg-[#17171C] text-[#8E8B84] border-b border-[#22222A]">
                                  <tr>
                                    <th className="py-2 px-2.5 font-medium">#</th>
                                    <th className="py-2 px-2.5 font-medium">Tier</th>
                                    <th className="py-2 px-2.5 font-medium">Pillar</th>
                                    <th className="py-2 px-2.5 font-medium text-right">
                                      Score
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#1E1E26]">
                                  {questions.map((q) => (
                                    <tr key={q.id}>
                                      <td className="py-1.5 px-2.5 font-mono text-[#A6A39C]">
                                        #{q.rank}
                                      </td>
                                      <td className="py-1.5 px-2.5 font-semibold text-[#EAE7E0]">
                                        {q.priorityTier}
                                      </td>
                                      <td className="py-1.5 px-2.5 text-[#A6A39C] truncate max-w-[140px]">
                                        {q.pillarLabel}
                                      </td>
                                      <td className="py-1.5 px-2.5 font-mono font-semibold text-right text-[#EAE7E0]">
                                        {q.score}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </section>

                        <div
                          ref={sourceViewerRef}
                          className="rounded-xl border border-[#23232B] bg-[#111115] px-5 pb-5"
                        >
                          <SourceSpanViewer
                            rawInput={rawInput}
                            offsetMap={pipeline.offsetMap}
                            activeHighlight={activeHighlight}
                            unclaimedSegments={pipeline.unclaimedSegments}
                            onSelectUnclaimed={handleSelectUnclaimed}
                            onPromoteUnclaimed={handlePromoteUnclaimed}
                            onClearHighlight={() => {
                              setActiveHighlight(null);
                              setSelectedFindingId(null);
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </main>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
