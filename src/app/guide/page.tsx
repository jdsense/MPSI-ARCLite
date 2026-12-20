"use client";

import React, { Suspense, useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  Wrench,
  Factory,
  ShieldCheck,
  ListChecks,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Compass,
  HelpCircle,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  MapPin,
  Inbox,
  Send,
  Search,
  X,
  Image as ImageIcon,
  ZoomIn,
  AlertTriangle,
  Table2,
  GitBranch,
  Eye,
  Monitor,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  GUIDE_ROLES,
  GuideRoleKey,
  OVERALL_PROCESS_PILLARS,
  resolveGuideContext,
} from "@/config/user-guide-data";

const ACCENT_STYLES: Record<
  "sky" | "purple" | "emerald" | "amber",
  {
    tabActive: string;
    badge: string;
    stepActive: string;
    stepRing: string;
    button: string;
    softBg: string;
    border: string;
    text: string;
    pillActive: string;
    spotlightBox: string;
    spotlightSubCard: string;
  }
> = {
  sky: {
    tabActive: "bg-sky-600 text-white border-sky-600 shadow-md shadow-sky-600/20",
    badge: "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
    stepActive: "bg-sky-600 text-white border-sky-600",
    stepRing: "ring-2 ring-sky-200 dark:ring-sky-900 border-sky-400 bg-sky-50/70 dark:bg-sky-950/30",
    button: "bg-sky-600 hover:bg-sky-700 text-white",
    softBg: "bg-sky-50/70 dark:bg-sky-950/20",
    border: "border-sky-200 dark:border-sky-900",
    text: "text-sky-700 dark:text-sky-300",
    pillActive: "bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-600/20",
    spotlightBox:
      "bg-gradient-to-br from-sky-50 via-white to-sky-50/60 dark:from-sky-950/50 dark:via-zinc-900 dark:to-sky-950/20 border-t-2 border-t-sky-300 dark:border-t-sky-800 border-l-[6px] border-l-sky-600",
    spotlightSubCard:
      "bg-white/95 dark:bg-zinc-900/90 border border-sky-200/90 dark:border-sky-800/70",
  },
  purple: {
    tabActive: "bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/20",
    badge: "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
    stepActive: "bg-purple-600 text-white border-purple-600",
    stepRing: "ring-2 ring-purple-200 dark:ring-purple-900 border-purple-400 bg-purple-50/70 dark:bg-purple-950/30",
    button: "bg-purple-600 hover:bg-purple-700 text-white",
    softBg: "bg-purple-50/70 dark:bg-purple-950/20",
    border: "border-purple-200 dark:border-purple-900",
    text: "text-purple-700 dark:text-purple-300",
    pillActive: "bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-600/20",
    spotlightBox:
      "bg-gradient-to-br from-purple-50 via-white to-purple-50/60 dark:from-purple-950/50 dark:via-zinc-900 dark:to-purple-950/20 border-t-2 border-t-purple-300 dark:border-t-purple-800 border-l-[6px] border-l-purple-600",
    spotlightSubCard:
      "bg-white/95 dark:bg-zinc-900/90 border border-purple-200/90 dark:border-purple-800/70",
  },
  emerald: {
    tabActive: "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    stepActive: "bg-emerald-600 text-white border-emerald-600",
    stepRing: "ring-2 ring-emerald-200 dark:ring-emerald-900 border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30",
    button: "bg-emerald-600 hover:bg-emerald-700 text-white",
    softBg: "bg-emerald-50/70 dark:bg-emerald-950/20",
    border: "border-emerald-200 dark:border-emerald-900",
    text: "text-emerald-700 dark:text-emerald-300",
    pillActive: "bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/20",
    spotlightBox:
      "bg-gradient-to-br from-emerald-50 via-white to-emerald-50/60 dark:from-emerald-950/50 dark:via-zinc-900 dark:to-emerald-950/20 border-t-2 border-t-emerald-300 dark:border-t-emerald-800 border-l-[6px] border-l-emerald-600",
    spotlightSubCard:
      "bg-white/95 dark:bg-zinc-900/90 border border-emerald-200/90 dark:border-emerald-800/70",
  },
  amber: {
    tabActive: "bg-amber-600 text-white border-amber-600 shadow-md shadow-amber-600/20",
    badge: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    stepActive: "bg-amber-600 text-white border-amber-600",
    stepRing: "ring-2 ring-amber-200 dark:ring-amber-900 border-amber-400 bg-amber-50/70 dark:bg-amber-950/30",
    button: "bg-amber-600 hover:bg-amber-700 text-white",
    softBg: "bg-amber-50/70 dark:bg-amber-950/20",
    border: "border-amber-200 dark:border-amber-900",
    text: "text-amber-800 dark:text-amber-300",
    pillActive: "bg-amber-600 text-white border-amber-600 shadow-sm shadow-amber-600/20",
    spotlightBox:
      "bg-gradient-to-br from-amber-50 via-white to-amber-50/60 dark:from-amber-950/50 dark:via-zinc-900 dark:to-amber-950/20 border-t-2 border-t-amber-300 dark:border-t-amber-800 border-l-[6px] border-l-amber-600",
    spotlightSubCard:
      "bg-white/95 dark:bg-zinc-900/90 border border-amber-200/90 dark:border-amber-800/70",
  },
};

function RoleIcon({ roleKey, className }: { roleKey: GuideRoleKey; className?: string }) {
  switch (roleKey) {
    case "mpsi":
      return <Building2 className={className} />;
    case "mold":
      return <Wrench className={className} />;
    case "mass":
      return <Factory className={className} />;
    case "admin":
      return <ShieldCheck className={className} />;
  }
}

function GuidePageContent() {
  const searchParams = useSearchParams();
  const fromPath = searchParams.get("from");
  const roleParam = searchParams.get("role");

  const initialContext = useMemo(
    () => resolveGuideContext(fromPath, roleParam),
    [fromPath, roleParam]
  );

  const [activeRole, setActiveRole] = useState<GuideRoleKey>(initialContext.roleKey);
  const [activeStepId, setActiveStepId] = useState<string>(initialContext.stepId);
  const [activeShotIdx, setActiveShotIdx] = useState<number>(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const detailSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setActiveRole(initialContext.roleKey);
    setActiveStepId(initialContext.stepId);
    setActiveShotIdx(0);
    setLightboxIdx(null);
  }, [initialContext]);

  // 단계가 바뀔 때 스크린샷 인덱스 및 라이트박스 초기화
  useEffect(() => {
    setActiveShotIdx(0);
    setLightboxIdx(null);
  }, [activeRole, activeStepId]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentRoleMeta = GUIDE_ROLES[activeRole];
  const accent = ACCENT_STYLES[currentRoleMeta.accent];
  const stages = currentRoleMeta.stages;
  const activeIndex = Math.max(
    0,
    stages.findIndex((s) => s.id === activeStepId)
  );
  const activeStage = stages[activeIndex] || stages[0];
  const shots = activeStage.screenshots || [];
  const safeShotIdx = Math.min(activeShotIdx, Math.max(0, shots.length - 1));
  const currentShot = shots[safeShotIdx];

  // 라이트박스 키보드 단축키 (ESC / 좌우 방향키)
  useEffect(() => {
    if (lightboxIdx === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIdx(null);
      } else if (e.key === "ArrowLeft" && shots.length > 1) {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + shots.length) % shots.length
        );
      } else if (e.key === "ArrowRight" && shots.length > 1) {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev + 1) % shots.length
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIdx, shots.length]);

  const openShotInLightbox = useCallback((idx: number) => {
    setActiveShotIdx(idx);
    setLightboxIdx(idx);
  }, []);

  // 전체 롤/단계/따라하기/입력항목/주의사항/FAQ 통합 실시간 검색
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: {
      roleKey: GuideRoleKey;
      roleLabel: string;
      accent: "sky" | "purple" | "emerald" | "amber";
      stepId: string;
      stepNo: number;
      title: string;
      menuLabel: string;
      matchedSnippet: string;
    }[] = [];

    (["mpsi", "mold", "mass", "admin"] as GuideRoleKey[]).forEach((rk) => {
      const meta = GUIDE_ROLES[rk];
      meta.stages.forEach((st) => {
        let snippet = "";
        if (
          st.title.toLowerCase().includes(q) ||
          st.shortTitle.toLowerCase().includes(q) ||
          st.menuLabel.toLowerCase().includes(q) ||
          st.summary.toLowerCase().includes(q)
        ) {
          snippet = st.summary;
        } else {
          const actMatch = st.actions.find(
            (a) =>
              a.title.toLowerCase().includes(q) ||
              a.detail.toLowerCase().includes(q) ||
              (a.uiHint || "").toLowerCase().includes(q) ||
              (a.subSteps || []).some((sub) => sub.toLowerCase().includes(q))
          );
          if (actMatch) {
            snippet = `${actMatch.title} — ${actMatch.detail}`;
          } else {
            const fieldMatch = (st.fieldGuide || []).find(
              (f) =>
                f.field.toLowerCase().includes(q) ||
                f.example.toLowerCase().includes(q) ||
                f.desc.toLowerCase().includes(q)
            );
            if (fieldMatch) {
              snippet = `[입력항목] ${fieldMatch.field}: ${fieldMatch.desc}`;
            } else {
              const warnMatch = (st.warnings || []).find((w) =>
                w.toLowerCase().includes(q)
              );
              if (warnMatch) {
                snippet = `[주의사항] ${warnMatch}`;
              } else {
                const faqMatch = st.tips.find(
                  (t) =>
                    t.question.toLowerCase().includes(q) ||
                    t.answer.toLowerCase().includes(q)
                );
                if (faqMatch) {
                  snippet = `Q. ${faqMatch.question} — ${faqMatch.answer}`;
                } else {
                  const shotMatch = (st.screenshots || []).find(
                    (s) =>
                      s.label.toLowerCase().includes(q) ||
                      s.caption.toLowerCase().includes(q)
                  );
                  if (shotMatch) {
                    snippet = `[화면] ${shotMatch.label} — ${shotMatch.caption}`;
                  }
                }
              }
            }
          }
        }

        if (snippet) {
          results.push({
            roleKey: rk,
            roleLabel: meta.label,
            accent: meta.accent,
            stepId: st.id,
            stepNo: st.stepNo,
            title: st.title,
            menuLabel: st.menuLabel,
            matchedSnippet: snippet,
          });
        }
      });
    });

    return results;
  }, [searchQuery]);

  const handleSelectSearchResult = (roleKey: GuideRoleKey, stepId: string) => {
    setActiveRole(roleKey);
    setActiveStepId(stepId);
    setIsSearchOpen(false);
    setTimeout(() => {
      detailSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleSelectRole = (nextRole: GuideRoleKey) => {
    setActiveRole(nextRole);
    setActiveStepId(GUIDE_ROLES[nextRole].stages[0].id);
  };

  const handleNavigateStage = (nextStepId: string) => {
    setActiveStepId(nextStepId);
    setTimeout(() => {
      detailSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* 1. 상단 고정 헤더 */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center justify-center rounded-lg bg-white border border-zinc-200 px-2 py-1 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/api/v1/assets/logo"
                alt="ARCFORGE"
                className="h-5 w-auto object-contain"
              />
            </div>
            <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-700 shrink-0" />
            <div className="flex items-center gap-2 min-w-0">
              <Compass className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
                사용자 따라하기 가이드
              </h1>
              <span className="hidden md:inline-block text-[11px] px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 font-semibold">
                실제 화면 포함 · 단계별 안내
              </span>
            </div>
          </div>

          {/* 우측 통합 가이드 검색바 */}
          <div ref={searchBoxRef} className="relative w-full max-w-xs sm:max-w-sm shrink-0">
            <div className="relative flex items-center">
              <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setIsSearchOpen(false);
                  } else if (e.key === "Enter" && searchResults.length > 0) {
                    handleSelectSearchResult(searchResults[0].roleKey, searchResults[0].stepId);
                  }
                }}
                placeholder="가이드 검색 (예: 원청사, Q번호, 사전검토, 비밀번호, PPAP)"
                className="w-full h-9 pl-8 pr-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setIsSearchOpen(false);
                  }}
                  className="absolute right-2.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                  aria-label="검색어 지우기"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* 실시간 검색 결과 드롭다운 */}
            {isSearchOpen && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 mt-1.5 w-full sm:w-[460px] max-h-[400px] overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl z-50 divide-y divide-zinc-100 dark:divide-zinc-800">
                <div className="px-3 py-2 bg-zinc-50 dark:bg-zinc-950/60 text-[11px] font-semibold text-zinc-500 flex items-center justify-between">
                  <span>검색 결과 ({searchResults.length}건)</span>
                  <span className="text-[10px] text-zinc-400">클릭 시 해당 단계로 바로 이동</span>
                </div>

                {searchResults.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-zinc-400">
                    &quot;{searchQuery}&quot;에 해당하는 가이드 항목이 없습니다.
                  </div>
                ) : (
                  searchResults.map((item) => {
                    const itemAccent = ACCENT_STYLES[item.accent];
                    return (
                      <button
                        key={`${item.roleKey}-${item.stepId}`}
                        type="button"
                        onClick={() => handleSelectSearchResult(item.roleKey, item.stepId)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-sky-50/70 dark:hover:bg-zinc-800/70 transition-colors cursor-pointer space-y-1"
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold border ${itemAccent.badge}`}>
                            {item.roleLabel}
                          </span>
                          <span className="text-[10px] font-mono font-bold text-zinc-500">
                            STEP {item.stepNo}
                          </span>
                          <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                            {item.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-snug">
                          {item.matchedSnippet}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* 2. 전체 시스템 맥락(5단계 큰 흐름) 안내 배너 */}
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                <span>전체 업무 흐름 한눈에 보기</span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">
                <b>MPSI 본사 · 금형외주 · 양산외주</b> 3개 주체가 아래 5단계 흐름으로 데이터를 주고받으며 협업합니다.
              </p>
            </div>
            {fromPath && (
              <div className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-mono shrink-0">
                <MapPin className="h-3 w-3 text-sky-500" />
                <span>열어본 화면: {fromPath}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {OVERALL_PROCESS_PILLARS.map((pillar, idx) => (
              <div
                key={pillar.no}
                className="relative rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-3 flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-black font-mono text-sky-600 dark:text-sky-400 shrink-0">
                    STEP {pillar.no}
                  </span>
                  <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded px-1.5 py-0.5 truncate">
                    {pillar.actors}
                  </span>
                </div>
                <div className="font-bold text-xs text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {pillar.title}
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                  {pillar.desc}
                </p>
                {idx < OVERALL_PROCESS_PILLARS.length - 1 && (
                  <ChevronRight className="hidden lg:block h-4 w-4 text-zinc-300 dark:text-zinc-700 absolute -right-3 top-1/2 -translate-y-1/2 z-10" />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 3. 업무롤 선택 영역 (3대 업무롤 + 관리자 별도 분리) */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* 메인 3대 업무롤 */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400 mr-1">
              업무롤 선택:
            </span>
            {(["mpsi", "mold", "mass"] as GuideRoleKey[]).map((rk, i) => {
              const meta = GUIDE_ROLES[rk];
              const isSelected = activeRole === rk;
              const style = ACCENT_STYLES[meta.accent];
              return (
                <button
                  key={rk}
                  type="button"
                  onClick={() => handleSelectRole(rk)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? style.tabActive
                      : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  <RoleIcon roleKey={rk} className="h-4 w-4 shrink-0" />
                  <span>
                    {i + 1}. {meta.label}
                  </span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {meta.stages.length}단계
                  </span>
                </button>
              );
            })}
          </div>

          {/* 관리자 가이드 별도 분리 버튼 */}
          <div className="flex items-center gap-2 lg:pl-4 lg:border-l border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => handleSelectRole("admin")}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                activeRole === "admin"
                  ? ACCENT_STYLES.amber.tabActive
                  : "bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40"
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>관리자 전용 가이드</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                  activeRole === "admin"
                    ? "bg-white/20 text-white"
                    : "bg-amber-200/70 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200"
                }`}
              >
                별도
              </span>
            </button>
          </div>
        </section>

        {/* 4. 선택된 롤 요약 + 가로형 프로세스 스테퍼 */}
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="pb-3 border-b border-zinc-100 dark:border-zinc-800 space-y-1">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${accent.badge}`}>
                <RoleIcon roleKey={activeRole} className="h-3.5 w-3.5" />
                {currentRoleMeta.label} · {currentRoleMeta.badge}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
              {currentRoleMeta.headline}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {currentRoleMeta.overview}
            </p>
          </div>

          {/* 인터랙티브 가로 스테퍼 */}
          <div className="overflow-x-auto pb-1">
            <div className="flex items-stretch gap-2 min-w-max">
              {stages.map((st, idx) => {
                const isActive = st.id === activeStage.id;
                const shotCount = st.screenshots?.length || 0;
                return (
                  <React.Fragment key={st.id}>
                    <button
                      type="button"
                      onClick={() => setActiveStepId(st.id)}
                      className={`group flex flex-col items-start gap-1.5 w-36 sm:w-40 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isActive
                          ? accent.stepRing
                          : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`inline-flex items-center justify-center h-6 w-6 rounded-full text-[11px] font-black border ${
                            isActive
                              ? accent.stepActive
                              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                          }`}
                        >
                          {st.stepNo}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-zinc-400">
                          {shotCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] text-zinc-400">
                              <ImageIcon className="h-2.5 w-2.5" />
                              {shotCount}
                            </span>
                          )}
                          <span>
                            {idx + 1}/{stages.length}
                          </span>
                        </span>
                      </div>
                      <div className="font-bold text-xs text-zinc-900 dark:text-zinc-100 leading-tight line-clamp-1">
                        {st.shortTitle}
                      </div>
                      <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate w-full">
                        {st.handoffBadge}
                      </div>
                    </button>
                    {idx < stages.length - 1 && (
                      <div className="flex items-center text-zinc-300 dark:text-zinc-700">
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. 현재 선택 단계의 상세 "따라하기" 카드 */}
        <section
          ref={detailSectionRef}
          className="scroll-mt-20 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden"
        >
          {/* 단계 헤더 */}
          <div className={`px-5 py-4 border-b ${accent.softBg} ${accent.border} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-black font-mono ${accent.stepActive}`}>
                  STEP {activeStage.stepNo}
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${accent.badge}`}>
                  {activeStage.handoffBadge}
                </span>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                  메뉴 위치: <b className="text-zinc-700 dark:text-zinc-200">{activeStage.menuLabel}</b>
                </span>
              </div>
              <h3 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
                {activeStage.title}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {activeStage.summary}
              </p>
            </div>

            <Link href={activeStage.menuPath} className="shrink-0">
              <Button className={`h-9 px-4 text-xs font-bold gap-1.5 cursor-pointer ${accent.button}`}>
                <span>해당 화면 바로가기</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          <div className="p-5 space-y-6">
            {/* 상태 흐름 바 (statusFlow) */}
            {activeStage.statusFlow && activeStage.statusFlow.length > 0 && (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/50 px-4 py-3 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-zinc-600 dark:text-zinc-300">
                  <GitBranch className={`h-3.5 w-3.5 ${accent.text}`} />
                  <span>이 단계의 진행 상태 변화 흐름</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeStage.statusFlow.map((stateLabel, i) => (
                    <React.Fragment key={i}>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          i === activeStage.statusFlow!.length - 1
                            ? accent.badge
                            : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200"
                        }`}
                      >
                        {stateLabel}
                      </span>
                      {i < activeStage.statusFlow!.length - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {/* 전/후 업무 연계 요약 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/40 p-3.5 flex items-start gap-2.5">
                <Inbox className="h-4 w-4 text-zinc-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                    이전 단계에서 넘어오는 내용
                  </div>
                  <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200 mt-0.5 leading-relaxed">
                    {activeStage.inputFromPrev}
                  </p>
                </div>
              </div>
              <div className={`rounded-xl border ${accent.border} ${accent.softBg} p-3.5 flex items-start gap-2.5`}>
                <Send className={`h-4 w-4 shrink-0 mt-0.5 ${accent.text}`} />
                <div>
                  <div className={`text-[11px] font-bold ${accent.text}`}>
                    완료 시 다음 단계 연동 결과
                  </div>
                  <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200 mt-0.5 leading-relaxed">
                    {activeStage.outputToNext}
                  </p>
                </div>
              </div>
            </div>

            {/* 실제 화면 스크린샷 갤러리 */}
            {shots.length > 0 && currentShot && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <ImageIcon className={`h-4 w-4 ${accent.text}`} />
                    <span>실제 시스템 화면 미리보기</span>
                    <span className="text-[11px] font-mono font-semibold text-zinc-400 ml-1">
                      ({safeShotIdx + 1} / {shots.length})
                    </span>
                  </h4>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>이미지를 클릭하면 큰 화면으로 확대해서 볼 수 있습니다</span>
                  </span>
                </div>

                {/* 여러 장일 경우 화면 전환 탭 */}
                {shots.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {shots.map((s, idx) => {
                      const isSel = idx === safeShotIdx;
                      return (
                        <button
                          key={s.src + idx}
                          type="button"
                          onClick={() => setActiveShotIdx(idx)}
                          className={`px-3 py-2 rounded-lg border text-xs font-extrabold transition-all cursor-pointer ${
                            isSel
                              ? accent.pillActive
                              : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                          }`}
                        >
                          화면 {idx + 1}. {s.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 메인 프리뷰 프레임 */}
                <div className={`rounded-2xl border-2 ${accent.border} bg-zinc-100/70 dark:bg-zinc-950 overflow-hidden shadow-sm`}>
                  <div className="relative group">
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(safeShotIdx)}
                      className="block w-full text-left cursor-zoom-in focus:outline-none"
                      title="클릭하여 크게 보기"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={currentShot.src}
                        alt={currentShot.label}
                        className="w-full max-h-[460px] object-contain bg-zinc-900/5 dark:bg-black/40 transition-transform duration-200"
                      />
                      <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900/85 text-white text-xs font-bold opacity-95 group-hover:opacity-100 shadow-md">
                        <ZoomIn className="h-3.5 w-3.5" />
                        <span>크게 보기</span>
                      </div>
                    </button>

                    {/* 좌/우 빠른 전환 화살표 */}
                    {shots.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveShotIdx((prev) => (prev - 1 + shots.length) % shots.length);
                          }}
                          aria-label="이전 화면"
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-zinc-900/75 hover:bg-zinc-900/95 text-white flex items-center justify-center shadow-lg transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveShotIdx((prev) => (prev + 1) % shots.length);
                          }}
                          aria-label="다음 화면"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-zinc-900/75 hover:bg-zinc-900/95 text-white flex items-center justify-center shadow-lg transition-colors cursor-pointer"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* 하단 화면 핵심 설명 스포트라이트 패널 */}
                  {(() => {
                    const currentShotActions = activeStage.actions.filter(
                      (a) => a.shotIndex === safeShotIdx
                    );
                    return (
                      <div className={`px-5 py-5 sm:px-6 sm:py-5 space-y-4 ${accent.spotlightBox}`}>
                        {/* 상단 배지 + 큰 화면 제목 */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-2 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-extrabold shadow-xs ${accent.stepActive}`}
                              >
                                <Monitor className="h-3.5 w-3.5" />
                                <span>현재 화면 설명</span>
                              </span>
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300">
                                화면 {safeShotIdx + 1} / {shots.length}
                              </span>
                            </div>

                            <h5 className="text-base sm:text-xl font-black text-zinc-900 dark:text-white tracking-tight leading-snug">
                              화면 {safeShotIdx + 1}. {currentShot.label}
                            </h5>
                          </div>

                          <button
                            type="button"
                            onClick={() => setLightboxIdx(safeShotIdx)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold shrink-0 self-start transition-colors cursor-pointer bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 ${accent.border} ${accent.text}`}
                          >
                            <ZoomIn className="h-3.5 w-3.5" />
                            <span>화면 크게 확대</span>
                          </button>
                        </div>

                        {/* 크고 선명한 핵심 설명 문구 */}
                        <p className="text-sm sm:text-base font-bold text-zinc-800 dark:text-zinc-100 leading-relaxed">
                          {currentShot.caption}
                        </p>

                        {/* 이 화면과 직접 연결된 핵심 작업 포인트 */}
                        {currentShotActions.length > 0 && (
                          <div className={`rounded-xl p-4 space-y-3 shadow-2xs ${accent.spotlightSubCard}`}>
                            <div className={`flex items-center gap-1.5 text-xs font-extrabold ${accent.text}`}>
                              <CheckCircle2 className="h-4 w-4 shrink-0" />
                              <span>이 화면에서 확인 · 실행할 핵심 포인트 ({currentShotActions.length})</span>
                            </div>
                            <div className="space-y-3 divide-y divide-zinc-100 dark:divide-zinc-800">
                              {currentShotActions.map((act, aIdx) => (
                                <div
                                  key={act.id}
                                  className={`space-y-1.5 ${aIdx > 0 ? "pt-3" : ""}`}
                                >
                                  <div className="flex items-start gap-2">
                                    <span
                                      className={`inline-flex items-center justify-center h-5 w-5 rounded-full text-[11px] font-black font-mono shrink-0 mt-0.5 border ${accent.badge}`}
                                    >
                                      {aIdx + 1}
                                    </span>
                                    <div className="space-y-1 min-w-0 flex-1">
                                      <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 leading-snug">
                                        {act.title}
                                      </div>
                                      <p className="text-xs sm:text-[13px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
                                        {act.detail}
                                      </p>
                                      {act.uiHint && (
                                        <div className="pt-0.5">
                                          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
                                            위치 · 버튼: {act.uiHint}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* Step-by-Step 따라하기 안내 */}
            <div className="space-y-2.5">
              <h4 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <ListChecks className={`h-4 w-4 ${accent.text}`} />
                <span>순서대로 따라하기</span>
              </h4>

              <div className="space-y-3">
                {activeStage.actions.map((act, idx) => {
                  const linkedShot =
                    act.shotIndex !== undefined ? shots[act.shotIndex] : undefined;
                  return (
                    <div
                      key={act.id}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex items-start gap-3"
                    >
                      <span
                        className={`inline-flex items-center justify-center h-6 w-6 rounded-full text-[11px] font-black font-mono shrink-0 mt-0.5 ${accent.badge} border`}
                      >
                        {idx + 1}
                      </span>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                            {act.title}
                          </div>
                          {linkedShot && act.shotIndex !== undefined && (
                            <button
                              type="button"
                              onClick={() => openShotInLightbox(act.shotIndex!)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${accent.badge} hover:opacity-90`}
                            >
                              <Eye className="h-3 w-3" />
                              <span>화면 {act.shotIndex + 1} 보기</span>
                            </button>
                          )}
                        </div>

                        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          {act.detail}
                        </p>

                        {/* 세부 실행 단계 (subSteps) */}
                        {act.subSteps && act.subSteps.length > 0 && (
                          <ul className="rounded-lg bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800 px-3.5 py-2.5 space-y-1.5">
                            {act.subSteps.map((sub, sIdx) => (
                              <li
                                key={sIdx}
                                className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed"
                              >
                                <span className={`font-bold mt-0.5 shrink-0 ${accent.text}`}>
                                  ▸
                                </span>
                                <span>{sub}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {act.uiHint && (
                          <div className="pt-0.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                              화면 경로 · 버튼: {act.uiHint}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 입력 항목 상세 설명표 (fieldGuide) */}
            {activeStage.fieldGuide && activeStage.fieldGuide.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <Table2 className={`h-4 w-4 ${accent.text}`} />
                  <span>주요 입력 항목 설명</span>
                </h4>
                <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-zinc-100/80 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 border-b border-zinc-200 dark:border-zinc-700">
                        <th className="py-2.5 px-3.5 font-bold whitespace-nowrap">항목명</th>
                        <th className="py-2.5 px-3 font-bold whitespace-nowrap text-center">구분</th>
                        <th className="py-2.5 px-3.5 font-bold whitespace-nowrap">입력 예시</th>
                        <th className="py-2.5 px-3.5 font-bold">입력 방법 및 설명</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 bg-white dark:bg-zinc-900">
                      {activeStage.fieldGuide.map((row, idx) => (
                        <tr key={idx} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40">
                          <td className="py-2.5 px-3.5 font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                            {row.field}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            {row.required ? (
                              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800">
                                필수
                              </span>
                            ) : (
                              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-zinc-100 text-zinc-600 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700">
                                선택
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3.5 whitespace-nowrap">
                            <span className="inline-block font-mono text-[11px] px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200">
                              {row.example}
                            </span>
                          </td>
                          <td className="py-2.5 px-3.5 text-zinc-600 dark:text-zinc-300 leading-relaxed">
                            {row.desc}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 실수하기 쉬운 주의사항 (warnings) */}
            {activeStage.warnings && activeStage.warnings.length > 0 && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/60 dark:bg-rose-950/20 p-4 space-y-2">
                <h4 className="text-xs font-extrabold text-rose-900 dark:text-rose-300 flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>처음 사용할 때 자주 실수하는 주의사항</span>
                </h4>
                <ul className="space-y-1.5">
                  {activeStage.warnings.map((w, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs text-rose-950/90 dark:text-rose-200 leading-relaxed"
                    >
                      <span className="font-bold text-rose-500 shrink-0 mt-0.5">•</span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 자주 묻는 질문 / 실무 팁 */}
            {activeStage.tips.length > 0 && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-2.5">
                <h4 className="text-xs font-extrabold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                  <HelpCircle className="h-4 w-4 text-amber-600" />
                  <span>자주 묻는 질문 & 실무 꿀팁</span>
                </h4>
                <div className="space-y-2">
                  {activeStage.tips.map((tip, i) => (
                    <div
                      key={i}
                      className="rounded-lg bg-white/85 dark:bg-zinc-900/60 border border-amber-200/70 dark:border-amber-900/50 p-3 space-y-1"
                    >
                      <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        Q. {tip.question}
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                        A. {tip.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 하단 이전 / 다음 단계 네비게이션 */}
          <div className="px-5 py-3.5 bg-zinc-50 dark:bg-zinc-950/60 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={activeIndex === 0}
              onClick={() => {
                if (activeIndex > 0) handleNavigateStage(stages[activeIndex - 1].id);
              }}
              className="h-8 text-xs gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>이전 단계</span>
            </Button>

            <span className="text-xs font-mono font-bold text-zinc-500">
              STEP {activeIndex + 1} / {stages.length}
            </span>

            <Button
              type="button"
              size="sm"
              disabled={activeIndex >= stages.length - 1}
              onClick={() => {
                if (activeIndex < stages.length - 1) {
                  handleNavigateStage(stages[activeIndex + 1].id);
                }
              }}
              className={`h-8 text-xs gap-1.5 cursor-pointer ${accent.button}`}
            >
              <span>다음 단계</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </section>
      </main>

      {/* 스크린샷 확대 라이트박스 모달 */}
      {lightboxIdx !== null && shots[lightboxIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl bg-zinc-900 border border-zinc-700 overflow-hidden shadow-2xl"
          >
            {/* 모달 상단바 */}
            <div className="px-4 py-3 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                  화면 {lightboxIdx + 1} / {shots.length} · {shots[lightboxIdx].label}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                className="h-8 w-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center justify-center cursor-pointer shrink-0"
                aria-label="닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 확대 이미지 */}
            <div className="relative flex-1 overflow-auto bg-black/60 flex items-center justify-center p-2 sm:p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={shots[lightboxIdx].src}
                alt={shots[lightboxIdx].label}
                className="max-w-full max-h-[72vh] object-contain rounded-lg"
              />

              {shots.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((prev) =>
                        prev === null ? 0 : (prev - 1 + shots.length) % shots.length
                      )
                    }
                    aria-label="이전 화면"
                    className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-zinc-900/80 hover:bg-zinc-800 text-white border border-zinc-700 flex items-center justify-center cursor-pointer shadow-lg"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((prev) =>
                        prev === null ? 0 : (prev + 1) % shots.length
                      )
                    }
                    aria-label="다음 화면"
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-zinc-900/80 hover:bg-zinc-800 text-white border border-zinc-700 flex items-center justify-center cursor-pointer shadow-lg"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {/* 하단 설명 및 썸네일 전환 */}
            <div className="px-5 py-4 bg-zinc-950 border-t-2 border-sky-500/60 space-y-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-sky-400">
                  <Monitor className="h-3.5 w-3.5" />
                  <span>현재 화면 설명</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-white leading-relaxed">
                  {shots[lightboxIdx].caption}
                </p>
              </div>
              {(() => {
                const modalActions = activeStage.actions.filter(
                  (a) => a.shotIndex === lightboxIdx
                );
                if (modalActions.length === 0) return null;
                return (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {modalActions.map((act, i) => (
                      <span
                        key={act.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-semibold text-zinc-100"
                      >
                        <span className="text-sky-400 font-black">{i + 1}.</span>
                        <span>{act.title}</span>
                      </span>
                    ))}
                  </div>
                );
              })()}
              {shots.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-zinc-800/80">
                  {shots.map((s, idx) => (
                    <button
                      key={s.src + idx}
                      type="button"
                      onClick={() => {
                        setLightboxIdx(idx);
                        setActiveShotIdx(idx);
                      }}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-bold border cursor-pointer transition-colors ${
                        idx === lightboxIdx
                          ? "bg-sky-600 border-sky-500 text-white"
                          : "bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {idx + 1}. {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function UserGuidePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-500">
          사용자 따라하기 가이드를 불러오는 중...
        </div>
      }
    >
      <GuidePageContent />
    </Suspense>
  );
}
