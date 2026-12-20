"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  ArrowRight,
  Building2,
  Clock,
  X,
  Check,
  Inbox,
  Search,
  RefreshCw,
  PanelRightOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthRole } from "@/lib/role-store";
import {
  useNotificationStore,
  filterNotificationsForAccount,
  AppNotification,
} from "@/lib/notification-store";

interface ToastEntry {
  notification: AppNotification;
  arrivedAt: number;
}

const TOAST_AUTO_DISMISS_MS = 8000;
const MAX_VISIBLE_TOASTS = 3;

export function NotificationCenter() {
  const router = useRouter();
  const { role, vendorName } = useAuthRole();
  const {
    notifications,
    isLoaded,
    isLoading,
    refreshFromDb,
    confirmNotification,
    confirmAllNotifications,
  } = useNotificationStore(role, vendorName);

  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"UNCONFIRMED" | "CONFIRMED">("UNCONFIRMED");
  const [searchQuery, setSearchQuery] = useState("");
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedAccountRef = useRef<string>("");
  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const hoveredToastIdRef = useRef<string | null>(null);

  useEffect(() => {
    setMounted(true);
    return () => {
      toastTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      toastTimersRef.current.clear();
    };
  }, []);

  // 현재 로그인된 계정에 수신된 알림 필터링
  const myNotifications = useMemo(
    () => filterNotificationsForAccount(notifications, role, vendorName),
    [notifications, role, vendorName]
  );

  const unconfirmedList = useMemo(
    () => myNotifications.filter((n) => !n.isConfirmed),
    [myNotifications]
  );
  const confirmedList = useMemo(
    () => myNotifications.filter((n) => n.isConfirmed),
    [myNotifications]
  );

  const currentDisplayList = useMemo(() => {
    const base = activeTab === "UNCONFIRMED" ? unconfirmedList : confirmedList;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (item) =>
        (item.menuName || "").toLowerCase().includes(q) ||
        (item.projectNo || "").toLowerCase().includes(q) ||
        (item.senderCompany || "").toLowerCase().includes(q) ||
        (item.content || "").toLowerCase().includes(q)
    );
  }, [activeTab, unconfirmedList, confirmedList, searchQuery]);

  // 토스트 닫기
  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.notification.id !== id));
  }, []);

  // 토스트 자동 닫힘 타이머 예약
  const scheduleDismiss = useCallback(
    (id: string, delayMs: number = TOAST_AUTO_DISMISS_MS) => {
      const existing = toastTimersRef.current.get(id);
      if (existing) window.clearTimeout(existing);
      const timer = window.setTimeout(() => {
        if (hoveredToastIdRef.current === id) {
          scheduleDismiss(id, 2500);
          return;
        }
        dismissToast(id);
      }, delayMs);
      toastTimersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  // 신규 도착 알림 감지 -> 화면 우측 하단 팝업 토스트 표시
  useEffect(() => {
    if (!isLoaded) return;
    const accountKey = `${role}:${vendorName || ""}`;

    // 계정 최초 진입/전환 시에는 기존 쌓여있는 알림을 일괄 팝업하지 않고 기준점만 기록
    if (initializedAccountRef.current !== accountKey) {
      initializedAccountRef.current = accountKey;
      seenIdsRef.current = new Set(myNotifications.map((n) => n.id));
      setToasts([]);
      return;
    }

    const newlyArrived: AppNotification[] = [];
    for (const item of myNotifications) {
      if (!seenIdsRef.current.has(item.id)) {
        seenIdsRef.current.add(item.id);
        if (!item.isConfirmed) {
          newlyArrived.push(item);
        }
      }
    }

    if (newlyArrived.length > 0) {
      setToasts((prev) => {
        const existingIds = new Set(prev.map((t) => t.notification.id));
        const additions: ToastEntry[] = newlyArrived
          .filter((n) => !existingIds.has(n.id))
          .map((notification) => ({ notification, arrivedAt: Date.now() }));
        if (additions.length === 0) return prev;
        const merged = [...additions, ...prev].slice(0, MAX_VISIBLE_TOASTS);
        additions.forEach((a) => scheduleDismiss(a.notification.id));
        return merged;
      });
    }
  }, [isLoaded, myNotifications, role, vendorName, scheduleDismiss]);

  // ESC 키로 우측 슬라이드 드로어 닫기
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // 알림 클릭 시 해당 메뉴로 이동
  const handleNavigateToMenu = (notification: AppNotification) => {
    dismissToast(notification.id);
    setIsOpen(false);
    router.push(notification.menuPath);
  };

  // 개별 알림 확인 처리
  const handleConfirm = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    dismissToast(id);
    confirmNotification(id);
  };

  // 전체 확인 처리
  const handleConfirmAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    setToasts([]);
    confirmAllNotifications(role, vendorName);
  };

  const getRoleDisplayName = () => {
    if (role === "MPSI") return "MPSI 본사 총괄";
    if (role === "VENDOR_MOLD") return `[금형협력] ${vendorName}`;
    if (role === "VENDOR_MASS") return `[양산협력] ${vendorName}`;
    return "시스템 관리국";
  };

  return (
    <div className="relative">
      {/* 상단 알림 트리거 버튼 */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-bold text-xs transition-all cursor-pointer border ${
          isOpen
            ? "bg-rose-600 text-white border-rose-600 shadow-sm"
            : unconfirmedList.length > 0
            ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700 hover:bg-rose-100 shadow-xs"
            : "bg-zinc-50 dark:bg-zinc-800/50 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100"
        }`}
        title={`업무 알림 (미확인: ${unconfirmedList.length}건)`}
      >
        <Bell
          className={`h-3.5 w-3.5 ${
            isOpen
              ? "text-white"
              : unconfirmedList.length > 0
              ? "text-rose-600 animate-bounce"
              : "text-zinc-400"
          }`}
        />
        <span className="font-semibold text-xs">알림</span>
        {unconfirmedList.length > 0 && (
          <span
            className={`px-1.5 py-0.2 rounded-full font-mono text-[10px] font-black shrink-0 ${
              isOpen ? "bg-white text-rose-600" : "bg-rose-600 text-white"
            }`}
          >
            {unconfirmedList.length}
          </span>
        )}
      </button>

      {/* Portal: (1) 화면 우측 슬라이드 드로어 + (2) 화면 우측 하단 실시간 알림 팝업 */}
      {mounted &&
        createPortal(
          <>
            {/* 1. 우측 슬라이드 알림 드로어 배경 오버레이 */}
            <div
              onClick={() => setIsOpen(false)}
              aria-hidden={!isOpen}
              className={`fixed inset-0 z-[65] bg-slate-950/25 backdrop-blur-[1px] transition-opacity duration-300 ${
                isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
              }`}
            />

            {/* 2. 화면 오른쪽 풀 높이 슬라이드 패널 (스샷2 레이아웃 스타일) */}
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="업무 메모 알림 센터"
              className={`fixed top-0 right-0 bottom-0 z-[70] w-full sm:w-[440px] md:w-[470px] bg-white dark:bg-zinc-950 border-l border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
                isOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
              }`}
            >
              {/* 상단 헤더 (스샷2처럼 깔끔한 라이트 헤더 + 상단 배지 + 우측 닫기 버튼) */}
              <div className="px-5 pt-4 pb-3.5 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shrink-0 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                      <Bell className="h-3 w-3" />
                      <span>업무 알림 센터</span>
                    </span>
                    {unconfirmedList.length > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                        <span>미확인 {unconfirmedList.length}건</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>모두 확인됨</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => refreshFromDb()}
                      title="최신 알림 새로고침"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin text-sky-600" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      aria-label="알림 패널 닫기"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-zinc-100 tracking-tight">
                    업무 메모 알림 센터
                  </h4>
                  <div className="text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      수신 계정: <b className="text-slate-700 dark:text-zinc-200">{getRoleDisplayName()}</b>
                    </span>
                  </div>
                </div>

                {/* 탭 + 검색 입력란 */}
                <div className="flex flex-col gap-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => setActiveTab("UNCONFIRMED")}
                        className={`px-3 py-1 rounded-md font-bold text-xs transition-all cursor-pointer ${
                          activeTab === "UNCONFIRMED"
                            ? "bg-white dark:bg-zinc-800 text-rose-600 dark:text-rose-400 shadow-xs"
                            : "text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200"
                        }`}
                      >
                        미확인 알림 ({unconfirmedList.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("CONFIRMED")}
                        className={`px-3 py-1 rounded-md font-bold text-xs transition-all cursor-pointer ${
                          activeTab === "CONFIRMED"
                            ? "bg-white dark:bg-zinc-800 text-emerald-700 dark:text-emerald-400 shadow-xs"
                            : "text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200"
                        }`}
                      >
                        확인 완료 ({confirmedList.length})
                      </button>
                    </div>

                    {activeTab === "UNCONFIRMED" && unconfirmedList.length > 0 && (
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={handleConfirmAll}
                        className="h-7 px-2.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 dark:hover:bg-zinc-800 gap-1 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        전체 확인
                      </Button>
                    )}
                  </div>

                  {/* 알림 내 빠른 검색 */}
                  <div className="relative flex items-center">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="프로젝트번호, 보낸회사, 내용 검색..."
                      className="w-full h-8 pl-8 pr-7 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-900 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-all"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                        aria-label="검색 지우기"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 중앙 스크롤 목록 영역 */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 dark:bg-zinc-950">
                {currentDisplayList.length === 0 ? (
                  <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center gap-2.5 text-slate-400">
                    <div className="h-12 w-12 rounded-2xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
                      <Inbox className="h-6 w-6 text-slate-300 dark:text-zinc-600" />
                    </div>
                    <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">
                      {searchQuery.trim()
                        ? `"${searchQuery}" 검색 결과가 없습니다.`
                        : activeTab === "UNCONFIRMED"
                        ? "미확인 업무 알림이 없습니다."
                        : "확인 완료된 알림 내역이 없습니다."}
                    </p>
                    <span className="text-[11px] text-slate-400">
                      {activeTab === "UNCONFIRMED"
                        ? "새로운 업무 알림이 도착하면 우측 하단 팝업과 이곳에 실시간 표시됩니다."
                        : "확인한 알림은 이력으로 보관됩니다."}
                    </span>
                  </div>
                ) : (
                  currentDisplayList.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3.5 rounded-xl border transition-all flex flex-col gap-2.5 shadow-2xs ${
                        !item.isConfirmed
                          ? "bg-white dark:bg-zinc-900 border-rose-200/90 dark:border-rose-900/60 hover:border-rose-400 hover:shadow-sm"
                          : "bg-white/70 dark:bg-zinc-900/50 border-slate-200 dark:border-zinc-800 opacity-85"
                      }`}
                    >
                      {/* 카드 상단: 메뉴명 + 프로젝트번호 + 상태 + 일시 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10.5px] font-bold">
                              {item.menuName}
                            </span>
                            {item.projectNo && (
                              <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-[10.5px] font-mono font-bold">
                                {item.projectNo}
                              </span>
                            )}
                            {!item.isConfirmed ? (
                              <span className="px-1.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 text-[9.5px] font-bold">
                                미확인
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-bold">
                                확인완료
                              </span>
                            )}
                          </div>

                          <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 flex items-center gap-1">
                            <span className="text-slate-400 text-[10.5px]">보낸회사:</span>
                            <b className="text-slate-900 dark:text-white font-bold">
                              {item.senderCompany}
                            </b>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-[10.5px] font-mono text-slate-400 shrink-0">
                          <Clock className="h-3 w-3" />
                          <span>{item.createdAt}</span>
                        </div>
                      </div>

                      {/* 본문 내용 */}
                      <div className="bg-slate-50 dark:bg-zinc-800/80 p-3 rounded-lg border border-slate-200/80 dark:border-zinc-700/80 text-xs text-slate-800 dark:text-zinc-200 leading-relaxed whitespace-pre-line">
                        {item.content}
                      </div>

                      {/* 하단 액션 바 */}
                      <div className="flex items-center justify-between pt-1.5 gap-2 border-t border-slate-100 dark:border-zinc-800">
                        <button
                          type="button"
                          onClick={() => handleNavigateToMenu(item)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                        >
                          <span>해당 메뉴로 이동</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>

                        {!item.isConfirmed ? (
                          <Button
                            size="xs"
                            onClick={(e) => handleConfirm(e, item.id)}
                            className="h-7 px-3 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1 cursor-pointer shadow-2xs"
                            title="알림 확인 (확인을 누르면 미확인 목록에서 제외됩니다)"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>알림 확인</span>
                          </Button>
                        ) : (
                          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            확인 완료됨
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* 하단 고정 푸터 (스샷2 하단 액션 바 스타일) */}
              <div className="px-5 py-3 bg-white dark:bg-zinc-950 border-t border-slate-200 dark:border-zinc-800 shrink-0 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  * <b>[알림 확인]</b> 전까지 미확인 목록에 유지됩니다.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {activeTab === "UNCONFIRMED" && unconfirmedList.length > 0 && (
                    <Button
                      size="sm"
                      onClick={handleConfirmAll}
                      className="h-8 px-3 text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white gap-1 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>모두 확인</span>
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsOpen(false)}
                    className="h-8 px-3.5 text-xs font-bold cursor-pointer"
                  >
                    닫기
                  </Button>
                </div>
              </div>
            </aside>

            {/* 3. 신규 알림 도착 시 화면 우측 하단 실시간 팝업(토스트) 스택 */}
            {toasts.length > 0 && (
              <div
                aria-live="polite"
                className="fixed bottom-20 right-5 z-[60] flex flex-col gap-2.5 w-[350px] sm:w-[390px] max-w-[calc(100vw-2rem)] pointer-events-none"
              >
                {toasts.map(({ notification: item }) => (
                  <div
                    key={item.id}
                    onMouseEnter={() => {
                      hoveredToastIdRef.current = item.id;
                    }}
                    onMouseLeave={() => {
                      if (hoveredToastIdRef.current === item.id) {
                        hoveredToastIdRef.current = null;
                      }
                      scheduleDismiss(item.id, 3500);
                    }}
                    className="pointer-events-auto rounded-xl border border-rose-200 dark:border-rose-800/80 border-l-4 border-l-rose-500 bg-white/98 dark:bg-zinc-900/98 backdrop-blur-md shadow-2xl overflow-hidden animate-in fade-in slide-in-from-right-8 duration-300"
                  >
                    {/* 토스트 상단 */}
                    <div className="px-3.5 pt-3 pb-2 flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-7 w-7 rounded-lg bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                          <Bell className="h-3.5 w-3.5 animate-bounce" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-extrabold text-rose-600 dark:text-rose-400">
                              새 업무 알림
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10px] font-bold truncate max-w-[160px]">
                              {item.menuName}
                            </span>
                            {item.projectNo && (
                              <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-[10px] font-mono font-bold">
                                {item.projectNo}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
                            보낸회사: <b className="text-slate-800 dark:text-zinc-100">{item.senderCompany}</b>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => dismissToast(item.id)}
                        aria-label="팝업 닫기"
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer shrink-0"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* 토스트 내용 */}
                    <div
                      onClick={() => handleNavigateToMenu(item)}
                      className="px-3.5 pb-2.5 cursor-pointer group"
                    >
                      <p className="text-xs text-slate-700 dark:text-zinc-200 leading-relaxed line-clamp-3 bg-slate-50 dark:bg-zinc-800/70 rounded-lg px-2.5 py-2 border border-slate-200/70 dark:border-zinc-700/70 group-hover:border-sky-300 transition-colors">
                        {item.content}
                      </p>
                    </div>

                    {/* 토스트 하단 액션 */}
                    <div className="px-3.5 py-2 bg-slate-50/90 dark:bg-zinc-950/60 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleNavigateToMenu(item)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        <span>해당 메뉴 이동</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            dismissToast(item.id);
                            setIsOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[10.5px] font-bold text-slate-600 dark:text-zinc-200 hover:bg-slate-100 cursor-pointer"
                        >
                          <PanelRightOpen className="h-3 w-3" />
                          <span>전체보기</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleConfirm(e, item.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                          <span>확인</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>,
          document.body
        )}
    </div>
  );
}
