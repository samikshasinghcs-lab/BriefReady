import React, { useEffect } from 'react';
import {
  ArrowLeft,
  Download,
  FileEdit,
  LayoutDashboard,
  ListOrdered,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { BriefReadyMark } from './BriefReadyMark';

export type WorkspaceSection =
  | 'overview'
  | 'workflow'
  | 'verification'
  | 'intelligence'
  | 'prioritisation';

interface WorkspaceSidebarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  onNewAudit: () => void;
  onReturnToLanding: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  counts: {
    findings: number;
    conflicts: number;
    openQuestions: number;
    unclear: number;
    coreSatisfied: number;
    totalCore: number;
  };
}

interface NavGroupItem {
  id: WorkspaceSection;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  badge?: string;
  badgeTone?: 'neutral' | 'warn' | 'danger' | 'ok';
}

export function WorkspaceSidebar({
  activeSection,
  onSelectSection,
  onNewAudit,
  onReturnToLanding,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  counts,
}: WorkspaceSidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const navItems: NavGroupItem[] = [
    {
      id: 'overview',
      label: 'Overview',
      shortDesc: 'Workspace summary',
      icon: LayoutDashboard,
    },
    {
      id: 'workflow',
      label: 'Core Workflow',
      shortDesc: 'Paste · Audit · Edit · Copy',
      icon: FileEdit,
      badge: `${counts.coreSatisfied}/${counts.totalCore}`,
      badgeTone: counts.coreSatisfied === counts.totalCore ? 'ok' : 'neutral',
    },
    {
      id: 'verification',
      label: 'Verification',
      shortDesc: 'Dual-Gate & pipeline trace',
      icon: ShieldCheck,
      badge: String(counts.findings),
      badgeTone: counts.conflicts > 0 ? 'danger' : 'neutral',
    },
    {
      id: 'intelligence',
      label: 'Intelligence',
      shortDesc: 'Baseline & risk guardrails',
      icon: Sparkles,
      badge:
        counts.conflicts + counts.unclear > 0
          ? String(counts.conflicts + counts.unclear)
          : undefined,
      badgeTone: counts.conflicts > 0 ? 'danger' : 'warn',
    },
    {
      id: 'prioritisation',
      label: 'Prioritisation',
      shortDesc: 'P1–P5 questions & replies',
      icon: ListOrdered,
      badge: String(counts.openQuestions),
      badgeTone: counts.openQuestions > 0 ? 'warn' : 'ok',
    },
  ];

  const getBadgeStyle = (tone: NavGroupItem['badgeTone'], active: boolean) => {
    if (active) {
      return 'text-[#EAE7E0] bg-[#282830]';
    }
    switch (tone) {
      case 'danger':
        return 'text-[#E08585] bg-[#241416]';
      case 'warn':
        return 'text-[#DFB575] bg-[#221B11]';
      case 'ok':
        return 'text-[#84C49B] bg-[#121F18]';
      default:
        return 'text-[#9A9893] bg-[#1B1B21]';
    }
  };

  const renderSidebarInner = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex flex-col h-full bg-[#0E0E11] text-[#EAE7E0] select-none">
        {/* Top Brand + Collapse/Close Control */}
        <div
          className={`h-14 flex items-center border-b border-[#1E1E25] px-3.5 ${
            isCompact ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          {!isCompact && (
            <button
              type="button"
              onClick={() => {
                if (isMobileDrawer) onCloseMobile();
                onReturnToLanding();
              }}
              title="Return to BriefReady landing page"
              className="inline-flex items-center gap-2 text-[#EAE7E0] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BriefReadyMark className="w-5 h-5 shrink-0" />
              <span className="text-[15.5px] font-semibold tracking-tight">
                BriefReady
              </span>
            </button>
          )}

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-md text-[#9A9893] hover:text-[#EAE7E0] hover:bg-[#19191F] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-md text-[#8E8B84] hover:text-[#EAE7E0] hover:bg-[#19191F] transition-colors cursor-pointer"
            >
              {isCompact ? (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {/* Prominent New Audit CTA */}
        <div className="p-3 border-b border-[#1B1B22]">
          <button
            type="button"
            onClick={() => {
              onNewAudit();
              if (isMobileDrawer) onCloseMobile();
            }}
            title="Start a new brief audit"
            className={`w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded-md hover:bg-[#CCC7BC] transition-colors cursor-pointer ${
              isCompact ? 'px-2' : 'px-3'
            }`}
          >
            <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!isCompact && <span className="whitespace-nowrap">New Audit</span>}
          </button>
        </div>

        {/* Grouped Workspace Navigation */}
        <nav
          aria-label="BriefReady workspace navigation"
          className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1"
        >
          {!isCompact && (
            <div className="px-2 pb-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-[#6D6A64]">
              Workspace
            </div>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  if (isMobileDrawer) onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                title={isCompact ? `${item.label} — ${item.shortDesc}` : undefined}
                className={`w-full flex items-center gap-2.5 rounded-lg transition-colors cursor-pointer ${
                  isCompact ? 'justify-center p-2.5' : 'px-2.5 py-2'
                } ${
                  isActive
                    ? 'bg-[#1A1A20] text-[#EAE7E0] border border-[#2C2C36]'
                    : 'text-[#9A9893] hover:text-[#EAE7E0] hover:bg-[#141419] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#B9B4A9]' : 'text-[#7D7A74]'
                  }`}
                  aria-hidden={true}
                />

                {!isCompact && (
                  <>
                    <div className="min-w-0 flex-1 text-left">
                      <div className="text-[13px] font-medium leading-tight truncate">
                        {item.label}
                      </div>
                      <div className="text-[10.5px] text-[#726F69] truncate mt-0.5">
                        {item.shortDesc}
                      </div>
                    </div>

                    {item.badge && (
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono text-[10.5px] tabular-nums shrink-0 ${getBadgeStyle(
                          item.badgeTone,
                          isActive
                        )}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Landing Return & Round 2 PDF Download */}
        <div className="border-t border-[#1C1C23] p-2.5 space-y-1">
          <button
            type="button"
            onClick={() => {
              if (isMobileDrawer) onCloseMobile();
              onReturnToLanding();
            }}
            title="Back to Landing Hero"
            className={`w-full flex items-center gap-2.5 rounded-md text-xs text-[#9A9893] hover:text-[#EAE7E0] hover:bg-[#16161C] transition-colors cursor-pointer ${
              isCompact ? 'justify-center p-2' : 'px-2.5 py-2'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!isCompact && <span className="truncate">Back to Landing</span>}
          </button>

          <a
            href="/BriefReady_Round2_Submission.pdf"
            download="BriefReady_Round2_Submission.pdf"
            title="Download Round 2 Submission PDF"
            className={`w-full flex items-center gap-2.5 rounded-md text-xs text-[#B9B4A9] hover:text-[#EAE7E0] hover:bg-[#16161C] transition-colors ${
              isCompact ? 'justify-center p-2' : 'px-2.5 py-2'
            }`}
          >
            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!isCompact && <span className="truncate">Round 2 PDF</span>}
          </a>

          {!isCompact && (
            <div className="px-2.5 pt-1.5 text-[10px] font-mono text-[#64625D]">
              100% browser-local · 0 APIs
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Persistent Collapsible Sidebar */}
      <aside
        aria-label="Desktop sidebar navigation"
        className={`hidden md:block shrink-0 border-r border-[#1E1E25] transition-[width] duration-200 ease-out sticky top-0 h-screen ${
          collapsed ? 'w-[64px]' : 'w-[248px]'
        }`}
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile Collapsible Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[272px] max-w-[85vw] h-full border-r border-[#26262E] shadow-2xl">
            {renderSidebarInner(true)}
          </div>
        </div>
      )}
    </>
  );
}
