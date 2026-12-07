import React, { useRef } from 'react';
import {
  ArrowRight,
  BarChart3,
  Clock,
  Crosshair,
  FileCheck2,
  FileText,
  GitCompareArrows,
  Layers,
  Lock,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import heroLaptopStone from '../assets/images/hero_laptop_stone_1796649174222.jpg';
import { BriefReadyMark } from './BriefReadyMark';

import type { WorkspaceSection } from './WorkspaceSidebar';

export interface PortalOrigin {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
}

interface LandingHeroProps {
  corePillarsSatisfied: number;
  totalCorePillars: number;
  openQuestionsCount: number;
  conflictCount: number;
  activeCaseCode: string;
  onEnterApp: (options?: {
    origin?: PortalOrigin | null;
    openBaseline?: boolean;
    section?: WorkspaceSection;
    presetId?: string;
  }) => void;
}

function computePortalOrigin(el: HTMLElement | null): PortalOrigin | null {
  if (!el || typeof window === 'undefined') return null;
  const rect = el.getBoundingClientRect();
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 800;
  // Center of the laptop screen sits slightly above vertical midpoint of the rock+laptop image
  const targetCenterX = rect.left + rect.width * 0.52;
  const targetCenterY = rect.top + rect.height * 0.42;
  return {
    x: targetCenterX - vw / 2,
    y: targetCenterY - vh / 2,
    scaleX: Math.max(0.24, Math.min(0.65, (rect.width * 0.62) / vw)),
    scaleY: Math.max(0.24, Math.min(0.65, (rect.height * 0.56) / vh)),
  };
}

export function LandingHero({
  corePillarsSatisfied,
  totalCorePillars,
  openQuestionsCount,
  conflictCount,
  activeCaseCode,
  onEnterApp,
}: LandingHeroProps) {
  const laptopPortalRef = useRef<HTMLButtonElement | null>(null);
  const mobileCardRef = useRef<HTMLDivElement | null>(null);

  const handleEnterFromLaptop = () => {
    onEnterApp({
      origin: computePortalOrigin(laptopPortalRef.current),
      section: 'overview',
    });
  };

  const handleEnterFromMobile = () => {
    onEnterApp({
      origin: computePortalOrigin(mobileCardRef.current),
      section: 'overview',
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0B] text-[#EAE7E0]">
      {/* Reference-1 Charcoal Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#0A0A0B]/90 backdrop-blur-md border-b border-[#1E1E24]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-[#EAE7E0] whitespace-nowrap shrink-0"
          >
            <BriefReadyMark className="w-6 h-6 shrink-0" />
            <span className="text-[18px] font-semibold tracking-tight">
              BriefReady
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-8 text-[13.5px] font-medium text-[#B0ADA6]"
          >
            <button
              type="button"
              onClick={handleEnterFromLaptop}
              className="hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() =>
                onEnterApp({
                  origin: computePortalOrigin(laptopPortalRef.current),
                  section: 'workflow',
                })
              }
              className="hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Core Workflow
            </button>
            <button
              type="button"
              onClick={() =>
                onEnterApp({
                  origin: computePortalOrigin(laptopPortalRef.current),
                  section: 'verification',
                })
              }
              className="hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Verification
            </button>
            <button
              type="button"
              onClick={() =>
                onEnterApp({
                  origin: computePortalOrigin(laptopPortalRef.current),
                  section: 'intelligence',
                })
              }
              className="hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Intelligence
            </button>
            <button
              type="button"
              onClick={() =>
                onEnterApp({
                  origin: computePortalOrigin(laptopPortalRef.current),
                  section: 'prioritisation',
                })
              }
              className="hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Prioritisation
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onEnterApp({
                  origin: computePortalOrigin(laptopPortalRef.current),
                  section: 'intelligence',
                  openBaseline: true,
                })
              }
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-medium text-[#EAE7E0] bg-transparent border border-[#32323A] rounded-lg hover:border-[#B9B4A9] hover:bg-[#151519] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Compare Baseline
            </button>

            <button
              type="button"
              onClick={handleEnterFromLaptop}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded-lg hover:bg-[#CCC7BC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Cinematic Hero Section */}
      <main
        id="top"
        className="relative flex-1 flex flex-col justify-between overflow-hidden bg-obsidian-silk"
      >
        {/* Subtle sweeping dark satin contour curves */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 760"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-75"
        >
          <path
            d="M-80 540 C 320 420, 620 120, 1520 60"
            stroke="url(#heroSilk1)"
            strokeWidth="1.5"
          />
          <path
            d="M-40 660 C 420 510, 760 290, 1520 180"
            stroke="url(#heroSilk2)"
            strokeWidth="1"
          />
          <defs>
            <linearGradient
              id="heroSilk1"
              x1="0"
              y1="0"
              x2="1440"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="48%" stopColor="#E8E4DC" stopOpacity="0.11" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient
              id="heroSilk2"
              x1="0"
              y1="0"
              x2="1440"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="65%" stopColor="#B9B4A9" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative max-w-[1360px] w-full mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-10 flex-1 flex items-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Hero Left Copy Column */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#2C2C34] bg-[#131317]/90 text-xs text-[#D6D2C9]">
                <Sparkles className="w-3.5 h-3.5 text-[#B9B4A9]" aria-hidden="true" />
                <span>Deterministic Brief Infrastructure · 100% Local</span>
              </div>

              <h1 className="font-editorial text-4xl sm:text-5xl xl:text-[60px] font-normal leading-[1.06] tracking-[-0.02em] text-[#EAE7E0] text-balance">
                Turn Complex Work Into Clear Action
              </h1>

              <p className="text-[15.5px] sm:text-[17px] text-[#A8A59E] leading-relaxed max-w-xl">
                BriefReady helps teams understand, organize, and act on informal client messages — verifying verbatim quotes, exclusions, and conflicts without inventing unstated scope.
              </p>

              {/* Hero CTAs */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={handleEnterFromLaptop}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded-lg hover:bg-[#CCC7BC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Enter Workspace</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onEnterApp({
                      origin: computePortalOrigin(laptopPortalRef.current),
                      section: 'intelligence',
                      openBaseline: true,
                    })
                  }
                  className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-medium text-[#EAE7E0] bg-[#121216]/80 border border-[#34343E] rounded-lg hover:border-[#B9B4A9] hover:bg-[#19191E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4 text-[#B9B4A9]" aria-hidden="true" />
                  <span>See How It Works</span>
                </button>
              </div>

              {/* 3-Column Feature Micro-Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-5 border-t border-[#1F1F26]/80">
                <div className="flex items-start gap-2.5">
                  <Zap
                    className="w-4 h-4 text-[#B9B4A9] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-xs leading-snug">
                    <div className="font-medium text-[#EAE7E0]">
                      Extract &amp; Verify
                    </div>
                    <div className="text-[#88857E] mt-0.5">
                      exact raw quote spans
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Layers
                    className="w-4 h-4 text-[#B9B4A9] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-xs leading-snug">
                    <div className="font-medium text-[#EAE7E0]">
                      Organize &amp; Track
                    </div>
                    <div className="text-[#88857E] mt-0.5">
                      conflicts &amp; P1–P5 gaps
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <BarChart3
                    className="w-4 h-4 text-[#B9B4A9] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-xs leading-snug">
                    <div className="font-medium text-[#EAE7E0]">
                      Turn Into Action
                    </div>
                    <div className="text-[#88857E] mt-0.5">
                      provenance-safe briefs
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Right Column: Desktop Interactive Laptop Portal + Mobile Responsive Dashboard Preview */}
            <div className="lg:col-span-6">
              {/* DESKTOP / TABLET: Interactive Angled Laptop on Sculpted Dark Stone */}
              <div className="hidden md:flex flex-col items-center lg:items-end relative">
                {/* Subtle Editorial Invitation + Thin Curved Arrow pointing to the Laptop */}
                <div
                  aria-hidden="true"
                  className="self-start lg:self-center lg:-ml-8 mb-1 flex items-end gap-2 select-none pointer-events-none"
                >
                  <span className="font-editorial italic text-[13.5px] tracking-wide text-[#C9C4B8]">
                    Click on the computer
                  </span>
                  <svg
                    width="58"
                    height="30"
                    viewBox="0 0 58 30"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="text-[#B9B4A9] translate-y-2.5"
                  >
                    <path
                      d="M2 6 C 22 4, 38 10, 52 24"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M44 24.5 L 52.8 24.8 L 51.4 16.2"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                {/* Clickable Laptop Portal Button */}
                <button
                  ref={laptopPortalRef}
                  type="button"
                  onClick={handleEnterFromLaptop}
                  aria-label="Click on the computer to enter the full-screen BriefReady dashboard"
                  className="group relative w-full max-w-[680px] lg:-mr-6 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-[#B9B4A9] focus-visible:outline-offset-4"
                >
                  {/* Subtle warm-stone ambient hover glow behind laptop */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-6 rounded-full bg-[#B9B4A9]/0 blur-3xl transition-all duration-500 ease-out group-hover:bg-[#B9B4A9]/12"
                  />

                  <img
                    src={heroLaptopStone}
                    alt="Interactive matte-black BriefReady laptop resting on dark obsidian stone — click to enter the full-screen BriefReady workspace"
                    className="relative w-full h-auto object-contain select-none transition-all duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.02] group-hover:brightness-110 [mask-image:radial-gradient(ellipse_91%_89%_at_50%_50%,black_65%,transparent_100%)]"
                  />

                  {/* Subtle hover cue along the lower edge */}
                  <span className="pointer-events-none absolute bottom-4 right-8 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#121216]/90 border border-[#34343D] text-[11px] font-medium text-[#EAE7E0] opacity-0 translate-y-1 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
                    <span>Enter BriefReady</span>
                    <ArrowRight className="w-3 h-3 text-[#B9B4A9]" aria-hidden="true" />
                  </span>
                </button>
              </div>

              {/* MOBILE: Responsive Dashboard Preview + Obvious Entry Button */}
              <div
                ref={mobileCardRef}
                className="md:hidden rounded-xl border border-[#2C2C35] bg-[#111114] p-4 space-y-4 console-shadow"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-[#88857E]">
                  <span>Case {activeCaseCode}</span>
                  <span className="text-[#B9B4A9]">Live Preview</span>
                </div>

                <div>
                  <div className="font-editorial text-xl text-[#EAE7E0]">
                    Good morning, Samiksha.
                  </div>
                  <p className="text-xs text-[#88857E] mt-0.5">
                    Here&apos;s what needs your attention before kickoff.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-[#16161B] border border-[#24242D] rounded-lg p-2.5 space-y-1">
                    <FileText className="w-3.5 h-3.5 text-[#B9B4A9]" aria-hidden="true" />
                    <div className="text-base font-semibold text-[#EAE7E0] tabular-nums leading-none">
                      {corePillarsSatisfied}/{totalCorePillars}
                    </div>
                    <div className="text-[10px] text-[#88857E]">Core Pillars</div>
                  </div>
                  <div className="bg-[#16161B] border border-[#24242D] rounded-lg p-2.5 space-y-1">
                    <Clock className="w-3.5 h-3.5 text-[#DFB575]" aria-hidden="true" />
                    <div className="text-base font-semibold text-[#EAE7E0] tabular-nums leading-none">
                      {openQuestionsCount}
                    </div>
                    <div className="text-[10px] text-[#88857E]">Pending Qs</div>
                  </div>
                  <div className="bg-[#16161B] border border-[#24242D] rounded-lg p-2.5 space-y-1">
                    <ShieldAlert
                      className={`w-3.5 h-3.5 ${
                        conflictCount > 0 ? 'text-[#E08585]' : 'text-[#84C49B]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="text-base font-semibold text-[#EAE7E0] tabular-nums leading-none">
                      {conflictCount}
                    </div>
                    <div className="text-[10px] text-[#88857E]">Conflicts</div>
                  </div>
                </div>

                <div className="rounded-lg border border-[#23232B] bg-[#15151A] px-3 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#EAE7E0] truncate">
                      C2_Portfolio_Exclusion.msg
                    </div>
                    <div className="text-[10.5px] text-[#7D7A74] truncate">
                      Negation Guard · Chat noise stripped
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-[#B9B4A9] shrink-0">
                    Ready
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleEnterFromMobile}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded-lg hover:bg-[#CCC7BC] transition-colors cursor-pointer"
                >
                  <span>Enter BriefReady Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Trust / Deterministic Guarantees Bar */}
        <div className="relative border-t border-[#1C1C22] bg-[#09090B]/80">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-7 space-y-5">
            <div className="text-center text-[10.5px] font-medium uppercase tracking-[0.22em] text-[#7D7A74]">
              Deterministic Guarantees · Built for Builders, Researchers and Teams
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-9 gap-y-3 text-sm font-medium text-[#C5C2BA]">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#B9B4A9]" aria-hidden="true" />
                <span>Zero API Calls</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-[#B9B4A9]" aria-hidden="true" />
                <span>Gate-1 Exact Offsets</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <GitCompareArrows className="w-4 h-4 text-[#B9B4A9]" aria-hidden="true" />
                <span>5-Token Negation Guard</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#B9B4A9]" aria-hidden="true" />
                <span>USER_EDITED Locks</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#B9B4A9]" aria-hidden="true" />
                <span>Safe Text-Node DOM</span>
              </span>
            </div>

            <div className="pt-3 border-t border-[#18181E] flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-[#75726C]">
              <span>
                BriefReady · CodeCrafters India 2026 Round 2 (Samiksha Singh / Team Quantum Chaos)
              </span>
              <a
                href="/BriefReady_Round2_Submission.pdf"
                download="BriefReady_Round2_Submission.pdf"
                className="text-[#B9B4A9] hover:text-[#EAE7E0] underline underline-offset-4 decoration-[#3E3C37] transition-colors whitespace-nowrap shrink-0"
              >
                Download Round 2 Submission PDF
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
