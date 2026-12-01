"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Search,
  RefreshCw,
  Download,
  Eye,
  X,
  CheckCircle2,
  Clock,
  ArrowRight,
  Building2,
  ShieldAlert,
  Loader2,
  Inbox,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateRangeFilter, DatePresetType } from "@/components/common/date-range-filter";
import { useAuthRole, getHomePathForRole } from "@/lib/role-store";
import { usePermissionStore, getScreenPermission } from "@/lib/permission-store";

interface NotificationLogItem {
  id: string;
  menuName: string;
  menuPath: string;
  senderCompany: string;
  content: string;
  projectNo?: string;
  targetRole: string;
  targetVendorName?: string;
  createdAt: string;
  createdAtFull?: string;
  isConfirmed: boolean;
  confirmedAt?: string;
  confirmedAtFull?: string;
}

interface PaginationInfo {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

interface SummaryInfo {
  total: number;
  unconfirmed: number;
  confirmed: number;
}

function getTargetRoleLabel(targetRole: string): string {
  switch (targetRole) {
    case "MPSI":
      return "MPSI 본사";
    case "VENDOR_MOLD":
      return "금형 협력사";
    case "VENDOR_MASS":
      return "양산 협력사";
    case "ADMIN":
      return "시스템관리자";
    case "ALL":
      return "전체 계정";
    default:
      return targetRole || "-";
  }
}

function getTargetRoleBadgeClass(targetRole: string): string {
  switch (targetRole) {
    case "MPSI":
      return "bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-950 dark:text-sky-300";
    case "VENDOR_MOLD":
      return "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950 dark:text-purple-300";
    case "VENDOR_MASS":
      return "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300";
    case "ADMIN":
      return "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300";
    default:
      return "bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300";
  }
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

export default function ProjectNotificationLogPage() {
  const router = useRouter();
  const { role, vendorName } = useAuthRole();
  const { menuPermissions } = usePermissionStore();
  const perm = getScreenPermission("C011000", role, menuPermissions);
  const isAdmin = role === "ADMIN";

  const [logs, setLogs] = useState<NotificationLogItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  // 필터 상태
  const [filterDateFrom, setFilterDateFrom] = useState<string>("");
  const [filterDateTo, setFilterDateTo] = useState<string>("");
  const [selectedDatePreset, setSelectedDatePreset] = useState<DatePresetType>("all");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [filterTargetRole, setFilterTargetRole] = useState<string>("ALL");
  const [filterSenderCompany, setFilterSenderCompany] = useState<string>("");
  const [filterProjectNo, setFilterProjectNo] = useState<string>("");
  const [filterKeyword, setFilterKeyword] = useState<string>("");

  // 페이지네이션 & 요약 상태
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    pageSize: 50,
    total: 0,
    totalPages: 1,
  });
  const [summary, setSummary] = useState<SummaryInfo>({
    total: 0,
    unconfirmed: 0,
    confirmed: 0,
  });

  // 상세 보기 모달
  const [selectedLog, setSelectedLog] = useState<NotificationLogItem | null>(null);

  const getCurrentAccountDisplay = () => {
    if (role === "ADMIN") return "시스템 최고관리자 (전체)";
    if (role === "MPSI") return "MPSI 본사 총괄";
    if (role === "VENDOR_MOLD") return `[금형협력] ${vendorName}`;
    if (role === "VENDOR_MASS") return `[양산협력] ${vendorName}`;
    return role;
  };

  const buildFilterQueryParams = useCallback(
    (targetPage: number, targetPageSize: number, exportAll = false) => {
      const params = new URLSearchParams();
      params.set("role", role);
      if (vendorName) params.set("vendorName", vendorName);

      if (filterDateFrom) params.set("dateFrom", filterDateFrom);
      if (filterDateTo) params.set("dateTo", filterDateTo);
      if (filterStatus && filterStatus !== "ALL") params.set("status", filterStatus);
      if (isAdmin && filterTargetRole && filterTargetRole !== "ALL") {
        params.set("targetRole", filterTargetRole);
      }
      if (filterSenderCompany.trim()) params.set("senderCompany", filterSenderCompany.trim());
      if (filterProjectNo.trim()) params.set("projectNo", filterProjectNo.trim());
      if (filterKeyword.trim()) params.set("keyword", filterKeyword.trim());
      if (exportAll) {
        params.set("exportAll", "true");
      } else {
        params.set("page", String(targetPage));
        params.set("pageSize", String(targetPageSize));
      }
      return params;
    },
    [
      role,
      vendorName,
      isAdmin,
      filterDateFrom,
      filterDateTo,
      filterStatus,
      filterTargetRole,
      filterSenderCompany,
      filterProjectNo,
      filterKeyword,
    ]
  );

  const fetchLogs = useCallback(
    async (targetPage = page, targetPageSize = pageSize) => {
      setIsLoading(true);
      setErrorMessage("");
      try {
        const params = buildFilterQueryParams(targetPage, targetPageSize, false);
        const res = await fetch(`/api/v1/project/notification-logs?${params.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setLogs(json.data);
          if (json.pagination) setPagination(json.pagination);
          if (json.summary) setSummary(json.summary);
        } else {
          setErrorMessage(json.error || "알람로그 조회에 실패했습니다.");
        }
      } catch (err) {
        console.error("알람로그 조회 오류:", err);
        setErrorMessage("서버 통신 중 오류가 발생했습니다.");
      } finally {
        setIsLoading(false);
      }
    },
    [buildFilterQueryParams, page, pageSize]
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        void fetchLogs(page, pageSize);
      }
    });
    return () => {
      active = false;
    };
  }, [fetchLogs, page, pageSize]);

  // 실시간 알림 동기화 이벤트 수신 시 목록 갱신
  useEffect(() => {
    const handleSync = () => {
      void fetchLogs(page, pageSize);
    };
    window.addEventListener("mpsi_notification_sync", handleSync);
    return () => {
      window.removeEventListener("mpsi_notification_sync", handleSync);
    };
  }, [fetchLogs, page, pageSize]);

  const handleSearch = () => {
    if (page !== 1) {
      setPage(1);
    } else {
      void fetchLogs(1, pageSize);
    }
  };

  const handleReset = () => {
    setFilterDateFrom("");
    setFilterDateTo("");
    setSelectedDatePreset("all");
    setFilterStatus("ALL");
    setFilterTargetRole("ALL");
    setFilterSenderCompany("");
    setFilterProjectNo("");
    setFilterKeyword("");
    setPage(1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const params = buildFilterQueryParams(1, pageSize, true);
      const res = await fetch(`/api/v1/project/notification-logs?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!json.success || !Array.isArray(json.data)) {
        alert("CSV 내보내기 데이터를 불러오지 못했습니다.");
        return;
      }

      const headers = [
        "알람ID",
        "발송일시",
        "확인상태",
        "확인일시",
        "메뉴명",
        "프로젝트",
        "보낸회사",
        "수신계정",
        "수신업체",
        "알람내용",
        "이동경로",
      ];
      const rows = (json.data as NotificationLogItem[]).map((item) => [
        item.id,
        item.createdAtFull || item.createdAt,
        item.isConfirmed ? "확인완료" : "미확인",
        item.confirmedAtFull || "",
        item.menuName,
        item.projectNo || "",
        item.senderCompany,
        getTargetRoleLabel(item.targetRole),
        item.targetVendorName || "",
        item.content,
        item.menuPath,
      ]);

      const csvContent =
        "\uFEFF" +
        [headers.map(escapeCsvCell).join(","), ...rows.map((r) => r.map(escapeCsvCell).join(","))].join("\r\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const today = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `알람로그_${today}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("CSV 내보내기 실패:", err);
      alert("CSV 파일 생성 중 오류가 발생했습니다.");
    } finally {
      setIsExporting(false);
    }
  };

  if (!perm.canRead) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[460px] gap-4 bg-white dark:bg-zinc-900 border rounded-lg p-8 text-center shadow-xs my-6">
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 rounded-full text-rose-600">
          <ShieldAlert className="h-12 w-12" />
        </div>
        <div className="flex flex-col gap-1.5 max-w-md">
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            화면 접근 권한이 없습니다
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            현재 로그인된 권한 <b>[{role}]</b>은(는) <b>알람로그 (C011000)</b> 화면의 조회 권한이 비활성화되어 있습니다. 권한 설정은 시스템 관리자(ADMIN)를 통해 [시스템관리 &gt; 권한관리]에서 변경할 수 있습니다.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => router.push(getHomePathForRole(role))} className="text-xs">
          내 프로젝트 관리로 이동
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 text-xs">
      {/* 1. 상단 검색 필터 */}
      <div className="bg-white dark:bg-zinc-900 border rounded-md p-3 shadow-xs flex flex-col gap-2">
        <div className="pb-2 border-b border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <DateRangeFilter
            label="조회 기간 (발송일)"
            startDate={filterDateFrom}
            endDate={filterDateTo}
            onChange={(start, end, preset) => {
              setFilterDateFrom(start);
              setFilterDateTo(end);
              if (preset) setSelectedDatePreset(preset);
              setPage(1);
            }}
            selectedPreset={selectedDatePreset}
            onPresetChange={setSelectedDatePreset}
          />

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-[11px]">
            <Building2 className="h-3.5 w-3.5 text-sky-600" />
            <span className="text-zinc-500 dark:text-zinc-400">조회 권한:</span>
            <b className="text-zinc-900 dark:text-zinc-100">{getCurrentAccountDisplay()}</b>
          </div>
        </div>

        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAdmin ? "md:grid-cols-6" : "md:grid-cols-5"} gap-3`}>
          <div className="flex flex-col gap-1">
            <span className="text-zinc-600 dark:text-zinc-400 font-medium">확인 상태</span>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="h-7 rounded-md border bg-transparent px-2 text-xs font-bold"
            >
              <option value="ALL">전체 상태</option>
              <option value="UNCONFIRMED">미확인</option>
              <option value="CONFIRMED">확인 완료</option>
            </select>
          </div>

          {isAdmin && (
            <div className="flex flex-col gap-1">
              <span className="text-zinc-600 dark:text-zinc-400 font-medium">수신 계정</span>
              <select
                value={filterTargetRole}
                onChange={(e) => {
                  setFilterTargetRole(e.target.value);
                  setPage(1);
                }}
                className="h-7 rounded-md border bg-transparent px-2 text-xs font-bold"
              >
                <option value="ALL">전체 계정</option>
                <option value="MPSI">MPSI 본사</option>
                <option value="VENDOR_MOLD">금형 협력사</option>
                <option value="VENDOR_MASS">양산 협력사</option>
                <option value="ADMIN">시스템관리자</option>
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <span className="text-zinc-600 dark:text-zinc-400 font-medium">보낸회사</span>
            <Input
              value={filterSenderCompany}
              onChange={(e) => setFilterSenderCompany(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="MPSI, 우성정공, 뉴몰드"
              className="h-7 text-xs"
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-zinc-600 dark:text-zinc-400 font-medium">프로젝트 번호</span>
            <Input
              value={filterProjectNo}
              onChange={(e) => setFilterProjectNo(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="MI26005P0 등"
              className="h-7 text-xs font-mono"
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-zinc-600 dark:text-zinc-400 font-medium">내용/메뉴 통합검색</span>
            <Input
              value={filterKeyword}
              onChange={(e) => setFilterKeyword(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="알람 내용, 메뉴명, 업체명"
              className="h-7 text-xs"
            />
          </div>

          <div className="flex items-end gap-1.5">
            <Button
              onClick={handleSearch}
              className="h-7 px-3 bg-sky-600 hover:bg-sky-700 text-white gap-1 text-xs flex-1 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              검색
            </Button>
            <Button
              onClick={handleReset}
              variant="outline"
              className="h-7 px-3 gap-1 text-xs text-zinc-600 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              초기화
            </Button>
          </div>
        </div>
      </div>

      {/* 2. 메인 알람로그 테이블 */}
      <div className="bg-white dark:bg-zinc-900 border rounded-md shadow-xs overflow-hidden flex flex-col min-h-[520px]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-800/50 border-b">
          <div className="flex flex-wrap items-center gap-2 font-bold text-zinc-800 dark:text-zinc-100">
            <Bell className="h-4 w-4 text-sky-600" />
            <span>프로젝트 관리 - 알람로그 통합 이력 조회</span>
            <div className="flex items-center gap-1.5 ml-1 font-normal text-[11px]">
              <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                전체 <b className="font-mono text-sky-600">{summary.total.toLocaleString()}</b>건
              </span>
              <span className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                미확인 <b className="font-mono">{summary.unconfirmed.toLocaleString()}</b>건
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                확인완료 <b className="font-mono">{summary.confirmed.toLocaleString()}</b>건
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-7 rounded border bg-white dark:bg-zinc-900 px-2 text-xs text-zinc-700 dark:text-zinc-300"
              title="페이지당 표시 건수"
            >
              <option value={30}>30건씩 보기</option>
              <option value={50}>50건씩 보기</option>
              <option value={100}>100건씩 보기</option>
            </select>

            <Button
              onClick={() => fetchLogs(page, pageSize)}
              variant="outline"
              size="xs"
              className="h-7 px-2.5 gap-1 text-xs text-zinc-600 cursor-pointer"
              disabled={isLoading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              새로고침
            </Button>

            <Button
              onClick={handleExportCsv}
              variant="outline"
              size="xs"
              className="h-7 px-2.5 gap-1 text-xs text-zinc-600 cursor-pointer"
              disabled={isExporting || summary.total === 0}
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              CSV 다운로드
            </Button>
          </div>
        </div>

        {errorMessage && (
          <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/30 border-b border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
            {errorMessage}
          </div>
        )}

        <div className="overflow-x-auto overflow-y-auto flex-1">
          <table className="w-full border-collapse text-left border-spacing-0 whitespace-nowrap">
            <thead className="sticky top-0 bg-[#2d3748] text-white text-[11px] z-10">
              <tr>
                <th className="p-1.5 w-12 text-center border-r border-slate-600">No</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[140px]">발송일시</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[75px] text-center">상태</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[160px]">메뉴명</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[105px] font-mono text-amber-300">프로젝트</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[110px]">보낸회사</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[150px]">수신계정 / 업체</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[320px]">알람 내용</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[140px]">확인일시</th>
                <th className="p-1.5 min-w-[90px] text-center">상세 / 이동</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px]">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-zinc-400">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
                      <span>DB에서 알람로그를 불러오는 중입니다...</span>
                    </div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-zinc-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Inbox className="h-8 w-8 text-zinc-300" />
                      <span>현재 권한에 해당하는 알람로그가 없습니다.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                logs.map((row, idx) => {
                  const rowNo = (pagination.page - 1) * pagination.pageSize + idx + 1;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedLog(row)}
                      className="hover:bg-sky-50/70 dark:hover:bg-zinc-800/60 transition-colors odd:bg-white even:bg-zinc-50/40 dark:odd:bg-zinc-900 dark:even:bg-zinc-900/50 cursor-pointer"
                    >
                      <td className="p-1.5 text-center font-mono text-zinc-400 border-r">{rowNo}</td>

                      <td className="p-1.5 border-r font-mono text-zinc-600 dark:text-zinc-300">
                        {row.createdAtFull || row.createdAt}
                      </td>

                      <td className="p-1.5 border-r text-center">
                        {row.isConfirmed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300">
                            확인완료
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 dark:bg-rose-950 dark:text-rose-300">
                            미확인
                          </span>
                        )}
                      </td>

                      <td className="p-1.5 border-r">
                        <span className="inline-block px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10px] font-bold">
                          {row.menuName}
                        </span>
                      </td>

                      <td className="p-1.5 border-r font-mono font-bold text-sky-700 dark:text-sky-400">
                        {row.projectNo || "-"}
                      </td>

                      <td className="p-1.5 border-r font-semibold text-zinc-900 dark:text-zinc-100">
                        {row.senderCompany}
                      </td>

                      <td className="p-1.5 border-r">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold border ${getTargetRoleBadgeClass(row.targetRole)}`}
                          >
                            {getTargetRoleLabel(row.targetRole)}
                          </span>
                          {row.targetVendorName && (
                            <span className="font-medium text-zinc-700 dark:text-zinc-300">
                              {row.targetVendorName}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-1.5 border-r max-w-[360px] truncate" title={row.content}>
                        {row.content}
                      </td>

                      <td className="p-1.5 border-r font-mono text-zinc-500 dark:text-zinc-400">
                        {row.confirmedAtFull || "-"}
                      </td>

                      <td className="p-1.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            onClick={() => setSelectedLog(row)}
                            size="xs"
                            variant="outline"
                            className="h-6 px-1.5 text-[10px] text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                            title="상세 보기"
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                          <Button
                            onClick={() => router.push(row.menuPath)}
                            size="xs"
                            variant="outline"
                            className="h-6 px-1.5 text-[10px] text-sky-600 hover:bg-sky-50 border-sky-200 cursor-pointer"
                            title="해당 메뉴로 이동"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 3. 하단 페이지네이션 */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-800/40 border-t text-[11px] text-zinc-600 dark:text-zinc-400">
          <div>
            총 <b className="font-mono text-zinc-900 dark:text-zinc-100">{pagination.total.toLocaleString()}</b>건 중{" "}
            {pagination.total === 0 ? (
              "0건"
            ) : (
              <span className="font-mono">
                {(pagination.page - 1) * pagination.pageSize + 1} ~{" "}
                {Math.min(pagination.page * pagination.pageSize, pagination.total)}
              </span>
            )}
            건 표시
          </div>

          <div className="flex items-center gap-1">
            <Button
              size="xs"
              variant="outline"
              disabled={pagination.page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-6 px-2 text-[11px] cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              이전
            </Button>

            <span className="px-2 font-mono font-bold text-zinc-800 dark:text-zinc-200">
              {pagination.page} / {pagination.totalPages}
            </span>

            <Button
              size="xs"
              variant="outline"
              disabled={pagination.page >= pagination.totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              className="h-6 px-2 text-[11px] cursor-pointer"
            >
              다음
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* 4. 알람로그 상세 모달 */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-sky-400" />
                <h3 className="font-bold text-sm">알람로그 상세 정보</h3>
                {selectedLog.isConfirmed ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                    확인완료
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                    미확인
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-lg border border-zinc-200 dark:border-zinc-700">
                <div>
                  <div className="text-[10px] text-zinc-500">알람 ID</div>
                  <div className="font-mono font-bold text-zinc-800 dark:text-zinc-200 break-all">
                    {selectedLog.id}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">관련 프로젝트</div>
                  <div className="font-mono font-bold text-sky-700 dark:text-sky-400">
                    {selectedLog.projectNo || "-"}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">보낸회사</div>
                  <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1">
                    <Building2 className="h-3 w-3 text-zinc-400" />
                    {selectedLog.senderCompany}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">수신 대상</div>
                  <div className="font-bold text-zinc-900 dark:text-zinc-100">
                    {getTargetRoleLabel(selectedLog.targetRole)}
                    {selectedLog.targetVendorName ? ` (${selectedLog.targetVendorName})` : ""}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">발송일시</div>
                  <div className="font-mono text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                    <Clock className="h-3 w-3 text-zinc-400" />
                    {selectedLog.createdAtFull || selectedLog.createdAt}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">확인일시</div>
                  <div className="font-mono text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                    {selectedLog.confirmedAtFull || "미확인"}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                  연결 메뉴 및 경로
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
                  <span className="font-bold text-blue-700 dark:text-blue-400">{selectedLog.menuName}</span>
                  <span className="font-mono text-[10px] text-zinc-400">{selectedLog.menuPath}</span>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                  알람 본문 내용
                </div>
                <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800/70 text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap">
                  {selectedLog.content}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-4 py-3 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-200 dark:border-zinc-700">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedLog(null)}
                className="h-8 text-xs cursor-pointer"
              >
                닫기
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  const path = selectedLog.menuPath;
                  setSelectedLog(null);
                  router.push(path);
                }}
                className="h-8 text-xs bg-sky-600 hover:bg-sky-700 text-white gap-1 cursor-pointer"
              >
                <span>해당 메뉴로 이동</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
