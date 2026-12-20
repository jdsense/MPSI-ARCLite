"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Search, RefreshCw, Plus, Eye, 
  CheckCircle2, AlertCircle, 
  Building2, Send, Download, X, Upload,
  Paperclip, FileSpreadsheet, Trash2,
  Calendar, Package, Sparkles,
  ArrowRight, ArrowUpRight, Check, User, Clock,
  DollarSign, FileText, Phone, Mail, Edit3, MessageSquare,
  Layers, ExternalLink, Wrench, Factory, ClipboardCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DateRangeFilter, isWithinDateRange, DatePresetType } from "@/components/common/date-range-filter";
import { useProjectMaster, deriveQuoteNoFromProjectNo } from "@/lib/project-store";
import { useDbVendors } from "@/hooks/use-db-vendors";
import { sendAppNotification } from "@/lib/notification-store";

// 1. 원청사 견적 진행 상태
export type PrimeQuotationStatus = 
  | "견적요청접수"
  | "외주사전검토중"
  | "견적서작성중"
  | "고객사제출완료"
  | "원청사협의중"
  | "고객 답변 대기"
  | "수주확정"
  | "프로젝트 승격"
  | "실주/미체결";

// 1-2. 외주 사전 견적 검토 (우성/뉴몰드 선의뢰 -> 원청사 제출 -> 수주 후 외주 결정) 정보
export interface PreOutsourceReviewSpecFile {
  id: string;
  fileName: string;
  fileSize: string;
  uploadedAt: string;
  fileUrl?: string;
  downloadUrl?: string;
}

export interface PreOutsourceReviewInfo {
  moldVendors: string[];                      // 사전 검토 의뢰 금형 외주처 (예: ["우성정공(주)"])
  massVendors: string[];                      // 사전 검토 의뢰 양산 외주처 (예: ["(주)뉴몰드"])
  moldEstimateNo?: string;                    // 연동된 MpsiMoldQuotation QuotationID
  massEstimateNo?: string;                    // 연동된 MpsiMassQuotation MassQuotationID
  requestedAt: string;                        // 사전 검토 의뢰일
  reviewMemo?: string;                        // 외주처 전달 기술/검토 요청사항
  specFiles?: PreOutsourceReviewSpecFile[];   // 사전 검토용 기술/도면 첨부파일
  decidedMoldVendor?: string;                 // 수주 후 최종 결정된 금형 외주처
  decidedMassVendor?: string;                 // 수주 후 최종 결정된 양산 외주처
  decidedAt?: string;                         // 외주 결정 일시
  decisionStatus?: "검토의뢰중" | "고객사검토중" | "외주결정완료";
}

// 2. 패밀리 금형(Family Mold, LH/RH) 등 복수 부품 단가 인터페이스
export interface QuotationPartPriceItem {
  id: string;
  side: "LH" | "RH" | "공용" | "기타"; // 구분
  partName: string;                   // 품목명 (예: Front Door Upper LH)
  partNo?: string;                     // 품번 (예: 82301-NT500)
  unitPriceWon: number;                // 개당 사출 단가 (원)
}

// 3. 견적제출파일 다중 업로드 및 버전/네고 이력 인터페이스
export interface QuotationFileHistoryItem {
  id: string;
  version: number;             // Rev 1, Rev 2 ...
  label: string;               // "최초 제출 견적" | "구매팀 네고 최종 견적" | "설변 반영 견적" 등
  fileName: string;
  fileSize: string;
  uploadedAt: string;          // 등록일시 (YYYY-MM-DD)
  author: string;              // 등록자
  changeReason?: string;       // 파일 교체/수정 사유 (예: "원청 구매팀 CR 2.5% 네고 합의 반영")
  fileUrl?: string;            // 서버 저장 파일 URL (예: /uploads/...)
  downloadUrl?: string;        // 다운로드 전용 스트리밍 API URL
}

// 4. 협의 및 검토 메모 인터페이스 (MPSI 내부 및 고객사 협의 기록)
export interface QuotationMemoItem {
  id: string;
  author: string;          // 작성회사 (예: "MPSI")
  content: string;         // 메모 내용
  createdAt: string;       // 작성일시
}

// 5. 원청사 견적 데이터 인터페이스
export interface PrimeQuotationItem {
  id: number;
  quotationNo: string;        // 견적번호 (프로젝트 관리번호와 1:1 동일, 예: Q26001-01)
  officialProjectNo?: string; // 수주 확정 시 승격된 정식 프로젝트 관리번호 (예: MI26001P0)
  customerName: string;       // 원청사(고객사명)
  customerDept: string;       // 원청사 담당부서 (예: 구매관리부, 의장설계팀)
  customerManager: string;    // 원청사 담당자명
  customerContact: string;    // 원청사 연락처
  customerEmail: string;      // 원청사 이메일
  
  projectNo: string;          // MPSI 관리번호 (견적 단계에서는 quotationNo와 동일)
  projectName: string;        // 차종 / 프로젝트명
  productName: string;        // 제품명
  productionVolume: string;   // 예상 양산 수량 (예: 연 120,000대)
  
  // 견적 금액
  moldEstimateWon: number;    // 금형 견적가 (원) [일회성 투자비]
  partUnitPriceWon?: number;  // 대표 개당 부품 견적가 (원)
  partPriceItems: QuotationPartPriceItem[]; // [신설] 패밀리 금형(LH/RH) 등 복수 부품 단가 리스트
  totalEstimateWon?: number;  // 합산 사용 안 함 (호환용 필드)
  
  // 일정
  submissionDeadline: string; // 제출 마감일
  submittedDate: string;      // 실제 제출일자
  
  // [개편] 견적제출파일 (다중 파일 및 네고 교체 이력 보존)
  quotationFiles: QuotationFileHistoryItem[];
  
  // 하위 호환 필드 (단일 파일 참조용)
  quotationFileName?: string;
  quotationFileSize?: string;
  quotationFileDate?: string;
  quotationFileUrl?: string;
  quotationDownloadUrl?: string;
  
  status: PrimeQuotationStatus; // 진행 상태
  mpsiAuthor: string;         // MPSI 영업/견적 담당자
  notes: string;              // 특약조건 및 특이사항 요약
  memos: QuotationMemoItem[]; // 협의 및 검토 메모 이력
  reviewMode?: "DIRECT" | "PRE_OUTSOURCE_REVIEW"; // 직접 등록 vs 외주 사전검토 후 견적등록
  preReviewInfo?: PreOutsourceReviewInfo;         // 외주 사전검토 및 수주 후 외주 결정 정보
}

// 원청사(고객사) 표준 선택지
const CUSTOMER_OPTIONS = [
  "현대자동차 (남양연구소)",
  "현대자동차 (광주공장)",
  "기아자동차 (화성공장)",
  "현대모비스",
  "삼성전자 VD사업부",
  "LG전자 VS사업본부",
  "SPX 플라스틱",
  "HL 만도",
  "서연이화",
  "덕양산업",
];

// 기초정보 등록 품목 연동 인터페이스 및 표준 제품 선택지
export interface RegisteredProductOption {
  itemCode: string;
  itemName: string;
  category?: string;
  spec?: string;
  drawingNo?: string;
  defaultProject?: string;
}

export const DEFAULT_PRODUCT_OPTIONS: RegisteredProductOption[] = [
  { itemCode: "84710-NT500-LH", itemName: "Front Door Upper Cover LH/RH", defaultProject: "현대 NT5 도어 트림 모듈" },
  { itemCode: "85840-NQ500", itemName: "Rear Pillar Trim Inner LH/RH", defaultProject: "기아 EV-NQ5 페이스리프트" },
  { itemCode: "37500-EV04-L", itemName: "Battery Pack Under Tray LH/RH", defaultProject: "현대차 EV04 배터리팩 모듈" },
  { itemCode: "37510-SPX00-BM", itemName: "BMS Battery Case Module", defaultProject: "SPX 전기차 배터리 모듈 하우징" },
  { itemCode: "82710-AA000", itemName: "Door Armrest Base", defaultProject: "현대 아반떼 CN7 도어 암레스트" },
  { itemCode: "84740-A2XT0-MB", itemName: "Center Console Main Bracket", defaultProject: "현대모비스 센터콘솔 모듈" },
  { itemCode: "86510-K7000", itemName: "Radiator Lower Grille", defaultProject: "기아 K7 범퍼 로워 그릴" },
  { itemCode: "84611-L0000", itemName: "Crash Pad Lower Panel", defaultProject: "현대 그랜저 크래시패드 모듈" },
];

// 초기 원청사 견적 샘플 데이터
const initialPrimeQuotations: PrimeQuotationItem[] = [
  {
    id: 1,
    quotationNo: "Q26001-01", // 견적번호 = 프로젝트 관리번호와 동일
    officialProjectNo: "MI26001P0", // 수주 확정으로 정식 프로젝트 번호 승격 완료 (상호 추적성)
    customerName: "현대자동차 (남양연구소)",
    customerDept: "바디의장개발팀",
    customerManager: "김남양 책임연구원",
    customerContact: "031-260-1234",
    customerEmail: "ny.kim@hyundai.com",
    projectNo: "Q26001-01",
    projectName: "현대 NT5 도어 트림 모듈",
    productName: "Front Door Upper Cover LH/RH",
    productionVolume: "연간 150,000대 (월 12,500대)",
    moldEstimateWon: 96000000,
    partUnitPriceWon: 2000,
    // [요청 3] 패밀리 금형(Family Mold): LH와 RH의 형상/단가 분리 적용
    partPriceItems: [
      { id: "p-1", side: "LH", partName: "Front Door Upper LH", partNo: "82301-NT500", unitPriceWon: 2050 },
      { id: "p-2", side: "RH", partName: "Front Door Upper RH", partNo: "82302-NT500", unitPriceWon: 1950 },
    ],
    totalEstimateWon: 0,
    submissionDeadline: "2026-02-25",
    submittedDate: "2026-02-24",
    // [요청 4] 견적제출파일 다중 업로드 및 버전/네고 교체 이력 보존
    quotationFiles: [
      {
        id: "f-1",
        version: 1,
        label: "최초 제출 견적",
        fileName: "[1차제출]MPSI_현대차_NT5_도어커버_최초견적서.xlsx",
        fileSize: "3.2 MB",
        uploadedAt: "2026-02-15",
        author: "MPSI",
        changeReason: "원청사 RFQ 접수 후 1차 공식 견적 제출 (금형 1억, 부품단가 2,100원 기준)",
      },
      {
        id: "f-2",
        version: 2,
        label: "구매팀 네고 최종 견적",
        fileName: "[네고최종]MPSI_현대차_NT5_구매팀합의견적서_Rev02.xlsx",
        fileSize: "3.4 MB",
        uploadedAt: "2026-02-24",
        author: "MPSI",
        changeReason: "현대차 구매팀 2차 CR 네고 협의 반영 (금형 9,600만, 부품단가 LH 2,050원 / RH 1,950원 합의 수주)",
      },
    ],
    quotationFileName: "[네고최종]MPSI_현대차_NT5_구매팀합의견적서_Rev02.xlsx",
    quotationFileSize: "3.4 MB",
    quotationFileDate: "2026-02-24",
    status: "수주확정",
    mpsiAuthor: "MPSI",
    notes: "T1 목표 3/25 일정 보장 조건부 수주 확정 완료. 본사 직접 납품 계약 체결 (MI26001P0 승격)",
    memos: [
      {
        id: "m-1",
        author: "MPSI",
        content: "2/20 남양연구소 방문 기술미팅 진행. 코어 NAK80 적용 및 2Cavity 사출성형 조건 확정.",
        createdAt: "2026-02-20 16:30"
      },
      {
        id: "m-2",
        author: "MPSI",
        content: "구매팀 네고 거쳐 금형비 9,600만원, 부품단가 LH 2,050원 / RH 1,950원으로 최종 LOI(수주의향서) 접수 완료. 정식 프로젝트(MI26001P0)로 승격.",
        createdAt: "2026-02-24 11:20"
      }
    ]
  },
  {
    id: 2,
    quotationNo: "Q26002-01",
    officialProjectNo: "MI26002P0",
    customerName: "현대모비스",
    customerDept: "인테리어모듈 구매팀",
    customerManager: "현대모비스 담당",
    customerContact: "02-2018-5678",
    customerEmail: "mobis_park@mobis.co.kr",
    projectNo: "Q26002-01",
    projectName: "기아 A2XT 센터페시아 콘솔",
    productName: "Console Upper Bezel Assembly",
    productionVolume: "연간 80,000대",
    moldEstimateWon: 45000000,
    partUnitPriceWon: 4450,
    partPriceItems: [
      { id: "p-3", side: "공용", partName: "Console Upper Bezel Main", partNo: "84611-A2000", unitPriceWon: 4450 },
    ],
    totalEstimateWon: 0,
    submissionDeadline: "2026-03-05",
    submittedDate: "2026-03-03",
    quotationFiles: [
      {
        id: "f-3",
        version: 1,
        label: "최초 제출 견적",
        fileName: "[MPSI제출]A2XT_센터콘솔_공식견적서.pdf",
        fileSize: "2.8 MB",
        uploadedAt: "2026-03-03",
        author: "MPSI",
        changeReason: "외관 하이그로시 사양으로 래핑 경면 가공비 포함 1차 공식 견적 제출",
      },
    ],
    quotationFileName: "[MPSI제출]A2XT_센터콘솔_공식견적서.pdf",
    quotationFileSize: "2.8 MB",
    quotationFileDate: "2026-03-03",
    status: "원청사협의중",
    mpsiAuthor: "MPSI",
    notes: "외관 하이그로시 사양으로 래핑 경면 가공비 포함 제출. 부품단가 3% 네고 요청 접수",
    memos: [
      {
        id: "m-3",
        author: "MPSI",
        content: "모비스 구매팀에서 부품 단가 4,450원에서 4,300원으로 조정 요청함. 원재료 로스율 협의 예정.",
        createdAt: "2026-03-04 14:00"
      }
    ]
  },
  {
    id: 3,
    quotationNo: "Q26003-01",
    customerName: "현대자동차 (남양연구소)",
    customerDept: "전동화패키지개발팀",
    customerManager: "최전동 파트장",
    customerContact: "031-260-9988",
    customerEmail: "ev_choi@hyundai.com",
    projectNo: "Q26003-01",
    projectName: "제네시스 EV 배터리팩 부품",
    productName: "Battery Lower Tray Support",
    productionVolume: "연간 100,000대",
    moldEstimateWon: 110000000,
    partUnitPriceWon: 2600,
    partPriceItems: [
      { id: "p-4", side: "공용", partName: "Battery Lower Tray Support", partNo: "37513-EV040", unitPriceWon: 2600 },
    ],
    totalEstimateWon: 0,
    submissionDeadline: "2026-03-15",
    submittedDate: "2026-03-05",
    quotationFiles: [
      {
        id: "f-4",
        version: 1,
        label: "최초 제출 견적",
        fileName: "HM_EV04_배터리트레이_MPSI견적제출본.xlsx",
        fileSize: "4.1 MB",
        uploadedAt: "2026-03-05",
        author: "MPSI",
        changeReason: "PBT-GF30 고난연 수지 적용 사양 전자구매시스템(VAATZ) 공식 견적서 업로드 완료",
      },
    ],
    quotationFileName: "HM_EV04_배터리트레이_MPSI견적제출본.xlsx",
    quotationFileSize: "4.1 MB",
    quotationFileDate: "2026-03-05",
    status: "고객 답변 대기",
    mpsiAuthor: "MPSI",
    notes: "PBT-GF30 고난연 수지 적용 사양. 견적서 제출 완료 후 원청 심사 및 고객 답변 대기 중",
    memos: [
      {
        id: "m-4",
        author: "MPSI",
        content: "현대차 전자구매시스템(VAATZ) 공식 견적서 업로드 완료. 고객사 의사결정 및 답변 대기 중.",
        createdAt: "2026-03-05 17:15"
      }
    ]
  },
  {
    id: 4,
    quotationNo: "Q26004-01",
    officialProjectNo: "MI26003P0",
    customerName: "SPX 플라스틱",
    customerDept: "기구개발1그룹",
    customerManager: "SPX 플라스틱 담당",
    customerContact: "031-277-3344",
    customerEmail: "kigu.jang@spx.com",
    projectNo: "Q26004-01",
    projectName: "SPX 전기차 배터리 모듈 하우징",
    productName: "BMS Battery Case Module",
    productionVolume: "연간 200,000대",
    moldEstimateWon: 150000000,
    partUnitPriceWon: 8500,
    partPriceItems: [
      { id: "p-5", side: "공용", partName: "BMS Battery Case Main", partNo: "SPX-BMS-01", unitPriceWon: 8500 },
    ],
    totalEstimateWon: 0,
    submissionDeadline: "2026-03-20",
    submittedDate: "",
    quotationFiles: [],
    quotationFileName: "",
    quotationFileSize: "",
    quotationFileDate: "",
    status: "견적서작성중",
    mpsiAuthor: "MPSI",
    notes: "초박형 2.0mm 리브 구조 CAE 유동해석 진행 중. 3/18까지 견적서 완성 예정",
    memos: []
  }
];

const PRIME_STORAGE_KEY = "mpsi_prime_quotations_v1";

function getStoredPrimeQuotations(): PrimeQuotationItem[] {
  if (typeof window === "undefined") return initialPrimeQuotations;
  try {
    const raw = localStorage.getItem(PRIME_STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(PRIME_STORAGE_KEY, JSON.stringify(initialPrimeQuotations));
      return initialPrimeQuotations;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function savePrimeQuotationsToStorage(quotes: PrimeQuotationItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PRIME_STORAGE_KEY, JSON.stringify(quotes));
  } catch (e) {}
}

// 견적 단계 번호(Q) 자동 채번 함수 (옵션 B: Q26001-01)
// 원청사 견적 목록 및 프로젝트 관리대장의 모든 번호(Q26xxx, MI26xxx)를 전수 검사하여 기존 채번과 절대 중복되지 않도록 채번
export function generateNextQuotationNo(
  items: PrimeQuotationItem[],
  existingProjects?: { projectNo?: string; estimateNo?: string }[]
): string {
  const currentYear = String(new Date().getFullYear()).slice(-2);
  const prefix = `Q${currentYear}`;
  const seqs: number[] = [];

  // 1. 견적 목록 검사 (quotationNo, projectNo, officialProjectNo)
  (items || []).forEach((item) => {
    const targets = [item.quotationNo, item.projectNo, item.officialProjectNo];
    targets.forEach((raw) => {
      if (!raw) return;
      const clean = raw.trim().toUpperCase();
      // Q26, MI26, M26 등에서 3자리 숫자 추출 (예: Q26001-01 -> 1, MI26001P0 -> 1)
      const match = clean.match(new RegExp(`^(?:Q|MI|M)${currentYear}(\\d{3})`));
      if (match && match[1]) {
        seqs.push(parseInt(match[1], 10));
      }
    });
  });

  // 2. 프로젝트 관리대장 목록 검사 (projectNo, estimateNo)
  (existingProjects || []).forEach((p) => {
    const targets = [p.projectNo, p.estimateNo];
    targets.forEach((raw) => {
      if (!raw) return;
      const clean = raw.trim().toUpperCase();
      const match = clean.match(new RegExp(`^(?:Q|MI|M)${currentYear}(\\d{3})`));
      if (match && match[1]) {
        seqs.push(parseInt(match[1], 10));
      }
    });
  });

  let nextSeq = seqs.length > 0 ? Math.max(...seqs) + 1 : 1;

  // 3. 중복 방지 루프 (혹시라도 이미 존재하는 Q 번호나 승격 후 MI 번호가 존재하면 다음 번호로 증가)
  while (true) {
    const candidateQ = `${prefix}${String(nextSeq).padStart(3, "0")}-01`;
    const candidateMI = `MI${currentYear}${String(nextSeq).padStart(3, "0")}P0`;

    const existsInQuotes = (items || []).some((q) => {
      const qNo = q.quotationNo?.toUpperCase();
      const offNo = q.officialProjectNo?.toUpperCase();
      const pNo = q.projectNo?.toUpperCase();
      return (
        qNo === candidateQ ||
        qNo === candidateMI ||
        offNo === candidateQ ||
        offNo === candidateMI ||
        pNo === candidateQ ||
        pNo === candidateMI
      );
    });

    const existsInProjects = (existingProjects || []).some((p) => {
      const pNo = p.projectNo?.toUpperCase();
      const estNo = p.estimateNo?.toUpperCase();
      return (
        pNo === candidateQ ||
        pNo === candidateMI ||
        estNo === candidateQ ||
        estNo === candidateMI
      );
    });

    if (!existsInQuotes && !existsInProjects) {
      return candidateQ;
    }
    nextSeq++;
  }
}

// 업로드된 실제 File/Blob을 브라우저 세션 동안 메모리에 안전하게 보관하는 맵
const uploadedFileBlobMap = new Map<string, { blob: Blob; fileName: string }>();

// 서버 파일 업로드 헬퍼
async function uploadFileToServer(file: File): Promise<{
  success: boolean;
  fileUrl?: string;
  downloadUrl?: string;
  fileName?: string;
  fileSize?: string;
}> {
  try {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/v1/files/upload", {
      method: "POST",
      body: formData,
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        return {
          success: true,
          fileUrl: json.fileUrl,
          downloadUrl: json.downloadUrl,
          fileName: json.fileName,
          fileSize: json.fileSize,
        };
      }
    }
  } catch (err) {
    console.error("Failed to upload file to server API:", err);
  }
  return { success: false };
}

// 실제 파일 다운로드 헬퍼 (서버 저장 원본 파일 > 메모리 원본 파일 > 표준 견적서 파일 다운로드)
function triggerActualFileDownload(
  fileName: string, 
  fileId?: string, 
  downloadUrl?: string,
  fileUrl?: string,
  metaInfo?: { projectNo?: string; customer?: string; version?: number; label?: string }
) {
  if (!fileName) return;

  // 1. 서버에 실제 저장된 스트리밍 downloadUrl 또는 fileUrl이 있는 경우 (가장 확실함!)
  const targetUrl = downloadUrl || fileUrl;
  if (targetUrl) {
    const a = document.createElement("a");
    a.href = targetUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  // 2. 메모리 캐시에 사용자가 방금 업로드한 실제 파일 Blob이 있는 경우 원본 그대로 다운로드
  if (fileId && uploadedFileBlobMap.has(fileId)) {
    const cached = uploadedFileBlobMap.get(fileId)!;
    const url = URL.createObjectURL(cached.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = cached.fileName || fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }

  // 3. 가상 시드 파일이거나 캐시 만료 시: 확장자에 맞는 실제 유효한 파일 생성 다운로드
  let mimeType = "application/octet-stream";
  let content: BlobPart;

  const ext = fileName.split(".").pop()?.toLowerCase();
  if (ext === "xlsx" || ext === "xls" || ext === "csv") {
    mimeType = "application/vnd.ms-excel;charset=utf-8";
    const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0];
    // 엑셀에서 완벽히 열리는 UTF-8 BOM 포함 TSV/CSV 견적서 데이터 생성
    const csvContent = "\uFEFF" + [
      `[MPSI 스마트공장 원청사 공식 견적서 (수주 원가 명세서)]`,
      `프로젝트 관리번호\t${metaInfo?.projectNo || "MI26001P0"}`,
      `원청 고객사명\t${metaInfo?.customer || "현대자동차 (남양연구소)"}`,
      `견적 버전 차수\tRev.${metaInfo?.version || 1} (${metaInfo?.label || "공식 견적서"})`,
      `공식 발행일자\t${nowLocal}`,
      `견적 발행처\tMPSI 본사 개발/영업본부 관제센터`,
      `--------------------------------------------------------------------------------`,
      `구분코드\t세부 항목명\t규격/사양\t수량\t단가(원)\t공급가액(원)\t비고`,
      `MOLD-01\t사출금형 제작비 (1*2 Cavity)\tNAK80 코어 / 650T\t1 SET\t85,000,000\t85,000,000\t금형 외주 제작 (우성정공)`,
      `PART-LH\tFront Door Upper LH 사출품\tPP-EPDM\t120,000 EA\t2,050\t246,000,000\t사출 외주 양산 (뉴몰드)`,
      `PART-RH\tFront Door Upper RH 사출품\tPP-EPDM\t120,000 EA\t1,950\t234,000,000\t사출 외주 양산 (뉴몰드)`,
      `DEV-01\t3D 도면 DR 검토 및 Cpk 품질검증\t자동차 1차사 기준\t1 式\t0\t0\t본사 무상 기술지원`,
      `합계\t총 공급가액 (VAT 별도)\t\t\t\t565,000,000\t원청사 LOI 수주 확정 금액`,
    ].join("\n");
    content = csvContent;
  } else if (ext === "pdf") {
    mimeType = "application/pdf";
    content = `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n190\n%%EOF\n`;
  } else {
    mimeType = "text/plain;charset=utf-8";
    content = `[MPSI 스마트공장 공식 견적 첨부파일: ${fileName}]\n프로젝트번호: ${metaInfo?.projectNo}\n고객사: ${metaInfo?.customer}\n버전: Rev.${metaInfo?.version || 1}\n다운로드일시: ${new Date().toLocaleString()}`;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function QuotationPage() {
  const router = useRouter();
  const { projects, updateStep, addProject } = useProjectMaster();
  const { moldVendors: dbMoldVendors, massVendors: dbMassVendors } = useDbVendors();
  const [data, setDataState] = useState<PrimeQuotationItem[]>(() => getStoredPrimeQuotations());

  const setData = (updater: PrimeQuotationItem[] | ((prev: PrimeQuotationItem[]) => PrimeQuotationItem[])) => {
    setDataState((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      savePrimeQuotationsToStorage(next);
      return next;
    });
  };

  // DB 비동기 영구 저장 헬퍼 (PostgreSQL "MpsiPrimeQuotation" 테이블)
  const saveQuotationToDB = async (item: PrimeQuotationItem) => {
    try {
      const res = await fetch("/api/v1/prime-quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const json = await res.json();
      if (json.success && json.data?.id) {
        setDataState((prev) =>
          prev.map((q) => (q.quotationNo === item.quotationNo ? { ...q, id: json.data.id } : q))
        );
      }
    } catch (e) {
      console.error("[PrimeQuotation] DB Save Error:", e);
    }
  };

  const updateQuotationInDB = async (item: PrimeQuotationItem, originalNo?: string) => {
    try {
      await fetch("/api/v1/prime-quotations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...item, originalQuotationNo: originalNo || item.quotationNo }),
      });
    } catch (e) {
      console.error("[PrimeQuotation] DB Update Error:", e);
    }
  };

  // 마운트 시 PostgreSQL DB 데이터 실시간 동기화
  useEffect(() => {
    let isMounted = true;
    fetch(`/api/v1/prime-quotations?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (isMounted && json.success && Array.isArray(json.data)) {
          setDataState(json.data);
          savePrimeQuotationsToStorage(json.data);
        }
      })
      .catch((err) => {
        console.warn("[PrimeQuotation] Could not load from DB, using fallback", err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // 검색 상태
  const [filterKeyword, setFilterKeyword] = useState("");
  const [filterCustomer, setFilterCustomer] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [selectedDatePreset, setSelectedDatePreset] = useState<DatePresetType>("all");

  // URL ?search= 쿼리 파라미터가 있는 경우 (프로젝트 관리 대장에서 링크 타고 온 경우 자동 필터링)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const searchVal = params.get("search");
      if (searchVal) {
        setFilterKeyword(searchVal);
      }
    }
  }, []);

  // 모달 상태
  const [selectedItem, setSelectedItem] = useState<PrimeQuotationItem | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  // [신설] 견적 검토후 견적등록 모달 상태 (우성/뉴몰드 사전 의뢰 -> 고객사 제출 -> 수주 후 외주 결정)
  const [isPreReviewModalOpen, setIsPreReviewModalOpen] = useState(false);
  const [isSubmittingPreReview, setIsSubmittingPreReview] = useState(false);
  const [isUploadingPreReviewFiles, setIsUploadingPreReviewFiles] = useState(false);
  const preReviewFileInputRef = useRef<HTMLInputElement | null>(null);
  const [preReviewForm, setPreReviewForm] = useState({
    quotationNo: "Q26001-01",
    customerName: CUSTOMER_OPTIONS[0],
    customerDept: "바디의장개발팀",
    customerManager: "",
    customerContact: "",
    customerEmail: "",
    projectName: "",
    productName: "",
    productionVolume: "연간 100,000대",
    submissionDeadline: "",
    moldVendors: ["우성정공(주)"] as string[],
    massVendors: ["(주)뉴몰드"] as string[],
    cavity: "",
    resin: "",
    targetT1Date: "",
    reviewMemo: "",
    specFiles: [] as PreOutsourceReviewSpecFile[],
    mpsiAuthor: "MPSI 영업팀",
  });

  // [신설] 상세 모달 내 연동된 외주 사전검토 견적(우성/뉴몰드) 실시간 DB 조회 및 외주 결정 상태
  const [linkedMoldQuote, setLinkedMoldQuote] = useState<any | null>(null);
  const [linkedMassQuote, setLinkedMassQuote] = useState<any | null>(null);
  const [isLoadingLinkedQuotes, setIsLoadingLinkedQuotes] = useState(false);
  const [editMoldEstimateWon, setEditMoldEstimateWon] = useState<number>(0);
  const [editPartUnitPriceWon, setEditPartUnitPriceWon] = useState<number>(0);
  const [isSavingPriceEdit, setIsSavingPriceEdit] = useState(false);
  const [decisionMoldVendor, setDecisionMoldVendor] = useState<string>("");
  const [decisionMassVendor, setDecisionMassVendor] = useState<string>("");
  const [isSavingDecision, setIsSavingDecision] = useState(false);

  // [신설] 상세 모달 내 패밀리 금형 및 사출 부품별 개별 단가 수정 상태 (DB 연동)
  const [isEditingPricing, setIsEditingPricing] = useState(false);
  const [editPricingMoldWon, setEditPricingMoldWon] = useState<number>(0);
  const [editPricingUnitWon, setEditPricingUnitWon] = useState<number>(0);
  const [editPricingParts, setEditPricingParts] = useState<QuotationPartPriceItem[]>([]);
  const [isSavingDetailPricing, setIsSavingDetailPricing] = useState(false);

  // 기초정보 품목 연동 상태 및 실시간 재조회
  const [registeredProducts, setRegisteredProducts] = useState<RegisteredProductOption[]>(DEFAULT_PRODUCT_OPTIONS);

  const reloadRegisteredProducts = React.useCallback(() => {
    fetch(`/api/v1/basic-info/items?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const map = new Map<string, RegisteredProductOption>();
          DEFAULT_PRODUCT_OPTIONS.forEach((item) => map.set(item.itemName, item));
          json.data.forEach((it: any) => {
            map.set(it.itemName, {
              itemCode: it.itemCode,
              itemName: it.itemName,
              category: it.category,
              spec: it.spec,
              drawingNo: it.drawingNo,
              defaultProject: it.usageDesc || it.itemName,
            });
          });
          setRegisteredProducts(Array.from(map.values()));
        }
      })
      .catch((err) => console.warn("[Quotation] Failed to load basic-info items:", err));
  }, []);

  useEffect(() => {
    reloadRegisteredProducts();
  }, [reloadRegisteredProducts]);

  // 견적 등록 모달에서 제품 선택 시 사양/품번/차종 자동 연동
  const handleSelectProduct = (pName: string) => {
    if (pName === "DIRECT") {
      return;
    }
    if (!pName) {
      setNewForm((prev) => ({ ...prev, productName: "" }));
      return;
    }

    const found = registeredProducts.find((p) => p.itemName === pName);
    const isLH_RH = pName.toUpperCase().includes("LH") || pName.toUpperCase().includes("RH") || pName.includes("양측");
    const baseName = pName.replace(/LH\/RH/i, "").replace(/LH/i, "").replace(/RH/i, "").trim();

    setNewForm((prev) => ({
      ...prev,
      productName: pName,
      // 사용자 요청: 견적명(projectName) 자동 바인딩 제거 (사용자 직접 입력 유지)
      partPriceItems: isLH_RH
        ? [
            {
              id: `p-${Date.now()}-1`,
              side: "LH",
              partName: `${baseName} LH`.trim(),
              partNo: found?.itemCode ? `${found.itemCode}` : "",
              unitPriceWon: prev.partPriceItems?.[0]?.unitPriceWon || 0,
            },
            {
              id: `p-${Date.now()}-2`,
              side: "RH",
              partName: `${baseName} RH`.trim(),
              partNo: found?.itemCode ? `${found.itemCode.replace(/-LH$/i, "-RH")}` : "",
              unitPriceWon: prev.partPriceItems?.[1]?.unitPriceWon || 0,
            },
          ]
        : [
            {
              id: `p-${Date.now()}-1`,
              side: "공용",
              partName: pName,
              partNo: found?.itemCode || "",
              unitPriceWon: prev.partPriceItems?.[0]?.unitPriceWon || 0,
            },
          ],
    }));
  };

  // 메모 작성 상태
  const [newMemoText, setNewMemoText] = useState("");

  // [신설] 상세 모달용 견적제출파일 교체/수정 사유 및 버전 상태
  const [replaceReason, setReplaceReason] = useState("");
  const [replaceLabel, setReplaceLabel] = useState("구매팀 네고 최종 견적");
  const [isReplaceFileFormOpen, setIsReplaceFileFormOpen] = useState(false);
  const [selectedReplaceFile, setSelectedReplaceFile] = useState<File | null>(null);

  // 프로젝트 선택 연동 (선택 시 참고용)
  const [selectedProjectNo, setSelectedProjectNo] = useState<string>("");

  // 신규 등록 폼 (패밀리 금형 LH/RH 부품단가 & 다중 견적제출파일 지원)
  const [newForm, setNewForm] = useState({
    customerName: CUSTOMER_OPTIONS[0],
    customerDept: "바디의장개발팀",
    customerManager: "",
    customerContact: "",
    customerEmail: "",
    projectNo: "Q26001-01",
    quotationNo: "Q26001-01", // 견적번호
    projectName: "",
    productName: "",
    productionVolume: "연간 100,000대",
    moldEstimateWon: 0,
    // [요청 3] 패밀리 금형 부품단가 (기본 LH, RH 세팅)
    partPriceItems: [
      { id: "p-new-1", side: "LH", partName: "Front Door Upper LH", partNo: "", unitPriceWon: 0 },
      { id: "p-new-2", side: "RH", partName: "Front Door Upper RH", partNo: "", unitPriceWon: 0 },
    ] as QuotationPartPriceItem[],
    submissionDeadline: "",
    // [요청 4] 견적제출파일 다중 목록
    quotationFiles: [] as QuotationFileHistoryItem[],
    mpsiAuthor: "MPSI 영업팀",
    notes: "",
    initialMemo: "",
  });

  // 신규 원청사 견적 등록 모달 열기 (기존 견적 및 프로젝트 번호와 중복되지 않도록 다음 Q 번호 자동 채번)
  const handleOpenNewModal = () => {
    reloadRegisteredProducts();
    const nextQ = generateNextQuotationNo(data, projects);
    setNewForm({
      customerName: CUSTOMER_OPTIONS[0],
      customerDept: "바디의장개발팀",
      customerManager: "",
      customerContact: "",
      customerEmail: "",
      projectNo: nextQ,
      quotationNo: nextQ,
      projectName: "",
      productName: "",
      productionVolume: "연간 100,000대",
      moldEstimateWon: 0,
      partPriceItems: [
        { id: `p-${Date.now()}-1`, side: "LH", partName: "", partNo: "", unitPriceWon: 0 },
        { id: `p-${Date.now()}-2`, side: "RH", partName: "", partNo: "", unitPriceWon: 0 },
      ],
      submissionDeadline: "",
      quotationFiles: [],
      mpsiAuthor: "MPSI 영업팀",
      notes: "",
      initialMemo: "",
    });
    setSelectedProjectNo("");
    setIsNewModalOpen(true);
  };

  // [신설] 견적 검토후 견적등록 모달 열기 (우성/뉴몰드 사전 의뢰)
  const handleOpenPreReviewModal = () => {
    reloadRegisteredProducts();
    const nextQ = generateNextQuotationNo(data, projects);
    setPreReviewForm({
      quotationNo: nextQ,
      customerName: CUSTOMER_OPTIONS[0],
      customerDept: "바디의장개발팀",
      customerManager: "",
      customerContact: "",
      customerEmail: "",
      projectName: "",
      productName: "",
      productionVolume: "연간 100,000대",
      submissionDeadline: "",
      moldVendors: ["우성정공(주)"],
      massVendors: ["(주)뉴몰드"],
      cavity: "",
      resin: "",
      targetT1Date: "",
      reviewMemo: "",
      specFiles: [],
      mpsiAuthor: "MPSI 영업팀",
    });
    setIsPreReviewModalOpen(true);
  };

  // [신설] 사전 검토 의뢰용 기술자료/도면 서버 업로드
  const handlePreReviewFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploadingPreReviewFiles(true);
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0];
    const uploaded: PreOutsourceReviewSpecFile[] = [];

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const sizeStr = (f.size / (1024 * 1024)).toFixed(2) + " MB";
      const fileId = `spec-${Date.now()}-${i}`;
      uploadedFileBlobMap.set(fileId, { blob: f, fileName: f.name });
      const uploadRes = await uploadFileToServer(f);
      uploaded.push({
        id: fileId,
        fileName: f.name,
        fileSize: uploadRes.fileSize || sizeStr,
        uploadedAt: today,
        fileUrl: uploadRes.fileUrl,
        downloadUrl: uploadRes.downloadUrl,
      });
    }

    setPreReviewForm((prev) => ({
      ...prev,
      specFiles: [...prev.specFiles, ...uploaded],
    }));
    if (preReviewFileInputRef.current) {
      preReviewFileInputRef.current.value = "";
    }
    setIsUploadingPreReviewFiles(false);
  };

  // [신설] 사전 검토 의뢰 대상 토글 (금형 / 양산)
  const togglePreReviewVendor = (type: "mold" | "mass", vendorName: string) => {
    setPreReviewForm((prev) => {
      const key = type === "mold" ? "moldVendors" : "massVendors";
      const current = prev[key];
      const next = current.includes(vendorName)
        ? current.filter((v) => v !== vendorName)
        : [...current, vendorName];
      return { ...prev, [key]: next };
    });
  };

  // [신설] 견적 검토후 견적등록 저장 (MpsiPrimeQuotation + MpsiMoldQuotation + MpsiMassQuotation 실제 DB 연계)
  const handleSavePreReviewQuotation = async () => {
    const assignedQNo = preReviewForm.quotationNo.trim();
    if (!assignedQNo) {
      alert("견적번호를 입력해주세요. (예: Q26010-01)");
      return;
    }
    if (!preReviewForm.customerName.trim() || !preReviewForm.productName.trim()) {
      alert("원청사(고객사명)와 제품명을 모두 입력해주세요.");
      return;
    }
    if (preReviewForm.moldVendors.length === 0 && preReviewForm.massVendors.length === 0) {
      alert("사전 견적 검토를 의뢰할 외주처(금형 또는 양산)를 1곳 이상 선택해주세요.");
      return;
    }
    const isDuplicate = data.some((q) => q.quotationNo?.toUpperCase() === assignedQNo.toUpperCase());
    if (isDuplicate) {
      alert(`이미 등록된 견적번호 [${assignedQNo}] 입니다.\n다른 견적번호를 입력해주세요.`);
      return;
    }

    setIsSubmittingPreReview(true);
    try {
      const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0];
      const moldEstimateNo = preReviewForm.moldVendors.length > 0 ? `${assignedQNo}금형견적` : undefined;
      const massEstimateNo = preReviewForm.massVendors.length > 0 ? `${assignedQNo}사출견적` : undefined;

      const vendorSummaryText = [
        preReviewForm.moldVendors.length > 0 ? `금형: ${preReviewForm.moldVendors.join(", ")}` : "",
        preReviewForm.massVendors.length > 0 ? `양산: ${preReviewForm.massVendors.join(", ")}` : "",
      ].filter(Boolean).join(" / ");

      const preReviewInfo: PreOutsourceReviewInfo = {
        moldVendors: preReviewForm.moldVendors,
        massVendors: preReviewForm.massVendors,
        moldEstimateNo,
        massEstimateNo,
        requestedAt: today,
        reviewMemo: preReviewForm.reviewMemo.trim(),
        specFiles: preReviewForm.specFiles,
        decisionStatus: "검토의뢰중",
      };

      const isLH_RH =
        preReviewForm.productName.toUpperCase().includes("LH") ||
        preReviewForm.productName.toUpperCase().includes("RH") ||
        preReviewForm.productName.includes("양측");
      const baseProdName = preReviewForm.productName
        .replace(/LH\/RH/i, "")
        .replace(/LH/i, "")
        .replace(/RH/i, "")
        .trim();

      const exactProd = registeredProducts.find(
        (rp) => (rp.itemName || "").trim().toLowerCase() === preReviewForm.productName.trim().toLowerCase()
      );
      const matchedItemCode = exactProd?.itemCode || "";

      const partPriceItems: QuotationPartPriceItem[] = isLH_RH
        ? [
            { id: `p-${Date.now()}-1`, side: "LH", partName: `${baseProdName} LH`.trim(), partNo: matchedItemCode, unitPriceWon: 0 },
            { id: `p-${Date.now()}-2`, side: "RH", partName: `${baseProdName} RH`.trim(), partNo: matchedItemCode ? matchedItemCode.replace(/-LH$/i, "-RH") : "", unitPriceWon: 0 },
          ]
        : [
            { id: `p-${Date.now()}-1`, side: "공용", partName: preReviewForm.productName.trim(), partNo: matchedItemCode, unitPriceWon: 0 },
          ];

      const newPrimeItem: PrimeQuotationItem = {
        id: Date.now(),
        quotationNo: assignedQNo,
        customerName: preReviewForm.customerName.trim(),
        customerDept: preReviewForm.customerDept.trim(),
        customerManager: preReviewForm.customerManager.trim(),
        customerContact: preReviewForm.customerContact.trim(),
        customerEmail: preReviewForm.customerEmail.trim(),
        projectNo: assignedQNo,
        projectName: preReviewForm.projectName.trim() || assignedQNo,
        productName: preReviewForm.productName.trim(),
        productionVolume: preReviewForm.productionVolume.trim() || "연간 100,000대",
        moldEstimateWon: 0,
        partUnitPriceWon: 0,
        partPriceItems,
        totalEstimateWon: 0,
        submissionDeadline: preReviewForm.submissionDeadline || today,
        submittedDate: "",
        quotationFiles: [],
        status: "외주사전검토중",
        mpsiAuthor: preReviewForm.mpsiAuthor || "MPSI 영업팀",
        notes: `[사전 외주 견적 검토 의뢰] ${vendorSummaryText}${preReviewForm.reviewMemo.trim() ? ` | ${preReviewForm.reviewMemo.trim()}` : ""}`,
        memos: [
          {
            id: `memo-pre-${Date.now()}`,
            author: preReviewForm.mpsiAuthor || "MPSI 영업팀",
            content: `[사전 견적 검토 의뢰 발행]\n의뢰 대상: ${vendorSummaryText}\n${preReviewForm.reviewMemo.trim() || "원청사 견적 제출 전 사전 견적 검토 요청"}`,
            createdAt: today,
          },
        ],
        reviewMode: "PRE_OUTSOURCE_REVIEW",
        preReviewInfo,
      };

      // 1. PostgreSQL MpsiPrimeQuotation 저장
      const primeRes = await fetch("/api/v1/prime-quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPrimeItem),
      });
      const primeJson = await primeRes.json();
      if (!primeRes.ok || !primeJson.success) {
        throw new Error(primeJson.error || "원청사 견적 DB 저장 실패");
      }
      const savedPrimeItem: PrimeQuotationItem = {
        ...newPrimeItem,
        id: primeJson.data?.id || newPrimeItem.id,
      };

      // 2. 금형 외주처(우성정공 등) 선택 시 PostgreSQL MpsiMoldQuotation 자동 INSERT
      if (preReviewForm.moldVendors.length > 0 && moldEstimateNo) {
        const moldVendorLabel =
          preReviewForm.moldVendors.length > 1
            ? `${preReviewForm.moldVendors[0]} 외 ${preReviewForm.moldVendors.length - 1}개사`
            : preReviewForm.moldVendors[0];

        const moldSpecDocs = preReviewForm.specFiles.map((sf) => ({
          id: sf.id,
          category: "OTHER" as const,
          categoryName: "사전검토 기술자료/도면",
          fileName: sf.fileName,
          fileSize: sf.fileSize,
          uploadedAt: sf.uploadedAt,
          author: preReviewForm.mpsiAuthor || "MPSI",
          memo: preReviewForm.reviewMemo.trim() || "원청사 견적 제출 전 사전 금형 견적 검토 요청 자료",
          version: 1,
          fileUrl: sf.fileUrl,
          downloadUrl: sf.downloadUrl,
        }));

        const moldPayload = {
          estimateNo: moldEstimateNo,
          projectNo: assignedQNo,
          officialProjectNo: assignedQNo,
          moldNo: `${assignedQNo.replace(/-[a-zA-Z0-9]+$/, "")}M`,
          moldDegree: "M1",
          changeType: "N001",
          projectName: savedPrimeItem.projectName,
          productName: savedPrimeItem.productName,
          customerName: savedPrimeItem.customerName,
          vendorName: moldVendorLabel,
          assignedVendors: preReviewForm.moldVendors,
          productionType: "OUTSOURCING",
          cavity: preReviewForm.cavity.trim(),
          resin: preReviewForm.resin.trim(),
          targetT1Date: preReviewForm.targetT1Date || "",
          targetMfgDays: 40,
          quoteAmountWon: 0,
          status: "견적요청",
          requestDate: today,
          notes: `[원청사 제출 전 사전 견적 검토] ${preReviewForm.reviewMemo.trim() || "원청사 수주 검토용 사전 금형 견적 회신 요청"}`,
          specDocuments: moldSpecDocs,
          vendorQuotes: [],
          submissionHistory: [],
          memos: [
            {
              id: `mm-${Date.now()}`,
              author: "MPSI",
              content: `[사전 견적 검토 요청] 원청사(${savedPrimeItem.customerName}) 견적 제출 전 사전 금형 견적 회신 요청드립니다. ${preReviewForm.reviewMemo.trim()}`,
              createdAt: today,
            },
          ],
        };

        const moldRes = await fetch("/api/v1/mold-dev/quotations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(moldPayload),
        });
        if (!moldRes.ok) {
          console.error("[PreReview] MoldQuotation DB save failed:", await moldRes.text());
        } else {
          await sendAppNotification({
            menuName: "금형 견적 관리",
            menuPath: "/portal/vendor-portal/mold/quotation",
            senderCompany: "MPSI",
            content: `[${assignedQNo}] ${savedPrimeItem.productName} 원청사 제출 전 사전 금형 견적 검토가 요청되었습니다. (${preReviewForm.moldVendors.join(", ")})`,
            projectId: assignedQNo,
            targetRole: "VENDOR_MOLD",
          });
        }
      }

      // 3. 양산 외주처((주)뉴몰드 등) 선택 시 PostgreSQL MpsiMassQuotation 자동 INSERT
      if (preReviewForm.massVendors.length > 0 && massEstimateNo) {
        const massVendorLabel =
          preReviewForm.massVendors.length > 1
            ? `${preReviewForm.massVendors[0]} 외 ${preReviewForm.massVendors.length - 1}개사`
            : preReviewForm.massVendors[0];

        const massPayload = {
          estimateNo: massEstimateNo,
          projectNo: assignedQNo,
          projectName: savedPrimeItem.projectName,
          productName: savedPrimeItem.productName,
          customerName: savedPrimeItem.customerName,
          vendorName: massVendorLabel,
          assignedVendors: preReviewForm.massVendors,
          productionType: "OUTSOURCING",
          cavity: preReviewForm.cavity.trim() || "2 Cavity",
          resinSpec: preReviewForm.resin.trim() || "",
          annualVolume: savedPrimeItem.productionVolume,
          finalUnitPrice: 0,
          status: "견적요청",
          requestDate: today,
          notes: `[원청사 제출 전 사전 견적 검토] ${preReviewForm.reviewMemo.trim() || "원청사 수주 검토용 사전 양산 사출단가 회신 요청"}`,
          vendorQuotes: [],
          submissionHistory: [],
          comments: [
            {
              id: `mc-${Date.now()}`,
              author: "MPSI",
              content: `[사전 견적 검토 요청] 원청사(${savedPrimeItem.customerName}) 견적 제출 전 사전 사출 단가 검토 회신 요청드립니다. ${preReviewForm.reviewMemo.trim()}`,
              createdAt: today,
            },
          ],
        };

        const massRes = await fetch("/api/v1/mass-prod/quotations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(massPayload),
        });
        if (!massRes.ok) {
          console.error("[PreReview] MassQuotation DB save failed:", await massRes.text());
        } else {
          await sendAppNotification({
            menuName: "양산 견적 관리",
            menuPath: "/portal/vendor-portal/mass/quotation",
            senderCompany: "MPSI",
            content: `[${assignedQNo}] ${savedPrimeItem.productName} 원청사 제출 전 사전 양산(사출) 견적 검토가 요청되었습니다. (${preReviewForm.massVendors.join(", ")})`,
            projectId: assignedQNo,
            targetRole: "VENDOR_MASS",
          });
        }
      }

      setData([savedPrimeItem, ...data]);
      setIsPreReviewModalOpen(false);
      alert(
        `[${assignedQNo}] 사전 외주 견적 검토 의뢰 및 원청사 견적이 DB에 등록되었습니다.\n\n` +
        `• 의뢰 대상: ${vendorSummaryText}\n` +
        `• 협력사 포털(우성/뉴몰드)에 즉시 요청이 발행되었습니다.\n` +
        `• 회신 완료 후 [상세/메모]에서 결과를 확인하여 원청사 제출 ➔ 수주 후 외주 결정을 진행할 수 있습니다.`
      );
    } catch (err: any) {
      console.error("[PreReview Save Error]", err);
      alert(`사전 견적 등록 중 오류가 발생했습니다: ${err?.message || err}`);
    } finally {
      setIsSubmittingPreReview(false);
    }
  };

  // [신설] 상세 모달 열림 시 연동된 금형/양산 외주 견적 DB 실시간 조회
  const fetchLinkedOutsourceQuotes = async (item: PrimeQuotationItem) => {
    setIsLoadingLinkedQuotes(true);
    setLinkedMoldQuote(null);
    setLinkedMassQuote(null);
    setEditMoldEstimateWon(item.moldEstimateWon || 0);
    setEditPartUnitPriceWon(item.partUnitPriceWon || item.partPriceItems?.[0]?.unitPriceWon || 0);
    setDecisionMoldVendor(item.preReviewInfo?.decidedMoldVendor || item.preReviewInfo?.moldVendors?.[0] || "");
    setDecisionMassVendor(item.preReviewInfo?.decidedMassVendor || item.preReviewInfo?.massVendors?.[0] || "");

    try {
      const candidateIds = new Set<string>(
        [item.quotationNo, item.projectNo, item.officialProjectNo].filter(Boolean) as string[]
      );

      // 1) 금형 외주 견적 DB 조회
      if (item.preReviewInfo?.moldEstimateNo || (item.preReviewInfo?.moldVendors?.length || 0) > 0) {
        const mRes = await fetch(`/api/v1/mold-dev/quotations?t=${Date.now()}`, { cache: "no-store" });
        const mJson = await mRes.json();
        if (mJson.success && Array.isArray(mJson.data)) {
          const foundMold = mJson.data.find(
            (m: any) =>
              (item.preReviewInfo?.moldEstimateNo && m.estimateNo === item.preReviewInfo.moldEstimateNo) ||
              candidateIds.has(m.projectNo) ||
              candidateIds.has(m.officialProjectNo)
          );
          if (foundMold) {
            setLinkedMoldQuote(foundMold);
            if (!item.preReviewInfo?.decidedMoldVendor) {
              const firstSubmitted = foundMold.vendorQuotes?.[0]?.vendorName;
              if (firstSubmitted) setDecisionMoldVendor(firstSubmitted);
            }
          }
        }
      }

      // 2) 양산 외주 견적 DB 조회
      if (item.preReviewInfo?.massEstimateNo || (item.preReviewInfo?.massVendors?.length || 0) > 0) {
        const msRes = await fetch(`/api/v1/mass-prod/quotations?t=${Date.now()}`, { cache: "no-store" });
        const msJson = await msRes.json();
        if (msJson.success && Array.isArray(msJson.data)) {
          const foundMass = msJson.data.find(
            (ms: any) =>
              (item.preReviewInfo?.massEstimateNo && ms.estimateNo === item.preReviewInfo.massEstimateNo) ||
              candidateIds.has(ms.projectNo)
          );
          if (foundMass) {
            setLinkedMassQuote(foundMass);
            if (!item.preReviewInfo?.decidedMassVendor) {
              const firstSubmitted = foundMass.vendorQuotes?.[0]?.vendorName;
              if (firstSubmitted) setDecisionMassVendor(firstSubmitted);
            }
          }
        }
      }
    } catch (e) {
      console.error("[PrimeQuotation] Failed to fetch linked outsource quotes:", e);
    } finally {
      setIsLoadingLinkedQuotes(false);
    }
  };

  useEffect(() => {
    setIsEditingPricing(false);
    if (isDetailModalOpen && selectedItem) {
      setEditMoldEstimateWon(selectedItem.moldEstimateWon || 0);
      setEditPartUnitPriceWon(selectedItem.partUnitPriceWon || selectedItem.partPriceItems?.[0]?.unitPriceWon || 0);
      if (selectedItem.reviewMode === "PRE_OUTSOURCE_REVIEW" || selectedItem.preReviewInfo) {
        fetchLinkedOutsourceQuotes(selectedItem);
      } else {
        setLinkedMoldQuote(null);
        setLinkedMassQuote(null);
      }
    }
  }, [isDetailModalOpen, selectedItem?.id]);

  // [신설] 상세 모달 금형 견적가 / 패밀리 부품별 개별 단가 수정 시작
  const handleStartEditDetailPricing = () => {
    if (!selectedItem) return;
    const normalizedParts: QuotationPartPriceItem[] =
      selectedItem.partPriceItems && selectedItem.partPriceItems.length > 0
        ? selectedItem.partPriceItems.map((p, idx) => ({
            id: p.id || `edit-part-${Date.now()}-${idx}`,
            side: (p.side || (p as any).type?.replace(/\s*\(.*\)/, "") || "공용") as QuotationPartPriceItem["side"],
            partName: p.partName || (p as any).name || "",
            partNo: p.partNo || "",
            unitPriceWon: typeof p.unitPriceWon === "number" ? p.unitPriceWon : Number((p as any).price) || 0,
          }))
        : [
            {
              id: `edit-part-${Date.now()}-0`,
              side: "공용",
              partName: selectedItem.productName || "",
              partNo: "",
              unitPriceWon: selectedItem.partUnitPriceWon || 0,
            },
          ];

    setEditPricingMoldWon(Number(selectedItem.moldEstimateWon || 0));
    setEditPricingUnitWon(Number(selectedItem.partUnitPriceWon ?? normalizedParts[0]?.unitPriceWon ?? 0));
    setEditPricingParts(normalizedParts);
    setIsEditingPricing(true);
  };

  // [신설] 상세 모달 패밀리 부품 단가 행 추가/수정/삭제
  const handleAddEditPartRow = () => {
    const nextSide: QuotationPartPriceItem["side"] =
      editPricingParts.length === 0 ? "LH" : editPricingParts.length === 1 ? "RH" : "공용";
    setEditPricingParts((prev) => [
      ...prev,
      {
        id: `edit-part-${Date.now()}-${prev.length}`,
        side: nextSide,
        partName: "",
        partNo: "",
        unitPriceWon: 0,
      },
    ]);
  };

  const handleChangeEditPartRow = (
    id: string,
    field: keyof QuotationPartPriceItem,
    value: string | number
  ) => {
    setEditPricingParts((prev) => {
      const next = prev.map((row) => (row.id === id ? { ...row, [field]: value } : row));
      if (field === "unitPriceWon" && next.length > 0 && next[0].id === id) {
        setEditPricingUnitWon(Number(value || 0));
      }
      return next;
    });
  };

  const handleRemoveEditPartRow = (id: string) => {
    if (editPricingParts.length <= 1) {
      alert("최소 1개 이상의 부품 단가 항목이 필요합니다.");
      return;
    }
    setEditPricingParts((prev) => {
      const next = prev.filter((row) => row.id !== id);
      if (next.length > 0) {
        setEditPricingUnitWon(Number(next[0].unitPriceWon || 0));
      }
      return next;
    });
  };

  // [신설] 상세 모달 금형 견적가 / 패밀리 부품별 개별 단가 수정 저장 (PostgreSQL DB 반영)
  const handleSaveDetailPricing = async () => {
    if (!selectedItem) return;
    setIsSavingDetailPricing(true);
    try {
      const sanitizedParts = editPricingParts.map((p) => ({
        ...p,
        partName: p.partName.trim(),
        partNo: (p.partNo || "").trim(),
        unitPriceWon: Number(p.unitPriceWon || 0),
      }));

      const finalMoldWon = Number(editPricingMoldWon || 0);
      const finalUnitWon = Number(
        editPricingUnitWon || sanitizedParts[0]?.unitPriceWon || 0
      );

      const updated: PrimeQuotationItem = {
        ...selectedItem,
        moldEstimateWon: finalMoldWon,
        partUnitPriceWon: finalUnitWon,
        partPriceItems: sanitizedParts,
      };

      const res = await fetch("/api/v1/prime-quotations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...updated, originalQuotationNo: selectedItem.quotationNo }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "DB 수정 저장 실패");
      }

      setSelectedItem(updated);
      setData((prev) => prev.map((q) => (q.id === selectedItem.id ? updated : q)));
      setEditMoldEstimateWon(finalMoldWon);
      setEditPartUnitPriceWon(finalUnitWon);
      setIsEditingPricing(false);
      alert(`[${updated.quotationNo}] 금형 견적금액 및 부품별 개별 단가가 DB에 저장되었습니다.`);
    } catch (e: any) {
      console.error("[PrimeQuotation] Save Detail Pricing Error:", e);
      alert(`금액/단가 수정 저장 중 오류가 발생했습니다: ${e?.message || e}`);
    } finally {
      setIsSavingDetailPricing(false);
    }
  };

  // [신설] 사전검토 결과 바탕으로 원청사 제출 견적가(금형가/부품단가) 반영 및 DB 저장
  const handleApplyCustomerQuotePrices = async (nextStatus?: PrimeQuotationStatus) => {
    if (!selectedItem) return;
    setIsSavingPriceEdit(true);
    try {
      const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0];
      const updatedPartItems: QuotationPartPriceItem[] =
        selectedItem.partPriceItems && selectedItem.partPriceItems.length > 0
          ? selectedItem.partPriceItems.map((p) => ({ ...p, unitPriceWon: Number(editPartUnitPriceWon || 0) }))
          : [{ id: `p-${Date.now()}`, side: "공용", partName: selectedItem.productName, unitPriceWon: Number(editPartUnitPriceWon || 0) }];

      const targetStatus = nextStatus || (selectedItem.status === "외주사전검토중" ? "견적서작성중" : selectedItem.status);
      const updated: PrimeQuotationItem = {
        ...selectedItem,
        moldEstimateWon: Number(editMoldEstimateWon || 0),
        partUnitPriceWon: Number(editPartUnitPriceWon || 0),
        partPriceItems: updatedPartItems,
        status: targetStatus,
        submittedDate: targetStatus === "고객사제출완료" ? (selectedItem.submittedDate || today) : selectedItem.submittedDate,
        preReviewInfo: selectedItem.preReviewInfo
          ? {
              ...selectedItem.preReviewInfo,
              decisionStatus:
                selectedItem.preReviewInfo.decisionStatus === "외주결정완료"
                  ? "외주결정완료"
                  : "고객사검토중",
            }
          : undefined,
      };

      await updateQuotationInDB(updated);
      setSelectedItem(updated);
      setData((prev) => prev.map((q) => (q.id === selectedItem.id ? updated : q)));
      alert(
        nextStatus === "고객사제출완료"
          ? `[${updated.quotationNo}] 외주 사전검토 결과를 반영하여 원청사 견적 제출 완료 처리되었습니다. (DB 저장 완료)`
          : `[${updated.quotationNo}] 원청사 견적 금액(금형 ${updated.moldEstimateWon.toLocaleString()}원 / 부품 ${updated.partUnitPriceWon?.toLocaleString()}원)이 DB에 반영되었습니다.`
      );
    } catch (e: any) {
      alert(`견적 금액 반영 중 오류: ${e?.message || e}`);
    } finally {
      setIsSavingPriceEdit(false);
    }
  };

  // [신설] 원청사 수주 확정 / 프로젝트 승격 후 최종 외주처(우성/뉴몰드 등) 결정 확정 -> 3개 테이블 DB 일괄 동기화
  const handleConfirmOutsourceDecision = async () => {
    if (!selectedItem || !selectedItem.preReviewInfo) return;
    if (!decisionMoldVendor && !decisionMassVendor) {
      alert("최종 결정할 금형 또는 양산 외주처를 선택해주세요.");
      return;
    }
    if (
      !confirm(
        `[최종 외주 결정 확정]\n\n` +
        `견적번호: ${selectedItem.quotationNo}\n` +
        `• 최종 금형 외주처: ${decisionMoldVendor || "미선택"}\n` +
        `• 최종 양산 외주처: ${decisionMassVendor || "미선택"}\n\n` +
        `확정 시 원청사 견적, 금형/양산 외주 견적(수주확정) 및 프로젝트 관리대장 DB에 즉시 반영됩니다. 진행하시겠습니까?`
      )
    ) {
      return;
    }

    setIsSavingDecision(true);
    try {
      const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0];
      const updatedPreReview: PreOutsourceReviewInfo = {
        ...selectedItem.preReviewInfo,
        decidedMoldVendor: decisionMoldVendor || undefined,
        decidedMassVendor: decisionMassVendor || undefined,
        decidedAt: today,
        decisionStatus: "외주결정완료",
      };

      const decisionMemo: QuotationMemoItem = {
        id: `memo-dec-${Date.now()}`,
        author: "MPSI 영업/구매팀",
        content: `[수주 후 최종 외주 결정 완료]\n금형 외주처: ${decisionMoldVendor || "-"} / 양산 외주처: ${decisionMassVendor || "-"}`,
        createdAt: today,
      };

      const updatedPrime: PrimeQuotationItem = {
        ...selectedItem,
        preReviewInfo: updatedPreReview,
        memos: [decisionMemo, ...(selectedItem.memos || [])],
      };

      // 1. MpsiPrimeQuotation DB 업데이트
      await updateQuotationInDB(updatedPrime);

      // 2. MpsiMoldQuotation DB 수주확정 업데이트
      if (decisionMoldVendor && linkedMoldQuote) {
        const isInHouse = decisionMoldVendor.includes("자체");
        const matchedQuote = (linkedMoldQuote.vendorQuotes || []).find(
          (vq: any) => vq.vendorName === decisionMoldVendor
        );
        const updatedVendorQuotes = (linkedMoldQuote.vendorQuotes || []).map((vq: any) => ({
          ...vq,
          status: vq.vendorName === decisionMoldVendor ? "수주확정" : "반려/미성사",
        }));

        await fetch("/api/v1/mold-dev/quotations", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...linkedMoldQuote,
            status: isInHouse ? "자체진행" : "수주확정",
            productionType: isInHouse ? "IN_HOUSE" : "OUTSOURCING",
            selectedVendorName: decisionMoldVendor,
            vendorName: decisionMoldVendor,
            quoteAmountWon: matchedQuote?.totalAmountWon || linkedMoldQuote.quoteAmountWon || selectedItem.moldEstimateWon,
            vendorQuotes: updatedVendorQuotes,
          }),
        });
      }

      // 3. MpsiMassQuotation DB 수주확정 업데이트
      if (decisionMassVendor && linkedMassQuote) {
        const isInHouse = decisionMassVendor.includes("자체");
        const matchedQuote = (linkedMassQuote.vendorQuotes || []).find(
          (vq: any) => vq.vendorName === decisionMassVendor
        );
        const updatedVendorQuotes = (linkedMassQuote.vendorQuotes || []).map((vq: any) => ({
          ...vq,
          status: vq.vendorName === decisionMassVendor ? "수주확정" : "반려/미성사",
        }));

        await fetch("/api/v1/mass-prod/quotations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...linkedMassQuote,
            status: isInHouse ? "자체진행" : "양산계약확정",
            productionType: isInHouse ? "IN_HOUSE" : "OUTSOURCING",
            selectedVendorName: decisionMassVendor,
            vendorName: decisionMassVendor,
            finalUnitPrice: matchedQuote?.finalUnitPrice || linkedMassQuote.finalUnitPrice || selectedItem.partUnitPriceWon || 0,
            vendorQuotes: updatedVendorQuotes,
          }),
        });
      }

      // 4. 이미 프로젝트 승격 완료된 경우 ProjectMaster에도 외주처 즉시 동기화
      if (selectedItem.status === "프로젝트 승격" || selectedItem.officialProjectNo) {
        const pjtKey = selectedItem.officialProjectNo || selectedItem.projectNo;
        updateStep(pjtKey, {
          ...(decisionMoldVendor ? { moldVendor: decisionMoldVendor, moldProductionType: decisionMoldVendor.includes("자체") ? "IN_HOUSE" : "OUTSOURCING" } : {}),
          ...(decisionMassVendor ? { massVendor: decisionMassVendor, massProductionType: decisionMassVendor.includes("자체") ? "IN_HOUSE" : "OUTSOURCING" } : {}),
        });
      }

      setSelectedItem(updatedPrime);
      setData((prev) => prev.map((q) => (q.id === selectedItem.id ? updatedPrime : q)));
      await fetchLinkedOutsourceQuotes(updatedPrime);
      alert(`[${selectedItem.quotationNo}] 최종 외주 결정이 모든 DB 테이블에 반영되었습니다.`);
    } catch (e: any) {
      console.error("[Outsource Decision Error]", e);
      alert(`외주 결정 저장 중 오류가 발생했습니다: ${e?.message || e}`);
    } finally {
      setIsSavingDecision(false);
    }
  };

  const handleSelectProject = (pNo: string) => {
    setSelectedProjectNo(pNo);
    if (!pNo) return;

    const found = projects.find((p) => p.projectNo === pNo);
    if (found) {
      const pName = found.productName || "제품";
      const isLH_RH = pName.toUpperCase().includes("LH") || pName.toUpperCase().includes("RH") || pName.includes("양측");
      
      setNewForm((prev) => ({
        ...prev,
        projectName: found.projectName || prev.projectName,
        productName: found.productName || prev.productName,
        customerName: found.customerName || prev.customerName,
        productionVolume: found.orderQty ? `연간 ${found.orderQty.toLocaleString()}대` : prev.productionVolume,
        submissionDeadline: found.targetT1Date || prev.submissionDeadline,
        notes: found.notes || prev.notes,
        partPriceItems: isLH_RH ? [
          { id: `p-${Date.now()}-1`, side: "LH", partName: `${pName.replace(/LH\/RH/i, "").trim()} LH`.trim(), partNo: found.partNo ? `${found.partNo}-L` : "", unitPriceWon: 0 },
          { id: `p-${Date.now()}-2`, side: "RH", partName: `${pName.replace(/LH\/RH/i, "").trim()} RH`.trim(), partNo: found.partNo ? `${found.partNo}-R` : "", unitPriceWon: 0 },
        ] : [
          { id: `p-${Date.now()}-1`, side: "공용", partName: pName, partNo: found.partNo || "", unitPriceWon: 0 }
        ]
      }));
    }
  };

  // 수주확정 견적 ➔ 프로젝트 승격 핸들러 (Q26005-01 ➔ MI26005P0)
  const handlePromoteToProject = (item: PrimeQuotationItem) => {
    // 5. 프로젝트 승격이 되면, 견적번호 시작문자가 "Q"에서 "MI"로 변경되고 뒤의 차수(-01 등)는 "P0"로 전환된다 (예: Q26005-01 -> MI26005P0)
    const withoutDash = item.quotationNo.trim().replace(/-[a-zA-Z0-9]+$/, "");
    let officialPjtNo = withoutDash.toUpperCase().startsWith("Q")
      ? withoutDash.replace(/^Q/i, "MI")
      : (withoutDash.toUpperCase().startsWith("M") ? withoutDash : `MI${withoutDash}`);

    if (!/P\d+$/i.test(officialPjtNo)) {
      officialPjtNo = `${officialPjtNo}P0`;
    }

    // [요청 1] 프로젝트 관리대장에 동일한 프로젝트 번호가 이미 있는지 확인
    const isExistingInProjects = projects.some(
      (p) => p.projectNo?.toUpperCase() === officialPjtNo.toUpperCase()
    );

    if (isExistingInProjects) {
      const confirmOverwrite = confirm(
        `[프로젝트 번호 중복 확인]\n\n프로젝트 관리대장에 이미 동일한 프로젝트 번호 [${officialPjtNo}]가 존재합니다.\n\n해당 번호로 새로 등록하시겠습니까?`
      );
      if (!confirmOverwrite) {
        return;
      }
    } else {
      if (
        !confirm(
          `[프로젝트 승격 확인]\n\n견적 [${item.quotationNo}] 건을 정식 프로젝트 [${officialPjtNo}]로 승격하시겠습니까?\n\n승격 시:\n1) 견적 상태가 '프로젝트 승격'으로 전환됩니다.\n2) 견적번호가 '${item.quotationNo}'에서 정식 프로젝트번호 '${officialPjtNo}'로 변경됩니다.\n3) 프로젝트 관리대장에 자동 등록되어 외주처/생산 사양을 확정할 수 있습니다.`
        )
      ) {
        return;
      }
    }

    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0];

    // 1. 견적 데이터 갱신 (진행상태: '프로젝트 승격', 견적번호 시작문자 Q -> MI)
    const updatedItem: PrimeQuotationItem = {
      ...item,
      quotationNo: officialPjtNo,
      projectNo: officialPjtNo,
      officialProjectNo: officialPjtNo,
      status: "프로젝트 승격",
    };

    setData((prev) => prev.map((q) => (q.id === item.id ? updatedItem : q)));
    if (selectedItem?.id === item.id) {
      setSelectedItem(updatedItem);
    }
    updateQuotationInDB(updatedItem, item.quotationNo);

    // 2. 프로젝트 관리대장에 자동 추가 (품목 및 금형번호 자동 바인딩)
    const preservedQuoteNo = (item.quotationNo && item.quotationNo.toUpperCase().startsWith("Q"))
      ? item.quotationNo
      : deriveQuoteNoFromProjectNo(officialPjtNo);

    // [요구사항 1] 품목(품번) 자동 추출: 견적 품목단가표의 품번 또는 기초정보 품목 매칭 (정확 일치 1순위)
    let derivedPartNo = item.partPriceItems?.find((p) => p.partNo)?.partNo || "";
    if (!derivedPartNo && item.productName) {
      const normProd = item.productName.trim().toLowerCase();
      const exactProduct = registeredProducts.find(
        (rp) => (rp.itemName || "").trim().toLowerCase() === normProd
      );
      const matchedProduct =
        exactProduct ||
        [...registeredProducts]
          .filter((rp) => {
            const normRp = (rp.itemName || "").trim().toLowerCase();
            return normRp.length >= 2 && (normProd.includes(normRp) || normRp.includes(normProd));
          })
          .sort((a, b) => (b.itemName || "").length - (a.itemName || "").length)[0];

      if (matchedProduct?.itemCode) {
        derivedPartNo = matchedProduct.itemCode;
      }
    }

    // [요구사항 2] 금형번호 자동 생성: 프로젝트 번호(officialPjtNo, 예: MI26001P0)에서 'P' 이전까지만 추출 -> MI26001
    let derivedMoldNo = "";
    const pIdx = officialPjtNo.toUpperCase().indexOf("P");
    if (pIdx > 0) {
      derivedMoldNo = officialPjtNo.substring(0, pIdx);
    } else {
      derivedMoldNo = officialPjtNo;
    }

    addProject({
      projectNo: officialPjtNo,
      estimateNo: preservedQuoteNo, // 이전 Q 견적번호 보존
      projectName: item.projectName || "",
      productName: item.productName || "",
      customerName: item.customerName || "고객사",
      partNo: derivedPartNo, // 품목 자동 바인딩
      moldNo: derivedMoldNo, // 금형번호 자동 바인딩 (예: MI26001)
      moldDegree: "M1",
      changeType: "N001",
      moldProductionType: item.preReviewInfo?.decidedMoldVendor?.includes("자체") ? "IN_HOUSE" : "OUTSOURCING",
      moldVendor: item.preReviewInfo?.decidedMoldVendor || "", // 수주 후 외주 결정 시 자동 바인딩, 미결정 시 대기
      massProductionType: item.preReviewInfo?.decidedMassVendor?.includes("자체") ? "IN_HOUSE" : "OUTSOURCING",
      massVendor: item.preReviewInfo?.decidedMassVendor || "", // 수주 후 외주 결정 시 자동 바인딩
      cavity: "", // 기본 입력 제외
      material: "",
      partWeight: "",
      annualVolume: 0,
      machineTon: "",
      hrsSpec: "",
      moldMaterial: "",
      resinSpec: "",
      warrantyShots: 0,
      registeredDate: today,
      targetT1Date: "", // 기본 입력 제외
      moldDeliveryDate: "", // 기본 입력 제외
      targetMassDate: "", // 기본 입력 제외
      currentStep: 0, // 등록 대기 상태
      stepStatus: "진행중",
      stepNameCustom: "", // 기본 스텝명 제외
      trialDegree: "",
      trialCompletionRate: 0,
      facilityEvent: "가동대기",
      orderQty: 0,
      deliveredQty: 0,
      updatedAt: `${today} 09:00`,
      quotationStatus: "수주확정",
      isContractConfirmed: true,
      isQuotePending: false,
      isPromotedFromQuote: true,
      isRegistrationCompleted: false, // 등록 대기 플래그
      notes: `[원청사 견적 승격] 견적번호: ${item.quotationNo} -> 정식 프로젝트: ${officialPjtNo} 승격 완료`,
    });

    if (confirm(`[프로젝트 승격 완료]\n\n정식 프로젝트 [${officialPjtNo}]가 생성되어 프로젝트 관리대장에 등록되었습니다.\n프로젝트 관리대장(/portal/project)으로 이동하여 외주처 및 세부 생산 사양을 등록하시겠습니까?`)) {
      router.push(`/portal/project?highlight=${encodeURIComponent(officialPjtNo)}`);
    }
  };

  // [요청 3] 패밀리 금형 부품단가 행 추가/삭제/수정
  const handleAddPartPriceRow = () => {
    const currentLen = newForm.partPriceItems.length;
    const defaultSide = currentLen === 0 ? "LH" : currentLen === 1 ? "RH" : "공용";
    setNewForm(prev => ({
      ...prev,
      partPriceItems: [
        ...prev.partPriceItems,
        {
          id: `p-${Date.now()}`,
          side: defaultSide as any,
          partName: `${prev.productName || "부품"} ${defaultSide}`.trim(),
          partNo: "",
          unitPriceWon: 0
        }
      ]
    }));
  };

  const handleRemovePartPriceRow = (id: string) => {
    if (newForm.partPriceItems.length <= 1) {
      alert("최소 1개 이상의 부품 단가 항목이 필요합니다.");
      return;
    }
    setNewForm(prev => ({
      ...prev,
      partPriceItems: prev.partPriceItems.filter(p => p.id !== id)
    }));
  };

  const handleUpdatePartPriceRow = (id: string, updates: Partial<QuotationPartPriceItem>) => {
    setNewForm(prev => ({
      ...prev,
      partPriceItems: prev.partPriceItems.map(p => p.id === id ? { ...p, ...updates } : p)
    }));
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const detailFileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);

  // [요청 4] 신규 등록 시 견적제출파일 다중 업로드 핸들러 (서버 영구 보존 + 메모리 캐시)
  const handleNewFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploadingFiles(true);
    const newHistory: QuotationFileHistoryItem[] = [];
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0];

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const sizeStr = (f.size / (1024 * 1024)).toFixed(2) + " MB";
      const fileId = `f-${Date.now()}-${i}`;
      
      // 1. 메모리 캐시 저장
      uploadedFileBlobMap.set(fileId, { blob: f, fileName: f.name });

      // 2. 서버 uploads 디렉토리에 실제 원본 파일 영구 저장
      const uploadRes = await uploadFileToServer(f);

      newHistory.push({
        id: fileId,
        version: newForm.quotationFiles.length + i + 1,
        label: newForm.quotationFiles.length === 0 && i === 0 ? "최초 제출 견적" : `견적 제출서류 #${newForm.quotationFiles.length + i + 1}`,
        fileName: f.name,
        fileSize: uploadRes.fileSize || sizeStr,
        uploadedAt: today,
        author: newForm.mpsiAuthor || "MPSI 영업팀",
        changeReason: "신규 원청사 견적 등록 시 초기 첨부",
        fileUrl: uploadRes.fileUrl,
        downloadUrl: uploadRes.downloadUrl,
      });
    }

    setNewForm(prev => ({
      ...prev,
      quotationFiles: [...prev.quotationFiles, ...newHistory]
    }));
    setIsUploadingFiles(false);
  };

  // [요청 4] 상세 모달에서 견적제출파일 교체/갱신 (서버 영구 보존 및 버전 이력)
  const handleExecuteFileReplace = async () => {
    if (!selectedItem) return;
    if (!selectedReplaceFile) {
      alert("교체/추가할 신규 견적서 파일을 선택해주세요.");
      return;
    }
    if (!replaceReason.trim()) {
      alert("파일 교체 사유를 반드시 입력해주세요.\n(예: 고객사 구매팀 2차 CR 네고 단가 2.5% 인하 협의 반영 등)");
      return;
    }

    setIsUploadingFiles(true);
    const file = selectedReplaceFile;
    const sizeStr = (file.size / (1024 * 1024)).toFixed(2) + " MB";
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0];
    const newFileId = `f-${Date.now()}`;

    // 1. 메모리 캐시 저장
    uploadedFileBlobMap.set(newFileId, { blob: file, fileName: file.name });

    // 2. 서버 uploads 디렉토리에 실제 원본 파일 영구 저장
    const uploadRes = await uploadFileToServer(file);

    // 기존 단일 파일만 있고 quotationFiles 배열이 비어있던 경우 Rev 1 초기화
    let baseFiles = selectedItem.quotationFiles || [];
    if (baseFiles.length === 0 && selectedItem.quotationFileName) {
      baseFiles = [{
        id: `f-init-${Date.now()}`,
        version: 1,
        label: "최초 제출 견적",
        fileName: selectedItem.quotationFileName,
        fileSize: selectedItem.quotationFileSize || "3.0 MB",
        uploadedAt: selectedItem.quotationFileDate || today,
        author: selectedItem.mpsiAuthor || "MPSI 영업팀",
        changeReason: "원청사 RFQ 1차 공식 견적 제출",
        fileUrl: selectedItem.quotationFileUrl,
        downloadUrl: selectedItem.quotationDownloadUrl,
      }];
    }

    const nextVersion = baseFiles.length + 1;

    const newHistoryItem: QuotationFileHistoryItem = {
      id: newFileId,
      version: nextVersion,
      label: replaceLabel.trim() || `구매팀 네고 견적 (Rev ${nextVersion})`,
      fileName: file.name,
      fileSize: uploadRes.fileSize || sizeStr,
      uploadedAt: today,
      author: "MPSI",
      changeReason: replaceReason.trim(),
      fileUrl: uploadRes.fileUrl,
      downloadUrl: uploadRes.downloadUrl,
    };

    const updatedFiles = [...baseFiles, newHistoryItem];
    const updated: PrimeQuotationItem = {
      ...selectedItem,
      quotationFiles: updatedFiles,
      quotationFileName: file.name,
      quotationFileSize: uploadRes.fileSize || sizeStr,
      quotationFileDate: today,
      quotationFileUrl: uploadRes.fileUrl,
      quotationDownloadUrl: uploadRes.downloadUrl,
    };

    setSelectedItem(updated);
    setData(prev => prev.map(item => item.id === selectedItem.id ? updated : item));
    updateQuotationInDB(updated);
    setReplaceReason("");
    setReplaceLabel("");
    setSelectedReplaceFile(null);
    if (detailFileInputRef.current) {
      detailFileInputRef.current.value = "";
    }
    setIsReplaceFileFormOpen(false);
    setIsUploadingFiles(false);
    alert(`[${file.name}] 견적제출파일이 서버에 안전하게 등록되었습니다! (Rev.${nextVersion})\n다운로드 시 업로드하신 원본 파일이 온전하게 다운로드됩니다.`);
  };

  // 신규 원청사 견적 등록
  const handleSaveNewQuotation = () => {
    if (!newForm.quotationNo?.trim()) {
      alert("견적번호를 입력해주세요. (예: Q26001-01)");
      return;
    }
    if (!newForm.customerName?.trim() || !newForm.productName?.trim()) {
      alert("원청사(고객사명)와 제품명을 모두 입력해주세요.");
      return;
    }
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0];

    const initialMemos: QuotationMemoItem[] = [];
    if (newForm.initialMemo.trim()) {
      initialMemos.push({
        id: `memo-${Date.now()}`,
        author: newForm.mpsiAuthor || "MPSI 영업팀",
        content: newForm.initialMemo.trim(),
        createdAt: today,
      });
    }

    const assignedQuotationNo = newForm.quotationNo.trim();

    // 중복 견적번호 방지 검사 (견적 및 관리대장 전수 확인)
    const isDuplicateQuotation = data.some(
      (q) => q.quotationNo?.toUpperCase() === assignedQuotationNo.toUpperCase()
    );
    if (isDuplicateQuotation) {
      alert(`이미 등록된 견적번호 [${assignedQuotationNo}] 입니다.\n다른 견적번호를 입력해 주세요.`);
      return;
    }

    const newItem: PrimeQuotationItem = {
      id: Date.now(),
      quotationNo: assignedQuotationNo,
      customerName: newForm.customerName.trim(),
      customerDept: newForm.customerDept.trim(),
      customerManager: newForm.customerManager.trim(),
      customerContact: newForm.customerContact.trim(),
      customerEmail: newForm.customerEmail.trim(),
      projectNo: assignedQuotationNo,
      projectName: newForm.projectName.trim() || assignedQuotationNo,
      productName: newForm.productName.trim(),
      productionVolume: newForm.productionVolume.trim(),
      moldEstimateWon: Number(newForm.moldEstimateWon || 0),
      partUnitPriceWon: newForm.partPriceItems[0]?.unitPriceWon || 0,
      partPriceItems: newForm.partPriceItems,
      totalEstimateWon: 0,
      submissionDeadline: newForm.submissionDeadline || today,
      submittedDate: newForm.quotationFiles.length > 0 ? today : "",
      quotationFiles: newForm.quotationFiles,
      quotationFileName: newForm.quotationFiles[newForm.quotationFiles.length - 1]?.fileName || "",
      quotationFileSize: newForm.quotationFiles[newForm.quotationFiles.length - 1]?.fileSize || "",
      quotationFileDate: newForm.quotationFiles.length > 0 ? today : "",
      quotationFileUrl: newForm.quotationFiles[newForm.quotationFiles.length - 1]?.fileUrl || "",
      quotationDownloadUrl: newForm.quotationFiles[newForm.quotationFiles.length - 1]?.downloadUrl || "",
      status: newForm.quotationFiles.length > 0 ? "고객사제출완료" : "견적서작성중",
      mpsiAuthor: newForm.mpsiAuthor,
      notes: newForm.notes,
      memos: initialMemos,
    };

    setData([newItem, ...data]);
    saveQuotationToDB(newItem);
    setIsNewModalOpen(false);
    alert(`[${newItem.quotationNo}] 원청사 견적이 성공적으로 등록되었습니다.\n(고객사: ${newItem.customerName}, 제품: ${newItem.productName})\nPostgreSQL DB("MpsiPrimeQuotation")에 영구 보관됩니다.`);
  };

  // 메모 추가
  const handleAddMemo = () => {
    if (!newMemoText.trim() || !selectedItem) return;
    const now = new Date();
    const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split("T")[0];
    const timeStr = `${localDate} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const newMemoItem: QuotationMemoItem = {
      id: `memo-${Date.now()}`,
      author: "MPSI 영업담당",
      content: newMemoText.trim(),
      createdAt: timeStr,
    };

    const updated: PrimeQuotationItem = {
      ...selectedItem,
      memos: [newMemoItem, ...selectedItem.memos],
    };
    setSelectedItem(updated);
    setData((prev) => prev.map((item) => (item.id === selectedItem.id ? updated : item)));
    updateQuotationInDB(updated);
    setNewMemoText("");
  };

  // 상태 변경
  const handleUpdateStatus = (id: number, nextStatus: PrimeQuotationStatus) => {
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0];
    const updatedList = data.map((item) => {
      if (item.id === id) {
        // 프로젝트 마스터와도 상태 동기화
        if (nextStatus === "고객 답변 대기") {
          updateStep(item.projectNo, {
            quotationStatus: "고객 답변 대기",
            stepNameCustom: "고객 답변 대기",
            stepStatus: "진행중",
            isQuotePending: true,
          });
        } else if (nextStatus === "수주확정") {
          updateStep(item.projectNo, {
            quotationStatus: "수주확정",
            stepStatus: "진행중",
            isContractConfirmed: true,
            isQuotePending: false,
          });
          if (item.officialProjectNo && item.officialProjectNo !== item.projectNo) {
            updateStep(item.officialProjectNo, {
              quotationStatus: "수주확정",
              stepStatus: "진행중",
              isContractConfirmed: true,
              isQuotePending: false,
            });
          }
          if (item.quotationNo && item.quotationNo !== item.projectNo) {
            updateStep(item.quotationNo, {
              quotationStatus: "수주확정",
              stepStatus: "진행중",
              isContractConfirmed: true,
              isQuotePending: false,
            });
          }
        } else if (nextStatus === "실주/미체결") {
          updateStep(item.projectNo, {
            quotationStatus: "수주 미성사",
            stepNameCustom: "수주 미성사",
            stepStatus: "Fail(수정중)",
            isQuotePending: true,
          });
        }
        return {
          ...item,
          status: nextStatus,
          submittedDate: (nextStatus === "고객사제출완료" || nextStatus === "고객 답변 대기") && !item.submittedDate ? today : item.submittedDate,
        };
      }
      return item;
    });
    setData(updatedList);
    const targetItem = updatedList.find((item) => item.id === id);
    if (targetItem) {
      updateQuotationInDB(targetItem);
    }
    if (selectedItem && selectedItem.id === id) {
      setSelectedItem({
        ...selectedItem,
        status: nextStatus,
        submittedDate: (nextStatus === "고객사제출완료" || nextStatus === "고객 답변 대기") && !selectedItem.submittedDate ? today : selectedItem.submittedDate,
      });
    }
  };

  // 원청사 견적 삭제 핸들러 (화면 + PostgreSQL DB 영구 삭제)
  const handleDeleteQuotation = async (item: PrimeQuotationItem) => {
    if (
      !confirm(
        `[원청사 견적 삭제 확인]\n\n견적번호: [${item.quotationNo}]\n원청사: ${item.customerName}\n견적명: ${item.projectName || item.productName}\n\n해당 견적 데이터를 정말로 삭제하시겠습니까?\n(PostgreSQL DB 및 로컬 저장소에서 영구 삭제됩니다.)`
      )
    ) {
      return;
    }

    // 1. 화면 및 로컬 상태 삭제
    setData((prev) => prev.filter((q) => q.id !== item.id && q.quotationNo !== item.quotationNo));
    if (selectedItem?.id === item.id) {
      setSelectedItem(null);
      setIsDetailModalOpen(false);
    }

    // 2. PostgreSQL DB 삭제 API 호출
    try {
      await fetch(
        `/api/v1/prime-quotations?id=${item.id}&quotationNo=${encodeURIComponent(item.quotationNo)}`,
        { method: "DELETE" }
      );
    } catch (e) {
      console.error("[PrimeQuotation] Delete DB Error:", e);
    }
  };

  // 검색 필터링
  const filtered = data.filter((item) => {
    const matchKey = filterKeyword
      ? item.quotationNo.toLowerCase().includes(filterKeyword.toLowerCase()) ||
        item.customerName.toLowerCase().includes(filterKeyword.toLowerCase()) ||
        item.projectNo.toLowerCase().includes(filterKeyword.toLowerCase()) ||
        item.productName.toLowerCase().includes(filterKeyword.toLowerCase())
      : true;

    const matchCust = filterCustomer !== "ALL" ? item.customerName.includes(filterCustomer) : true;
    const matchStatus = filterStatus !== "ALL" ? item.status === filterStatus : true;
    const matchDate = isWithinDateRange(item.submittedDate || item.submissionDeadline, filterDateFrom, filterDateTo);

    return matchKey && matchCust && matchStatus && matchDate;
  });

  // 검색 초기화
  const handleReset = () => {
    setFilterKeyword("");
    setFilterCustomer("ALL");
    setFilterStatus("ALL");
    setFilterDateFrom("");
    setFilterDateTo("");
    setSelectedDatePreset("all");
  };

  // 상태 배지 렌더러
  const renderStatusBadge = (status: PrimeQuotationStatus) => {
    switch (status) {
      case "견적요청접수":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-100 text-zinc-700 border border-zinc-300">요청접수</span>;
      case "외주사전검토중":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-100 text-violet-800 border border-violet-300">외주사전검토중</span>;
      case "견적서작성중":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">작성중</span>;
      case "고객사제출완료":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-300">제출완료</span>;
      case "원청사협의중":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-300">단가협의중</span>;
      case "고객 답변 대기":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">고객 답변 대기</span>;
      case "수주확정":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1"><Check className="h-3 w-3" />수주확정</span>;
      case "프로젝트 승격":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300 flex items-center gap-1"><ArrowUpRight className="h-3 w-3 text-indigo-600" />프로젝트 승격</span>;
      case "실주/미체결":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">실주</span>;
    }
  };

  return (
    <div className="flex flex-col gap-3 text-xs">
      {/* KPI 카드 */}
      {/* <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <div className="bg-white dark:bg-zinc-900 border rounded-md p-2.5 flex items-center justify-between shadow-xs">
          <div>
            <div className="text-[11px] text-zinc-500">원청사 총 견적건수</div>
            <div className="text-lg font-bold font-mono text-zinc-900 dark:text-zinc-100">{data.length}건</div>
          </div>
          <div className="h-8 w-8 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center">
            <Building2 className="h-4 w-4" />
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900 border rounded-md p-2.5 flex items-center justify-between shadow-xs">
          <div>
            <div className="text-[11px] text-zinc-500">견적 작성 / 검토중</div>
            <div className="text-lg font-bold font-mono text-amber-600">
              {data.filter((d) => d.status === "견적서작성중" || d.status === "견적요청접수").length}건
            </div>
          </div>
          <div className="h-8 w-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
            <Clock className="h-4 w-4" />
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900 border rounded-md p-2.5 flex items-center justify-between shadow-xs">
          <div>
            <div className="text-[11px] text-zinc-500">원청사 제출완료 / 협의중</div>
            <div className="text-lg font-bold font-mono text-purple-600">
              {data.filter((d) => d.status === "고객사제출완료" || d.status === "원청사협의중").length}건
            </div>
          </div>
          <div className="h-8 w-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center">
            <Send className="h-4 w-4" />
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900 border rounded-md p-2.5 flex items-center justify-between shadow-xs">
          <div>
            <div className="text-[11px] text-zinc-500">최종 수주확정</div>
            <div className="text-lg font-bold font-mono text-emerald-600">
              {data.filter((d) => d.status === "수주확정").length}건
            </div>
          </div>
          <div className="h-8 w-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>
      </div> */}

      {/* 1. 상단 검색 조건 필터 영역 */}
      <div className="bg-white dark:bg-zinc-900 border rounded-md p-3 shadow-xs flex flex-col gap-2">
        {/* 조회기간 필터 */}
        <div className="pb-2 border-b border-zinc-100 dark:border-zinc-800">
          <DateRangeFilter
            label="조회 기간 (제출일/마감일)"
            startDate={filterDateFrom}
            endDate={filterDateTo}
            onChange={(start, end, preset) => {
              setFilterDateFrom(start);
              setFilterDateTo(end);
              if (preset) setSelectedDatePreset(preset);
            }}
            selectedPreset={selectedDatePreset}
            onPresetChange={setSelectedDatePreset}
          />
        </div>

        {/* 상세 조건 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
          <div className="flex flex-col gap-1">
            <span className="text-zinc-600 dark:text-zinc-400 font-medium">검색어 (견적번호/원청사/PJT/제품명)</span>
            <Input 
              value={filterKeyword}
              onChange={(e) => setFilterKeyword(e.target.value)}
              placeholder="검색어 입력"
              className="h-7 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-zinc-600 dark:text-zinc-400 font-medium">원청사</span>
            <select 
              value={filterCustomer}
              onChange={(e) => setFilterCustomer(e.target.value)}
              className="h-7 rounded-md border bg-transparent px-2 text-xs font-bold"
            >
              <option value="ALL">전체 원청사</option>
              {CUSTOMER_OPTIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-zinc-600 dark:text-zinc-400 font-medium">진행 상태</span>
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-7 rounded-md border bg-transparent px-2 text-xs"
            >
              <option value="ALL">전체 상태</option>
              <option value="견적요청접수">견적요청접수</option>
              <option value="외주사전검토중">외주사전검토중</option>
              <option value="견적서작성중">견적서작성중</option>
              <option value="고객사제출완료">고객사제출완료</option>
              <option value="원청사협의중">원청사협의중</option>
              <option value="고객 답변 대기">고객 답변 대기</option>
              <option value="수주확정">수주확정</option>
              <option value="실주/미체결">실주/미체결</option>
            </select>
          </div>
          <div className="col-span-2 flex items-end justify-end gap-1.5">
            <Button onClick={() => {}} className="h-7 px-4 bg-sky-600 hover:bg-sky-700 text-white gap-1 text-xs">
              <Search className="h-3.5 w-3.5" />
              검색
            </Button>
            <Button onClick={handleReset} variant="outline" className="h-7 px-3 gap-1 text-xs text-zinc-600">
              <RefreshCw className="h-3.5 w-3.5" />
              초기화
            </Button>
          </div>
        </div>
      </div>

      {/* 2. 메인 견적 목록 테이블 */}
      <div className="bg-white dark:bg-zinc-900 border rounded-md shadow-xs overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-3 py-2 bg-zinc-50 dark:bg-zinc-800/50 border-b">
          <div className="flex items-center gap-2 font-bold text-zinc-800 dark:text-zinc-100">
            <Building2 className="h-4 w-4 text-sky-600" />
            <span>원청사 견적 관리대장 (MPSI ↔ 원청사 제출 및 수주 관리)</span>
            <span className="text-[11px] font-normal text-zinc-500 ml-1">
              (총 <b className="text-sky-600 font-mono">{filtered.length}</b>건)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              onClick={handleOpenPreReviewModal}
              className="h-7 px-3 bg-violet-600 hover:bg-violet-700 text-white text-xs gap-1 shadow-2xs"
              title="우성/뉴몰드 등 외주처에 사전 견적 검토를 먼저 의뢰한 뒤 원청사 제출 및 수주 후 외주 결정 진행"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              견적 검토후 견적등록
            </Button>
            <Button 
              onClick={() => alert("원청사 견적 목록이 Excel 파일로 다운로드되었습니다.")}
              variant="outline" 
              className="h-7 px-2.5 text-xs gap-1 text-zinc-600"
            >
              <Download className="h-3.5 w-3.5" />
              엑셀 다운로드
            </Button>
            <Button 
              onClick={handleOpenNewModal}
              className="h-7 px-3 bg-sky-600 hover:bg-sky-700 text-white text-xs gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              신규 원청사 견적 등록
            </Button>
          </div>
        </div>

        {/* 테이블 */}
        <div className="overflow-x-auto max-h-[calc(100vh-340px)] overflow-y-auto">
          <table className="w-full border-collapse text-left border-spacing-0 whitespace-nowrap">
            <thead className="sticky top-0 bg-[#2d3748] text-white text-[11px] z-10">
              <tr>
                <th className="p-1.5 w-10 text-center border-r border-slate-600">No</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[130px]">견적번호 (PJT 번호)</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[140px]">원청사</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[100px]">원청사 담당자</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[130px]">견적명</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[160px]">제품명</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[105px] text-right">금형 견적가</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[125px] text-right">부품 단가 (패밀리/EA)</th>
                {/* [요청 4] 제목을 '견적제출파일'로 변경 */}
                <th className="p-1.5 border-r border-slate-600 min-w-[150px]">견적제출파일</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[90px] text-center">등록일자</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[90px] text-center">제출 마감일</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[90px] text-center">실제 제출일</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[85px] text-center">진행상태</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[80px] text-center">상세/메모</th>
                <th className="p-1.5 border-r border-slate-600 min-w-[95px] text-center">승격 관리</th>
                <th className="p-1.5 min-w-[55px] text-center">삭제</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px]">
              {filtered.map((row, idx) => (
                <tr key={row.id} className="hover:bg-sky-50/50 dark:hover:bg-zinc-800/60 transition-colors odd:bg-white even:bg-zinc-50/40 dark:odd:bg-zinc-900 dark:even:bg-zinc-900/50">
                  <td className="p-1.5 text-center font-mono text-zinc-400 border-r">{idx + 1}</td>
                  
                  {/* [요청 1 & 2] 견적번호 = PJT번호 및 수주확정 시 승격된 정식 PJT 번호(MI26001P0) 양방향 표기 */}
                  <td className="p-1.5 border-r font-mono">
                    <span className="font-bold text-sky-700 dark:text-sky-400">{row.quotationNo}</span>
                    {row.reviewMode === "PRE_OUTSOURCE_REVIEW" && row.preReviewInfo && (
                      <div className="mt-0.5 flex flex-wrap gap-0.5">
                        <span
                          className={`px-1.5 py-0.2 rounded font-sans font-bold text-[9px] border inline-flex items-center gap-0.5 ${
                            row.preReviewInfo.decisionStatus === "외주결정완료"
                              ? "bg-teal-100 text-teal-800 border-teal-300"
                              : "bg-violet-100 text-violet-800 border-violet-300"
                          }`}
                          title="우성/뉴몰드 사전 견적 검토 선의뢰 케이스"
                        >
                          {row.preReviewInfo.decisionStatus === "외주결정완료" ? "외주결정완료" : "외주사전검토"}
                        </span>
                      </div>
                    )}
                    {row.officialProjectNo && row.officialProjectNo !== row.quotationNo && (
                      <div className="mt-0.5">
                        <span 
                          className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-[9px] border border-emerald-300 dark:border-emerald-700 inline-flex items-center gap-0.5 shadow-2xs cursor-pointer hover:bg-emerald-200"
                          title="수주 확정으로 승격된 정식 프로젝트 관리번호 (프로젝트 대장 연동)"
                          onClick={() => alert(`[${row.quotationNo}] 건은 수주 확정되어 정식 프로젝트 [${row.officialProjectNo}]로 승격 진행 중입니다.`)}
                        >
                          <span className="font-sans">승격:</span>
                          <span className="font-mono">{row.officialProjectNo}</span>
                        </span>
                      </div>
                    )}
                  </td>
                  
                  <td className="p-1.5 border-r font-bold text-zinc-900 dark:text-zinc-100">{row.customerName}</td>
                  <td className="p-1.5 border-r text-zinc-600">
                    <span className="font-medium text-zinc-800">{row.customerManager}</span>
                    {row.customerDept && <span className="text-[10px] text-zinc-400 ml-1">({row.customerDept})</span>}
                  </td>
                  <td className="p-1.5 border-r font-medium truncate max-w-[130px]" title={row.projectName}>{row.projectName}</td>
                  <td className="p-1.5 border-r font-bold text-zinc-900 dark:text-zinc-100 truncate max-w-[160px]" title={row.productName}>{row.productName}</td>
                  <td className="p-1.5 border-r text-right font-mono">
                    {row.moldEstimateWon > 0 ? `${row.moldEstimateWon.toLocaleString()}원` : "-"}
                  </td>

                  {/* [요청 3] 패밀리 금형(Family Mold, LH/RH) 개별 부품단가 독립 표기 */}
                  <td className="p-1.5 border-r text-right font-mono">
                    {row.partPriceItems && row.partPriceItems.length > 1 ? (
                      <div className="flex flex-col gap-0.5 text-[10px]">
                        {row.partPriceItems.map((p, pIdx) => {
                          const pSide = p.side || (p as any).type?.replace(/\s*\(.*\)/, "") || "공용";
                          const pPrice = typeof p.unitPriceWon === "number" ? p.unitPriceWon : (Number((p as any).price) || 0);
                          const pKey = p.id || `ppi-${row.quotationNo || row.id || "row"}-${pIdx}`;
                          return (
                            <div key={pKey} className="flex items-center justify-end gap-1">
                              <span className={`px-1 py-0.2 rounded font-bold text-[9px] ${
                                pSide === "LH" ? "bg-blue-100 text-blue-800 border border-blue-200" :
                                pSide === "RH" ? "bg-amber-100 text-amber-800 border border-amber-200" :
                                "bg-zinc-100 text-zinc-700 border border-zinc-200"
                              }`}>
                                {pSide}
                              </span>
                              <span className="font-bold text-zinc-800 dark:text-zinc-200">
                                {pPrice > 0 ? `${pPrice.toLocaleString()}원` : "-"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ) : row.partPriceItems && row.partPriceItems.length === 1 ? (
                      (() => {
                        const singlePrice = typeof row.partPriceItems[0].unitPriceWon === "number" 
                          ? row.partPriceItems[0].unitPriceWon 
                          : (Number((row.partPriceItems[0] as any).price) || 0);
                        return <span>{singlePrice > 0 ? `${singlePrice.toLocaleString()}원` : "-"}</span>;
                      })()
                    ) : row.partUnitPriceWon ? (
                      <span>{row.partUnitPriceWon.toLocaleString()}원</span>
                    ) : (
                      "-"
                    )}
                  </td>

                  {/* [요청 4] 견적제출파일 다중 업로드 및 버전(최초 vs 네고 최종본) 이력 표시 */}
                  <td className="p-1.5 border-r font-mono text-[10px]">
                    {row.quotationFiles && row.quotationFiles.length > 0 ? (
                      <div 
                        className="flex items-center gap-1 text-sky-600 hover:underline cursor-pointer"
                        onClick={() => { setSelectedItem(row); setIsDetailModalOpen(true); }}
                        title={`총 ${row.quotationFiles.length}건 견적제출파일 (클릭 시 상세/이력 확인)`}
                      >
                        <Paperclip className="h-3 w-3 shrink-0 text-sky-600" />
                        <span className="truncate max-w-[100px]">
                          {row.quotationFiles[row.quotationFiles.length - 1].fileName}
                        </span>
                        {row.quotationFiles.length > 1 && (
                          <span className="px-1 py-0.2 rounded bg-amber-100 text-amber-800 font-bold text-[9px] shrink-0 border border-amber-300">
                            Rev.{row.quotationFiles.length}
                          </span>
                        )}
                      </div>
                    ) : row.quotationFileName ? (
                      <div className="flex items-center gap-1 text-sky-600 hover:underline cursor-pointer" onClick={() => { setSelectedItem(row); setIsDetailModalOpen(true); }}>
                        <Paperclip className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[120px]">{row.quotationFileName}</span>
                      </div>
                    ) : (
                      <span className="text-zinc-400">견적제출파일 없음</span>
                    )}
                  </td>

                  <td className="p-1.5 border-r text-center font-mono text-zinc-500">{row.submittedDate || row.submissionDeadline || "-"}</td>
                  <td className="p-1.5 border-r text-center font-mono text-zinc-500">{row.submissionDeadline}</td>
                  <td className="p-1.5 border-r text-center font-mono font-bold text-sky-700">{row.submittedDate || "-"}</td>
                  <td className="p-1.5 border-r text-center">{renderStatusBadge(row.status)}</td>
                  <td className="p-1.5 border-r text-center">
                    <Button 
                      onClick={() => { setSelectedItem(row); setIsDetailModalOpen(true); }}
                      size="xs" 
                      variant="outline" 
                      className="h-6 px-2 text-[10px] gap-1 text-sky-700 border-sky-300 hover:bg-sky-50"
                    >
                      <Eye className="h-3 w-3" />
                      상세/메모
                    </Button>
                  </td>
                  <td className="p-1.5 border-r text-center">
                    {row.status === "수주확정" ? (
                      <Button
                        onClick={() => handlePromoteToProject(row)}
                        size="xs"
                        className="h-6 px-2 text-[10px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white gap-1 shadow-xs animate-pulse"
                        title="정식 프로젝트로 승격 (MI 번호 부여 및 관리대장 연동)"
                      >
                        <ArrowUpRight className="h-3 w-3" />
                        프로젝트 승격
                      </Button>
                    ) : row.status === "프로젝트 승격" ? (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        승격완료
                      </span>
                    ) : (
                      <span className="text-zinc-400 text-[10px] font-mono">-</span>
                    )}
                  </td>
                  <td className="p-1.5 text-center">
                    <Button
                      onClick={() => handleDeleteQuotation(row)}
                      size="xs"
                      variant="outline"
                      className="h-6 px-1.5 text-[10px] text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-400 gap-0.5 font-medium"
                      title="견적 삭제"
                    >
                      <Trash2 className="h-3 w-3" />
                      삭제
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3-0. [신설] 견적 검토후 견적등록 모달 (우성/뉴몰드 선의뢰 -> 고객사 제출 -> 수주 후 외주 결정) */}
      {isPreReviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
          <div className="bg-white dark:bg-zinc-900 border rounded-lg shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between px-4 py-3 bg-violet-50 dark:bg-violet-950/40 border-b border-violet-200 dark:border-violet-800">
              <div className="flex items-center gap-2 font-bold text-sm text-violet-900 dark:text-violet-200">
                <ClipboardCheck className="h-4 w-4 text-violet-600" />
                <span>견적 검토후 견적등록 (외주 사전 견적 의뢰 ➔ 고객사 제출 ➔ 수주 후 외주 결정)</span>
              </div>
              <button onClick={() => setIsPreReviewModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex flex-col gap-3 text-xs">
              {/* 4단계 프로세스 안내 배너 */}
              <div className="p-2.5 rounded-md bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 flex items-center justify-between gap-1 text-[11px] flex-wrap">
                <span className="font-bold text-violet-800 dark:text-violet-300">① 우성/뉴몰드 사전 의뢰</span>
                <ArrowRight className="h-3 w-3 text-violet-400" />
                <span className="text-zinc-600 dark:text-zinc-300">② 회신 검토·원청사 제출</span>
                <ArrowRight className="h-3 w-3 text-violet-400" />
                <span className="text-zinc-600 dark:text-zinc-300">③ 원청사 수주/승격</span>
                <ArrowRight className="h-3 w-3 text-violet-400" />
                <span className="text-zinc-600 dark:text-zinc-300">④ 최종 외주 결정</span>
              </div>

              {/* 1. 원청사 및 기본 정보 */}
              <div className="border rounded-md p-3 flex flex-col gap-2.5 bg-zinc-50/40 dark:bg-zinc-800/30">
                <div className="font-bold text-zinc-800 dark:text-zinc-100 flex items-center gap-1.5 border-b pb-1.5">
                  <Building2 className="h-3.5 w-3.5 text-sky-600" />
                  <span>1. 원청사 및 프로젝트 기본 정보</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">견적번호 (자동 채번) *</label>
                    <Input
                      value={preReviewForm.quotationNo}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, quotationNo: e.target.value })}
                      className="h-7 text-xs font-mono font-bold text-sky-700"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">원청사 (고객사) *</label>
                    <select
                      value={preReviewForm.customerName}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, customerName: e.target.value })}
                      className="w-full h-7 rounded-md border bg-white dark:bg-zinc-900 px-2 text-xs font-bold"
                    >
                      {CUSTOMER_OPTIONS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">원청사 제출 마감일</label>
                    <Input
                      type="date"
                      value={preReviewForm.submissionDeadline}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, submissionDeadline: e.target.value })}
                      className="h-7 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">담당부서</label>
                    <Input
                      value={preReviewForm.customerDept}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, customerDept: e.target.value })}
                      placeholder="예: 바디의장개발팀"
                      className="h-7 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">원청사 담당자</label>
                    <Input
                      value={preReviewForm.customerManager}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, customerManager: e.target.value })}
                      placeholder="담당자명"
                      className="h-7 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">연락처</label>
                    <Input
                      value={preReviewForm.customerContact}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, customerContact: e.target.value })}
                      placeholder="010-0000-0000"
                      className="h-7 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">견적명 (차종/프로젝트명)</label>
                    <Input
                      value={preReviewForm.projectName}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, projectName: e.target.value })}
                      placeholder="예: 현대 NX5 센터콘솔 모듈"
                      className="h-7 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">제품명 *</label>
                    <select
                      value={registeredProducts.some((p) => p.itemName === preReviewForm.productName) ? preReviewForm.productName : "DIRECT"}
                      onChange={(e) => {
                        if (e.target.value !== "DIRECT") {
                          setPreReviewForm({ ...preReviewForm, productName: e.target.value });
                        }
                      }}
                      className="w-full h-7 rounded-md border bg-white dark:bg-zinc-900 px-2 text-xs mb-1"
                    >
                      <option value="DIRECT">-- 직접 입력 또는 기초정보 선택 --</option>
                      {registeredProducts.map((p) => (
                        <option key={p.itemCode} value={p.itemName}>{p.itemName} ({p.itemCode})</option>
                      ))}
                    </select>
                    <Input
                      value={preReviewForm.productName}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, productName: e.target.value })}
                      placeholder="제품명 직접 입력"
                      className="h-7 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">예상 양산 수량</label>
                    <Input
                      value={preReviewForm.productionVolume}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, productionVolume: e.target.value })}
                      placeholder="예: 연간 100,000대"
                      className="h-7 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* 2. 사전 견적 검토 의뢰 외주처 선택 (우성 / 뉴몰드 등 DB 연동) */}
              <div className="border border-violet-200 dark:border-violet-800 rounded-md p-3 flex flex-col gap-2.5 bg-violet-50/30 dark:bg-violet-950/20">
                <div className="font-bold text-violet-900 dark:text-violet-200 flex items-center justify-between border-b border-violet-200/70 pb-1.5">
                  <div className="flex items-center gap-1.5">
                    <Wrench className="h-3.5 w-3.5 text-violet-600" />
                    <span>2. 사전 견적 검토 의뢰 외주처 선택 (협력사 포털 DB 즉시 발행)</span>
                  </div>
                  <span className="text-[10px] font-normal text-violet-600">복수 선택 가능</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* 금형 외주처 */}
                  <div className="p-2.5 rounded border bg-white dark:bg-zinc-900 flex flex-col gap-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-zinc-800 dark:text-zinc-200 text-[11px]">
                      <Wrench className="h-3 w-3 text-purple-600" />
                      <span>금형 제작 사전 의뢰처 (MpsiMoldQuotation)</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-0.5">
                      {dbMoldVendors.length === 0 ? (
                        <span className="text-[11px] text-zinc-400">등록된 금형 협력사가 없습니다.</span>
                      ) : (
                        dbMoldVendors.map((vendor) => {
                          const checked = preReviewForm.moldVendors.includes(vendor.name);
                          return (
                            <button
                              key={vendor.id}
                              type="button"
                              onClick={() => togglePreReviewVendor("mold", vendor.name)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors flex items-center gap-1 ${
                                checked
                                  ? "bg-purple-600 text-white border-purple-700 shadow-2xs"
                                  : "bg-zinc-50 text-zinc-700 border-zinc-300 hover:bg-purple-50"
                              }`}
                            >
                              {checked && <Check className="h-3 w-3" />}
                              <span>{vendor.name}</span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* 양산 외주처 */}
                  <div className="p-2.5 rounded border bg-white dark:bg-zinc-900 flex flex-col gap-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-zinc-800 dark:text-zinc-200 text-[11px]">
                      <Factory className="h-3 w-3 text-emerald-600" />
                      <span>양산 사출 사전 의뢰처 (MpsiMassQuotation)</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-0.5">
                      {dbMassVendors.length === 0 ? (
                        <span className="text-[11px] text-zinc-400">등록된 양산 협력사가 없습니다.</span>
                      ) : (
                        dbMassVendors.map((vendor) => {
                          const checked = preReviewForm.massVendors.includes(vendor.name);
                          return (
                            <button
                              key={vendor.id}
                              type="button"
                              onClick={() => togglePreReviewVendor("mass", vendor.name)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors flex items-center gap-1 ${
                                checked
                                  ? "bg-emerald-600 text-white border-emerald-700 shadow-2xs"
                                  : "bg-zinc-50 text-zinc-700 border-zinc-300 hover:bg-emerald-50"
                              }`}
                            >
                              {checked && <Check className="h-3 w-3" />}
                              <span>{vendor.name}</span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* 참고 기술 사양 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">Cavity 사양</label>
                    <Input
                      value={preReviewForm.cavity}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, cavity: e.target.value })}
                      placeholder="예: 1*2 Cavity (LH/RH)"
                      className="h-7 text-xs bg-white dark:bg-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">적용 수지 (Resin)</label>
                    <Input
                      value={preReviewForm.resin}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, resin: e.target.value })}
                      placeholder="예: PP-TD20 / ABS"
                      className="h-7 text-xs bg-white dark:bg-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">목표 T1 일정</label>
                    <Input
                      type="date"
                      value={preReviewForm.targetT1Date}
                      onChange={(e) => setPreReviewForm({ ...preReviewForm, targetT1Date: e.target.value })}
                      className="h-7 text-xs bg-white dark:bg-zinc-900"
                    />
                  </div>
                </div>
              </div>

              {/* 3. 기술자료/도면 첨부 및 요청 메모 */}
              <div className="border rounded-md p-3 flex flex-col gap-2 bg-white dark:bg-zinc-900">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-zinc-800 dark:text-zinc-100 flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 text-sky-600" />
                    <span>3. 사전 검토용 기술자료 / 도면 첨부 (선택)</span>
                  </span>
                  <input
                    ref={preReviewFileInputRef}
                    type="file"
                    multiple
                    onChange={handlePreReviewFilesUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={isUploadingPreReviewFiles}
                    onClick={() => preReviewFileInputRef.current?.click()}
                    className="h-6 px-2.5 text-[11px] gap-1 border-violet-300 text-violet-700 hover:bg-violet-50"
                  >
                    <Upload className="h-3 w-3" />
                    {isUploadingPreReviewFiles ? "업로드 중..." : "도면/사양서 첨부 (+)"}
                  </Button>
                </div>

                {preReviewForm.specFiles.length > 0 && (
                  <div className="flex flex-col gap-1">
                    {preReviewForm.specFiles.map((sf, idx) => (
                      <div key={sf.id} className="flex items-center justify-between px-2 py-1 rounded bg-zinc-50 border text-[11px]">
                        <div className="flex items-center gap-1.5 truncate">
                          <FileText className="h-3 w-3 text-violet-600 shrink-0" />
                          <span className="truncate font-medium">{sf.fileName}</span>
                          <span className="text-[10px] text-zinc-400">({sf.fileSize})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPreReviewForm((prev) => ({
                              ...prev,
                              specFiles: prev.specFiles.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-rose-500 hover:text-rose-700 ml-2"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label className="text-zinc-600 font-medium block mb-1">외주처 전달 검토 요청사항</label>
                  <textarea
                    value={preReviewForm.reviewMemo}
                    onChange={(e) => setPreReviewForm({ ...preReviewForm, reviewMemo: e.target.value })}
                    placeholder="예: 원청사 1차 RFQ 검토 건입니다. 우성정공은 금형비/제작일수, 뉴몰드는 사출단가/CT 회신 부탁드립니다. (수주 확정 후 최종 외주 결정 예정)"
                    className="w-full h-16 p-2 rounded-md border text-xs bg-transparent"
                  />
                </div>
              </div>
            </div>

            <div className="px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border-t flex items-center justify-between gap-2">
              <span className="text-[11px] text-zinc-500">
                등록 시 원청사 견적 + 선택된 외주처 DB에 동시 저장됩니다.
              </span>
              <div className="flex items-center gap-2">
                <Button onClick={() => setIsPreReviewModalOpen(false)} variant="outline" className="h-7 text-xs">
                  취소
                </Button>
                <Button
                  onClick={handleSavePreReviewQuotation}
                  disabled={isSubmittingPreReview || isUploadingPreReviewFiles}
                  className="h-7 text-xs bg-violet-600 hover:bg-violet-700 text-white gap-1"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isSubmittingPreReview ? "DB 저장 및 의뢰 중..." : "사전 견적 의뢰 및 견적 등록"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. 신규 원청사 견적 등록 모달 */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
          <div className="bg-white dark:bg-zinc-900 border rounded-lg shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border-b">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Building2 className="h-4 w-4 text-sky-600" />
                <span>신규 원청사 견적 등록 (MPSI ↔ 고객사 제출 관리)</span>
              </div>
              <button onClick={() => setIsNewModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex flex-col gap-4 text-xs">
              {/* 프로젝트 및 품목 정보 (직접 입력 및 Q 자동 채번) */}
              <div className="grid grid-cols-2 gap-2.5 border rounded-md p-3 bg-zinc-50/40 dark:bg-zinc-800/20">
                <div>
                  <label className="text-zinc-600 font-bold block mb-0.5">
                    견적번호 (Q 채번) <span className="text-[10px] text-sky-600 font-normal">(자동 채번 / 수정 가능)</span>
                  </label>
                  <Input 
                    value={newForm.quotationNo}
                    onChange={(e) => setNewForm({ ...newForm, quotationNo: e.target.value, projectNo: e.target.value })}
                    placeholder="예: Q26001-01"
                    className="h-7 text-xs font-mono font-bold bg-white text-sky-800 dark:text-sky-300 border-sky-300"
                  />
                </div>
                <div>
                  <label className="text-zinc-600 font-bold block mb-0.5">
                    원청사 (고객사명) <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-1">
                    <select
                      value={CUSTOMER_OPTIONS.includes(newForm.customerName) ? newForm.customerName : "DIRECT"}
                      onChange={(e) => {
                        if (e.target.value !== "DIRECT") {
                          setNewForm({ ...newForm, customerName: e.target.value });
                        }
                      }}
                      className="h-7 rounded border bg-white dark:bg-zinc-900 px-2 text-xs font-medium w-1/2"
                    >
                      {CUSTOMER_OPTIONS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                      <option value="DIRECT">직접 입력</option>
                    </select>
                    <Input 
                      value={newForm.customerName}
                      onChange={(e) => setNewForm({ ...newForm, customerName: e.target.value })}
                      placeholder="원청 고객사명"
                      className="h-7 text-xs font-bold bg-white flex-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-zinc-600 font-bold block mb-0.5">
                    견적명
                  </label>
                  <Input 
                    value={newForm.projectName}
                    onChange={(e) => setNewForm({ ...newForm, projectName: e.target.value })}
                    placeholder="예: 현대 NT5 도어 트림 모듈"
                    className="h-7 text-xs font-bold bg-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-600 font-bold block mb-0.5">
                    제품명(품목명) <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-1">
                    <select
                      value={registeredProducts.some((p) => p.itemName === newForm.productName) ? newForm.productName : (newForm.productName ? "DIRECT" : "")}
                      onChange={(e) => handleSelectProduct(e.target.value)}
                      className="h-7 rounded border bg-white dark:bg-zinc-900 px-2 text-xs font-medium w-1/2"
                    >
                      <option value="">제품 선택 (기초정보)</option>
                      {registeredProducts.map((p) => (
                        <option key={p.itemCode || p.itemName} value={p.itemName}>
                          {p.itemName}
                        </option>
                      ))}
                      <option value="DIRECT">직접 입력</option>
                    </select>
                    <Input 
                      value={newForm.productName}
                      onChange={(e) => setNewForm({ ...newForm, productName: e.target.value })}
                      placeholder="예: Front Door Upper Cover LH/RH"
                      className="h-7 text-xs font-bold bg-white flex-1"
                    />
                  </div>
                </div>
              </div>

              {/* 원청사(고객사) 담당자 정보 */}
              <div className="border rounded-md p-3 flex flex-col gap-2 bg-sky-50/30">
                <div className="font-bold text-sky-900 dark:text-sky-300 flex items-center gap-1.5 pb-1 border-b border-sky-200">
                  <User className="h-3.5 w-3.5 text-sky-600" />
                  <span>원청사(고객사) 담당자 및 협의 채널</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-zinc-600 font-medium block mb-0.5">고객사 담당 부서</label>
                    <Input 
                      value={newForm.customerDept}
                      onChange={(e) => setNewForm({ ...newForm, customerDept: e.target.value })}
                      placeholder="예: 바디설계팀, 구매기획부"
                      className="h-7 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-0.5">담당자명</label>
                    <Input 
                      value={newForm.customerManager}
                      onChange={(e) => setNewForm({ ...newForm, customerManager: e.target.value })}
                      placeholder="예: 김남양 책임"
                      className="h-7 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-0.5">연락처 / 이메일</label>
                    <Input 
                      value={newForm.customerContact}
                      onChange={(e) => setNewForm({ ...newForm, customerContact: e.target.value })}
                      placeholder="010-1234-5678 / kkh@hyundai.com"
                      className="h-7 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* 양산 볼륨 및 금형 견적가 / 제출 마감일 */}
              <div className="grid grid-cols-3 gap-2 border rounded-md p-3 bg-zinc-50 dark:bg-zinc-800/40">
                <div>
                  <label className="text-zinc-600 font-medium block mb-0.5">예상 양산 볼륨 (조건)</label>
                  <Input 
                    value={newForm.productionVolume}
                    onChange={(e) => setNewForm({ ...newForm, productionVolume: e.target.value })}
                    placeholder="예: 연간 120,000대"
                    className="h-7 text-xs"
                  />
                </div>
                <div>
                  <label className="text-zinc-600 font-medium block mb-0.5">금형 견적가 (원) <span className="text-[10px] text-sky-600 font-bold">[일회성 투자비]</span></label>
                  <CurrencyInput 
                    value={newForm.moldEstimateWon}
                    onChange={(val) => setNewForm({ ...newForm, moldEstimateWon: val })}
                    placeholder="0"
                    className="h-7 text-xs font-mono text-right font-bold text-sky-700 bg-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-600 font-medium block mb-0.5">제출 마감일</label>
                  <Input 
                    type="date"
                    value={newForm.submissionDeadline}
                    onChange={(e) => setNewForm({ ...newForm, submissionDeadline: e.target.value })}
                    className="h-7 text-xs font-mono font-bold text-zinc-700"
                  />
                </div>
              </div>

              {/* [요청 3 신설] 패밀리 금형(Family Mold, LH/RH) 및 부품별 사출 단가 등록 */}
              <div className="border border-amber-200 dark:border-amber-900/60 rounded-md p-3 flex flex-col gap-2.5 bg-amber-50/30 dark:bg-amber-950/10">
                <div className="flex items-center justify-between pb-1 border-b border-amber-200/60 dark:border-amber-900/40">
                  <div className="flex items-center gap-1.5">
                    <DollarSign className="h-4 w-4 text-amber-600" />
                    <span className="font-bold text-xs text-amber-900 dark:text-amber-200">
                      사출 부품 개당 단가 등록 (패밀리 금형 LH/RH 및 다품목 개별 단가 지원)
                    </span>
                  </div>
                  <Button
                    type="button"
                    onClick={handleAddPartPriceRow}
                    size="xs"
                    variant="outline"
                    className="h-6 px-2 text-[10px] gap-1 border-amber-300 text-amber-800 hover:bg-amber-100"
                  >
                    <Plus className="h-3 w-3" />
                    단가 행 추가 (+)
                  </Button>
                </div>
                
                <div className="flex flex-col gap-1.5">
                  {newForm.partPriceItems.map((item, pIdx) => (
                    <div key={item.id} className="grid grid-cols-12 gap-1.5 items-center p-1.5 rounded bg-white dark:bg-zinc-800 border text-[11px]">
                      {/* 구분 (LH / RH / 공용) */}
                      <div className="col-span-2">
                        <select
                          value={item.side}
                          onChange={(e) => handleUpdatePartPriceRow(item.id, { side: e.target.value as any })}
                          className="h-6 w-full rounded border bg-zinc-50 dark:bg-zinc-900 px-1 text-[11px] font-bold"
                        >
                          <option value="LH">LH (좌측)</option>
                          <option value="RH">RH (우측)</option>
                          <option value="공용">공용(Single)</option>
                          <option value="기타">기타</option>
                        </select>
                      </div>

                      {/* 품목명 */}
                      <div className="col-span-4">
                        <Input
                          value={item.partName}
                          onChange={(e) => handleUpdatePartPriceRow(item.id, { partName: e.target.value })}
                          placeholder="부품명 (예: Front Door Upper LH)"
                          className="h-6 text-[11px]"
                        />
                      </div>

                      {/* 품번 */}
                      <div className="col-span-3">
                        <Input
                          value={item.partNo || ""}
                          onChange={(e) => handleUpdatePartPriceRow(item.id, { partNo: e.target.value })}
                          placeholder="품번 (예: 82301-NT500)"
                          className="h-6 text-[11px] font-mono"
                        />
                      </div>

                      {/* 개당 단가 */}
                      <div className="col-span-2">
                        <div className="relative">
                          <CurrencyInput
                            value={item.unitPriceWon}
                            onChange={(val) => handleUpdatePartPriceRow(item.id, { unitPriceWon: val })}
                            placeholder="단가(원)"
                            className="h-6 text-[11px] font-mono text-right pr-4 font-bold text-emerald-700 bg-white"
                          />
                          <span className="absolute right-1 top-1 text-[9px] text-zinc-400 pointer-events-none">원</span>
                        </div>
                      </div>

                      {/* 삭제 */}
                      <div className="col-span-1 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemovePartPriceRow(item.id)}
                          className="h-6 w-6 rounded hover:bg-rose-50 text-rose-500 hover:text-rose-700 inline-flex items-center justify-center transition-colors"
                          title="항목 삭제"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* [요청 4 개편] 견적제출파일 (다중 첨부 가능) */}
              <div className="border-2 border-dashed border-zinc-200 dark:border-zinc-700 rounded-md p-3.5 flex flex-col gap-2.5 bg-zinc-50/50">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleNewFilesUpload} 
                  multiple
                  className="hidden" 
                  accept=".xlsx,.xls,.pdf,.dwg,.stp,.zip"
                />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-5 w-5 text-sky-600" />
                    <div>
                      <span className="font-bold text-xs text-zinc-800 dark:text-zinc-200">
                        견적제출파일 첨부 (다중 선택 가능 - Excel, PDF, 도면 등)
                      </span>
                      <p className="text-[10px] text-zinc-500">원청사 공식 제출 견적서, 견적원가명세서, 사양서를 빠짐없이 첨부하세요.</p>
                    </div>
                  </div>
                  <Button 
                    type="button" 
                    onClick={() => fileInputRef.current?.click()} 
                    disabled={isUploadingFiles}
                    variant="outline" 
                    className="h-6 text-[11px] gap-1 border-sky-500 text-sky-700 hover:bg-sky-50"
                  >
                    {isUploadingFiles ? (
                      <RefreshCw className="h-3 w-3 animate-spin" />
                    ) : (
                      <Upload className="h-3 w-3" />
                    )}
                    {isUploadingFiles ? "서버 저장 중..." : "파일 추가 (+)"}
                  </Button>
                </div>

                {newForm.quotationFiles.length > 0 && (
                  <div className="flex flex-col gap-1 pt-1">
                    {newForm.quotationFiles.map((f, fIdx) => (
                      <div key={f.id} className="flex items-center justify-between px-2.5 py-1.5 rounded bg-white dark:bg-zinc-800 border text-[11px]">
                        <div className="flex items-center gap-2 truncate">
                          <span className="px-1.5 py-0.2 rounded bg-sky-100 text-sky-800 font-bold text-[9px] shrink-0 font-mono">
                            Rev.{f.version}
                          </span>
                          <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">{f.fileName}</span>
                          <span className="text-[10px] text-zinc-400 shrink-0">({f.fileSize})</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => triggerActualFileDownload(f.fileName, f.id, f.downloadUrl, f.fileUrl, {
                              projectNo: newForm.projectNo,
                              customer: newForm.customerName,
                              version: f.version,
                              label: f.label
                            })}
                            className="text-sky-600 hover:text-sky-800 p-0.5 inline-flex items-center gap-0.5 text-[10px]"
                            title="업로드된 파일 다운로드 확인"
                          >
                            <Download className="h-3 w-3" />
                            <span>다운로드</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setNewForm(prev => ({ ...prev, quotationFiles: prev.quotationFiles.filter((_, idx) => idx !== fIdx) }))}
                            className="text-rose-500 hover:text-rose-700 p-0.5 ml-1"
                            title="파일 제거"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 메모 및 특약사항 */}
              <div>
                <label className="text-zinc-600 font-medium block mb-1">원청사 협의 메모 및 특약사항</label>
                <textarea 
                  value={newForm.initialMemo}
                  onChange={(e) => setNewForm({ ...newForm, initialMemo: e.target.value })}
                  placeholder="예: 고객사 단가 네고 조건(2.5% 인하 조건부 수주), T1 납기 마감 확정, 결제조건 60일 어음 등"
                  className="w-full h-16 p-2 rounded-md border text-xs bg-transparent"
                />
              </div>
            </div>

            <div className="px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border-t flex justify-end gap-2">
              <Button onClick={() => setIsNewModalOpen(false)} variant="outline" className="h-7 text-xs">
                취소
              </Button>
              <Button onClick={handleSaveNewQuotation} className="h-7 text-xs bg-sky-600 hover:bg-sky-700 text-white gap-1">
                <Check className="h-3.5 w-3.5" />
                원청사 견적 등록
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 4. 원청사 견적 상세 및 메모 관리 모달 */}
      {isDetailModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
          <div className="bg-white dark:bg-zinc-900 border rounded-lg shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border-b">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 font-mono">
                  [{selectedItem.quotationNo}]
                </span>
                <span className="font-bold text-sm text-zinc-800 dark:text-zinc-200">
                  {selectedItem.customerName} - {selectedItem.productName}
                </span>
                {renderStatusBadge(selectedItem.status)}
                {selectedItem.officialProjectNo && (
                  <button
                    onClick={() => router.push(`/portal/project?search=${selectedItem.officialProjectNo}`)}
                    className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1 font-mono hover:bg-emerald-200 cursor-pointer shadow-2xs"
                    title="클릭 시 프로젝트 관리 대장으로 이동"
                  >
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    수주승격 PJT: {selectedItem.officialProjectNo}
                    <ArrowRight className="h-2.5 w-2.5 ml-0.5" />
                  </button>
                )}
              </div>
              <button onClick={() => setIsDetailModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex flex-col gap-4 text-xs">
              {/* 원청사 및 프로젝트 요약 그리드 */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-sky-50/40 dark:bg-zinc-800/40 p-3 rounded-md border border-sky-100 dark:border-zinc-700">
                <div>
                  <div className="text-[10px] text-zinc-400">원청사(고객사)</div>
                  <div className="font-bold text-zinc-900 dark:text-zinc-100">{selectedItem.customerName}</div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-400">원청사 담당자</div>
                  <div className="font-medium text-zinc-800 dark:text-zinc-200">
                    {selectedItem.customerManager} ({selectedItem.customerDept})
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-400">원청사 연락처</div>
                  <div className="font-mono text-zinc-700">{selectedItem.customerContact}</div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-400">PJT 관리번호 (견적번호)</div>
                  <div className="font-mono font-bold text-sky-700 flex items-center gap-1.5 flex-wrap">
                    <span>{selectedItem.projectNo}</span>
                    {selectedItem.officialProjectNo && (
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 font-normal">
                        (정식 승격: {selectedItem.officialProjectNo})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* [신설] 외주 사전 견적 검토 회신 현황 -> 고객사 제출 -> 수주 후 최종 외주 결정 패널 */}
              {(selectedItem.reviewMode === "PRE_OUTSOURCE_REVIEW" || selectedItem.preReviewInfo) && selectedItem.preReviewInfo && (
                <div className="border-2 border-violet-200 dark:border-violet-800 rounded-md p-3 flex flex-col gap-3 bg-violet-50/30 dark:bg-violet-950/20">
                  <div className="flex items-center justify-between border-b border-violet-200 dark:border-violet-800 pb-2 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <ClipboardCheck className="h-4 w-4 text-violet-600" />
                      <span className="font-bold text-xs text-violet-900 dark:text-violet-200">
                        외주 사전 견적 검토 (우성/뉴몰드) ➔ 원청사 제출 ➔ 수주 후 외주 결정
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          selectedItem.preReviewInfo.decisionStatus === "외주결정완료"
                            ? "bg-teal-100 text-teal-800 border-teal-300"
                            : "bg-violet-100 text-violet-800 border-violet-300"
                        }`}
                      >
                        {selectedItem.preReviewInfo.decisionStatus || "검토의뢰중"}
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={isLoadingLinkedQuotes}
                      onClick={() => fetchLinkedOutsourceQuotes(selectedItem)}
                      className="h-6 px-2 text-[10px] gap-1 border-violet-300 text-violet-700 hover:bg-violet-100"
                    >
                      <RefreshCw className={`h-3 w-3 ${isLoadingLinkedQuotes ? "animate-spin" : ""}`} />
                      협력사 회신 DB 새로고침
                    </Button>
                  </div>

                  {/* STEP 1: 협력사 사전 견적 회신 현황 (실시간 DB) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* 금형 외주 회신 카드 */}
                    <div className="p-2.5 rounded border bg-white dark:bg-zinc-900 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between border-b pb-1">
                        <span className="font-bold text-[11px] text-purple-800 dark:text-purple-300 flex items-center gap-1">
                          <Wrench className="h-3 w-3" />
                          금형 사전 검토 회신 ({selectedItem.preReviewInfo.moldVendors.join(", ") || "미의뢰"})
                        </span>
                        {linkedMoldQuote && (
                          <span className="px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                            {linkedMoldQuote.status}
                          </span>
                        )}
                      </div>
                      {selectedItem.preReviewInfo.moldVendors.length === 0 ? (
                        <div className="text-[11px] text-zinc-400 py-1">금형 외주 사전 의뢰 없음</div>
                      ) : !linkedMoldQuote ? (
                        <div className="text-[11px] text-zinc-400 py-1">
                          {isLoadingLinkedQuotes ? "DB 조회 중..." : "금형 견적 DB 대기 중"}
                        </div>
                      ) : (linkedMoldQuote.vendorQuotes && linkedMoldQuote.vendorQuotes.length > 0) ? (
                        <div className="flex flex-col gap-1">
                          {linkedMoldQuote.vendorQuotes.map((vq: any, vIdx: number) => (
                            <div key={vq.id || vIdx} className="p-1.5 rounded bg-purple-50/50 border border-purple-100 flex items-center justify-between text-[11px]">
                              <div>
                                <div className="font-bold text-zinc-800">{vq.vendorName}</div>
                                <div className="text-[10px] text-zinc-500">
                                  제작 {vq.availableMfgDays || "-"}일 | 제출일 {vq.submittedDate || "-"}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-mono font-bold text-purple-700">
                                  {Number(vq.totalAmountWon || 0).toLocaleString()}원
                                </div>
                                <span className="text-[9.5px] font-bold text-purple-600">{vq.status}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : Number(linkedMoldQuote.quoteAmountWon || 0) > 0 ? (
                        <div className="p-1.5 rounded bg-purple-50/50 border border-purple-100 flex items-center justify-between text-[11px]">
                          <span className="font-bold text-zinc-800">{linkedMoldQuote.vendorName}</span>
                          <span className="font-mono font-bold text-purple-700">
                            {Number(linkedMoldQuote.quoteAmountWon).toLocaleString()}원
                          </span>
                        </div>
                      ) : (
                        <div className="text-[11px] text-amber-600 py-1">
                          협력사 포털({selectedItem.preReviewInfo.moldVendors.join(", ")}) 견적 회신 대기 중
                        </div>
                      )}
                    </div>

                    {/* 양산 외주 회신 카드 */}
                    <div className="p-2.5 rounded border bg-white dark:bg-zinc-900 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between border-b pb-1">
                        <span className="font-bold text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                          <Factory className="h-3 w-3" />
                          양산 사전 검토 회신 ({selectedItem.preReviewInfo.massVendors.join(", ") || "미의뢰"})
                        </span>
                        {linkedMassQuote && (
                          <span className="px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            {linkedMassQuote.status}
                          </span>
                        )}
                      </div>
                      {selectedItem.preReviewInfo.massVendors.length === 0 ? (
                        <div className="text-[11px] text-zinc-400 py-1">양산 외주 사전 의뢰 없음</div>
                      ) : !linkedMassQuote ? (
                        <div className="text-[11px] text-zinc-400 py-1">
                          {isLoadingLinkedQuotes ? "DB 조회 중..." : "양산 견적 DB 대기 중"}
                        </div>
                      ) : (linkedMassQuote.vendorQuotes && linkedMassQuote.vendorQuotes.length > 0) ? (
                        <div className="flex flex-col gap-1">
                          {linkedMassQuote.vendorQuotes.map((vq: any, vIdx: number) => (
                            <div key={vq.id || vIdx} className="p-1.5 rounded bg-emerald-50/50 border border-emerald-100 flex items-center justify-between text-[11px]">
                              <div>
                                <div className="font-bold text-zinc-800">{vq.vendorName}</div>
                                <div className="text-[10px] text-zinc-500">
                                  제출일 {vq.submittedDate || "-"}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-mono font-bold text-emerald-700">
                                  {Number(vq.finalUnitPrice || vq.unitPrice || 0).toLocaleString()}원/EA
                                </div>
                                <span className="text-[9.5px] font-bold text-emerald-600">{vq.status}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : Number(linkedMassQuote.finalUnitPrice || 0) > 0 ? (
                        <div className="p-1.5 rounded bg-emerald-50/50 border border-emerald-100 flex items-center justify-between text-[11px]">
                          <span className="font-bold text-zinc-800">{linkedMassQuote.vendorName}</span>
                          <span className="font-mono font-bold text-emerald-700">
                            {Number(linkedMassQuote.finalUnitPrice).toLocaleString()}원/EA
                          </span>
                        </div>
                      ) : (
                        <div className="text-[11px] text-amber-600 py-1">
                          협력사 포털({selectedItem.preReviewInfo.massVendors.join(", ")}) 단가 회신 대기 중
                        </div>
                      )}
                    </div>
                  </div>

                  {/* STEP 2: 회신 결과 기반 원청사 제출 견적가 입력 및 고객사 제출 */}
                  <div className="p-2.5 rounded border bg-white dark:bg-zinc-900 flex flex-col gap-2">
                    <div className="font-bold text-[11px] text-sky-900 dark:text-sky-300 flex items-center justify-between">
                      <span>② 외주 검토 결과 반영 ➔ 원청사 제출 견적가 설정</span>
                      <span className="text-[10px] font-normal text-zinc-400">마진·제경비 반영 후 고객사 제출</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                      <div>
                        <label className="text-[10px] text-zinc-500 font-medium block mb-0.5">원청사 금형 견적가 (원)</label>
                        <CurrencyInput
                          value={editMoldEstimateWon}
                          onChange={(val) => setEditMoldEstimateWon(val)}
                          className="h-7 text-xs font-mono font-bold text-sky-700"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-zinc-500 font-medium block mb-0.5">원청사 부품 단가 (원/EA)</label>
                        <CurrencyInput
                          value={editPartUnitPriceWon}
                          onChange={(val) => setEditPartUnitPriceWon(val)}
                          className="h-7 text-xs font-mono font-bold text-emerald-700"
                        />
                      </div>
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        disabled={isSavingPriceEdit}
                        onClick={() => handleApplyCustomerQuotePrices()}
                        className="h-7 text-[11px] border-sky-300 text-sky-700 hover:bg-sky-50"
                      >
                        원청사 견적가 저장
                      </Button>
                      <Button
                        type="button"
                        size="xs"
                        disabled={isSavingPriceEdit}
                        onClick={() => handleApplyCustomerQuotePrices("고객사제출완료")}
                        className="h-7 text-[11px] bg-sky-600 hover:bg-sky-700 text-white gap-1"
                      >
                        <Send className="h-3 w-3" />
                        고객사 제출완료
                      </Button>
                    </div>
                  </div>

                  {/* STEP 3: 원청사 수주 확정 후 최종 외주 결정 */}
                  <div className="p-2.5 rounded border border-teal-200 dark:border-teal-800 bg-teal-50/40 dark:bg-teal-950/20 flex flex-col gap-2">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <span className="font-bold text-[11px] text-teal-900 dark:text-teal-200 flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                        ③ 원청사 수주 확정 후 최종 외주 결정 (금형/양산 DB 수주확정 연동)
                      </span>
                      {selectedItem.preReviewInfo.decidedAt && (
                        <span className="text-[10px] font-bold text-teal-700">
                          확정일: {selectedItem.preReviewInfo.decidedAt}
                        </span>
                      )}
                    </div>

                    {selectedItem.status !== "수주확정" && selectedItem.status !== "프로젝트 승격" ? (
                      <div className="text-[11px] text-zinc-500 bg-white/80 dark:bg-zinc-900/60 p-2 rounded border border-dashed border-teal-300">
                        하단의 <b>[수주 확정 (계약완료)]</b> 처리 후, 사전 검토했던 우성/뉴몰드 등 외주처 중 최종 발주처를 결정할 수 있습니다.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                        <div>
                          <label className="text-[10px] text-zinc-600 font-bold block mb-0.5">최종 금형 외주처 결정</label>
                          <select
                            value={decisionMoldVendor}
                            onChange={(e) => setDecisionMoldVendor(e.target.value)}
                            className="w-full h-7 rounded-md border bg-white dark:bg-zinc-900 px-2 text-xs font-bold"
                          >
                            <option value="">-- 선택 안함 --</option>
                            <option value="MPSI 자체제작팀">MPSI 자체제작팀</option>
                            {dbMoldVendors.map((v) => (
                              <option key={v.id} value={v.name}>
                                {v.name}{selectedItem.preReviewInfo?.moldVendors.includes(v.name) ? " (사전의뢰)" : ""}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] text-zinc-600 font-bold block mb-0.5">최종 양산 외주처 결정</label>
                          <select
                            value={decisionMassVendor}
                            onChange={(e) => setDecisionMassVendor(e.target.value)}
                            className="w-full h-7 rounded-md border bg-white dark:bg-zinc-900 px-2 text-xs font-bold"
                          >
                            <option value="">-- 선택 안함 --</option>
                            <option value="MPSI 자체사출라인">MPSI 자체사출라인</option>
                            {dbMassVendors.map((v) => (
                              <option key={v.id} value={v.name}>
                                {v.name}{selectedItem.preReviewInfo?.massVendors.includes(v.name) ? " (사전의뢰)" : ""}
                              </option>
                            ))}
                          </select>
                        </div>
                        <Button
                          type="button"
                          size="xs"
                          disabled={isSavingDecision}
                          onClick={handleConfirmOutsourceDecision}
                          className="h-7 text-[11px] bg-teal-600 hover:bg-teal-700 text-white font-bold gap-1"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {isSavingDecision
                            ? "DB 반영 중..."
                            : selectedItem.preReviewInfo.decisionStatus === "외주결정완료"
                            ? "최종 외주 결정 변경 저장"
                            : "최종 외주 결정 확정"}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* [요청 3] 패밀리 금형 부품별 개별 단가 구성 (LH / RH / 공용) - 등록 이후 수정 가능 (DB 연동) */}
              <div className="border rounded-md p-3 flex flex-col gap-2.5 bg-white dark:bg-zinc-900">
                <div className="flex items-center justify-between pb-1.5 border-b flex-wrap gap-2">
                  <div className="flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-purple-600" />
                    <span className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
                      패밀리 금형 및 사출 부품별 개별 단가 구성
                    </span>
                    <span className="text-[10px] text-zinc-400 hidden sm:inline">
                      (동일 금형 내 LH/RH 형상 차이에 따른 부품단가 개별 적용)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!isEditingPricing ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={handleStartEditDetailPricing}
                        className="h-6 px-2 text-[11px] gap-1 border-purple-300 text-purple-700 hover:bg-purple-50 font-semibold"
                      >
                        <Edit3 className="h-3 w-3" />
                        금액/단가 수정
                      </Button>
                    ) : (
                      <>
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={handleAddEditPartRow}
                          className="h-6 px-2 text-[10px] gap-1 border-sky-300 text-sky-700 hover:bg-sky-50"
                        >
                          <Plus className="h-3 w-3" />
                          부품 행 추가
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          disabled={isSavingDetailPricing}
                          onClick={() => setIsEditingPricing(false)}
                          className="h-6 px-2 text-[10px]"
                        >
                          취소
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          disabled={isSavingDetailPricing}
                          onClick={handleSaveDetailPricing}
                          className="h-6 px-2.5 text-[10px] bg-purple-600 hover:bg-purple-700 text-white font-bold gap-1"
                        >
                          <Check className="h-3 w-3" />
                          {isSavingDetailPricing ? "저장 중..." : "수정 저장"}
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {!isEditingPricing ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {/* 금형 견적 금액 (일회성 투자비) */}
                      <div className="p-2.5 rounded bg-sky-50/50 dark:bg-zinc-800 border border-sky-100 dark:border-zinc-700 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-zinc-500 block">금형 견적금액 (일회성 투자비)</span>
                          <span className="text-[10px] text-zinc-400">금형 제작 및 사출 초기 투자비</span>
                        </div>
                        <div className="font-mono font-bold text-sky-700 dark:text-sky-400 text-sm">
                          {selectedItem.moldEstimateWon.toLocaleString()}원
                        </div>
                      </div>

                      {/* 대표 사출단가 */}
                      <div className="p-2.5 rounded bg-emerald-50/50 dark:bg-zinc-800 border border-emerald-100 dark:border-zinc-700 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-zinc-500 block">사출 부품 개당 단가 (EA)</span>
                          <span className="text-[10px] text-zinc-400">
                            {selectedItem.partPriceItems && selectedItem.partPriceItems.length > 1 ? "LH/RH 패밀리 개별 단가 적용" : "단일 부품 기준 단가"}
                          </span>
                        </div>
                        <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                          {(selectedItem.partUnitPriceWon ?? 0).toLocaleString()}원
                        </div>
                      </div>
                    </div>

                    {/* 부품별 개별 단가 상세 리스트 */}
                    {selectedItem.partPriceItems && selectedItem.partPriceItems.length > 0 && (
                      <div className="border rounded overflow-hidden">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="bg-zinc-50 dark:bg-zinc-800 text-zinc-500 text-[10px] font-bold border-b">
                            <tr>
                              <th className="py-1.5 px-2.5 w-16 text-center">구분</th>
                              <th className="py-1.5 px-2.5">부품명 (Part Name)</th>
                              <th className="py-1.5 px-2.5">품번 (Part No)</th>
                              <th className="py-1.5 px-2.5 text-right">개당 견적단가 (EA)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                            {selectedItem.partPriceItems.map((part, pIdx) => {
                              const partSide = part.side || (part as any).type?.replace(/\s*\(.*\)/, "") || "공용";
                              const partPrice = typeof part.unitPriceWon === "number" ? part.unitPriceWon : (Number((part as any).price) || 0);
                              const partKey = part.id || `detail-part-${pIdx}`;
                              return (
                                <tr key={partKey} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40">
                                  <td className="py-1.5 px-2.5 text-center">
                                    <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold ${
                                      partSide === "LH"
                                        ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-200"
                                        : partSide === "RH"
                                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200"
                                        : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                                    }`}>
                                      {partSide}
                                    </span>
                                  </td>
                                  <td className="py-1.5 px-2.5 font-medium text-zinc-800 dark:text-zinc-200">
                                    {part.partName || (part as any).name || "-"}
                                  </td>
                                  <td className="py-1.5 px-2.5 font-mono text-[11px] text-zinc-500">
                                    {part.partNo || "-"}
                                  </td>
                                  <td className="py-1.5 px-2.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                    {partPrice > 0 ? `${partPrice.toLocaleString()}원` : "-"}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col gap-2.5 p-2.5 rounded-md bg-purple-50/40 dark:bg-zinc-800/50 border border-purple-200 dark:border-purple-800">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-sky-200">
                        <label className="text-[10px] font-bold text-sky-700 block mb-1">
                          금형 견적금액 (일회성 투자비, 원)
                        </label>
                        <CurrencyInput
                          value={editPricingMoldWon}
                          onChange={(val) => setEditPricingMoldWon(val)}
                          className="h-7 text-xs font-mono font-bold text-sky-700"
                        />
                      </div>
                      <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-emerald-200">
                        <label className="text-[10px] font-bold text-emerald-700 block mb-1">
                          대표 사출 부품 개당 단가 (원/EA)
                        </label>
                        <CurrencyInput
                          value={editPricingUnitWon}
                          onChange={(val) => setEditPricingUnitWon(val)}
                          className="h-7 text-xs font-mono font-bold text-emerald-700"
                        />
                      </div>
                    </div>

                    <div className="border rounded overflow-hidden bg-white dark:bg-zinc-900">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-zinc-50 dark:bg-zinc-800 text-zinc-500 text-[10px] font-bold border-b">
                          <tr>
                            <th className="py-1.5 px-2 w-20 text-center">구분</th>
                            <th className="py-1.5 px-2">부품명 (Part Name)</th>
                            <th className="py-1.5 px-2 w-36">품번 (Part No)</th>
                            <th className="py-1.5 px-2 w-32 text-right">개당 견적단가 (EA)</th>
                            <th className="py-1.5 px-2 w-10 text-center">삭제</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                          {editPricingParts.map((part) => (
                            <tr key={part.id}>
                              <td className="p-1.5 text-center">
                                <select
                                  value={part.side}
                                  onChange={(e) =>
                                    handleChangeEditPartRow(
                                      part.id,
                                      "side",
                                      e.target.value as QuotationPartPriceItem["side"]
                                    )
                                  }
                                  className="h-7 w-full rounded border bg-white dark:bg-zinc-900 px-1 text-[11px] font-bold"
                                >
                                  <option value="LH">LH</option>
                                  <option value="RH">RH</option>
                                  <option value="공용">공용</option>
                                  <option value="기타">기타</option>
                                </select>
                              </td>
                              <td className="p-1.5">
                                <Input
                                  value={part.partName}
                                  onChange={(e) => handleChangeEditPartRow(part.id, "partName", e.target.value)}
                                  placeholder="부품명 입력"
                                  className="h-7 text-xs"
                                />
                              </td>
                              <td className="p-1.5">
                                <Input
                                  value={part.partNo || ""}
                                  onChange={(e) => handleChangeEditPartRow(part.id, "partNo", e.target.value)}
                                  placeholder="품번 입력"
                                  className="h-7 text-xs font-mono"
                                />
                              </td>
                              <td className="p-1.5">
                                <CurrencyInput
                                  value={part.unitPriceWon}
                                  onChange={(val) => handleChangeEditPartRow(part.id, "unitPriceWon", val)}
                                  className="h-7 text-xs font-mono font-bold text-right text-emerald-700"
                                />
                              </td>
                              <td className="p-1.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveEditPartRow(part.id)}
                                  className="text-rose-500 hover:text-rose-700 p-1"
                                  title="행 삭제"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* [요청 4] 견적제출파일 이력 및 네고 버전 관리 */}
              <div className="border rounded-md p-3 flex flex-col gap-2.5 bg-white dark:bg-zinc-900">
                <div className="flex items-center justify-between pb-1.5 border-b flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4 text-sky-600" />
                    <span className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
                      견적제출파일 이력 및 네고 버전 관리 (총 {(selectedItem.quotationFiles?.length || (selectedItem.quotationFileName ? 1 : 0))}건)
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      (최초 제출본 ➔ 구매팀 네고 최종본 이력 보존)
                    </span>
                  </div>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => setIsReplaceFileFormOpen(!isReplaceFileFormOpen)}
                    className="h-6 text-[11px] gap-1 border-sky-400 text-sky-700 hover:bg-sky-50"
                  >
                    <Upload className="h-3 w-3" />
                    {isReplaceFileFormOpen ? "교체 폼 닫기" : "견적파일 교체/신규 버전 등록 (+)"}
                  </Button>
                </div>

                {/* 파일 교체 및 신규 버전 등록 폼 */}
                {isReplaceFileFormOpen && (
                  <div className="p-3 bg-sky-50/60 dark:bg-zinc-800/60 rounded-md border border-sky-200 dark:border-zinc-700 flex flex-col gap-2.5 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-sky-900 dark:text-sky-300 flex items-center gap-1.5">
                        <Upload className="h-3.5 w-3.5" />
                        견적제출파일 신규 버전 등록 (Rev.{(selectedItem.quotationFiles?.length || (selectedItem.quotationFileName ? 1 : 0)) + 1})
                      </span>
                      <button 
                        type="button" 
                        onClick={() => setIsReplaceFileFormOpen(false)}
                        className="text-zinc-400 hover:text-zinc-600 text-xs"
                      >
                        닫기
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block mb-1">
                          버전 라벨 (구분)
                        </label>
                        <input
                          type="text"
                          value={replaceLabel}
                          onChange={(e) => setReplaceLabel(e.target.value)}
                          placeholder="예: 구매팀 2차 CR 네고 최종 견적, 사양 변경 견적"
                          className="w-full h-7 px-2 rounded border text-xs bg-white dark:bg-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block mb-1">
                          새 견적서 파일 선택 <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="file"
                          ref={detailFileInputRef}
                          onChange={(e) => setSelectedReplaceFile(e.target.files?.[0] || null)}
                          className="w-full text-xs file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[11px] file:font-semibold file:bg-sky-100 file:text-sky-800 hover:file:bg-sky-200 cursor-pointer"
                          accept=".xlsx,.xls,.pdf,.dwg,.stp,.zip"
                        />
                        {selectedReplaceFile && (
                          <div className="mt-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3 shrink-0" />
                            <span>선택됨: {selectedReplaceFile.name} ({(selectedReplaceFile.size / (1024 * 1024)).toFixed(2)} MB)</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                          파일 교체 사유 <span className="text-rose-500 font-bold">* (필수 - 감사/원가 네고 근거 보존)</span>
                        </label>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-zinc-400">예시 입력:</span>
                          <button
                            type="button"
                            onClick={() => setReplaceReason("고객사 구매팀 2차 CR 네고 협의 반영 (금형비 및 부품단가 2.5% 인하 합의 수주에 따른 견적서 갱신)")}
                            className="text-[10px] bg-sky-100 text-sky-800 hover:bg-sky-200 px-1.5 py-0.5 rounded"
                          >
                            구매팀 CR 네고 반영
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplaceReason("설계 변경(E001)에 따른 코어 가공비 및 원재료 수지 스펙 갱신 반영")}
                            className="text-[10px] bg-amber-100 text-amber-800 hover:bg-amber-200 px-1.5 py-0.5 rounded"
                          >
                            설변(E001) 반영
                          </button>
                        </div>
                      </div>
                      <textarea
                        value={replaceReason}
                        onChange={(e) => setReplaceReason(e.target.value)}
                        placeholder="예: 고객사 구매팀 2차 CR 네고 협의 반영 (금형비 400만원 감액 및 부품단가 2.5% 인하 합의 수주에 따른 견적서 갱신)"
                        className="w-full h-14 p-2 rounded border text-xs bg-white dark:bg-zinc-900 resize-none"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-zinc-500">
                        ※ 교체 시 기존 최초 제출본(Rev 1)은 삭제되지 않고 감사 추적을 위해 누적 보존됩니다.
                      </span>
                      <Button
                        type="button"
                        onClick={handleExecuteFileReplace}
                        disabled={isUploadingFiles}
                        className="h-7 px-3 text-xs bg-sky-600 hover:bg-sky-700 text-white font-bold gap-1"
                      >
                        {isUploadingFiles ? (
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        {isUploadingFiles ? "서버에 파일 저장 중..." : `신규 버전(Rev.${(selectedItem.quotationFiles?.length || (selectedItem.quotationFileName ? 1 : 0)) + 1}) 등록`}
                      </Button>
                    </div>
                  </div>
                )}

                {/* 파일 이력 목록 */}
                <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-0.5">
                  {(selectedItem.quotationFiles && selectedItem.quotationFiles.length > 0) ? (
                    selectedItem.quotationFiles.map((file, fIdx) => (
                      <div key={file.id || `detail-file-${fIdx}`} className="p-2.5 rounded-md border bg-zinc-50/70 dark:bg-zinc-800/60 flex flex-col gap-1.5 text-xs">
                        <div className="flex items-center justify-between flex-wrap gap-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                              file.version === 1 
                                ? "bg-slate-200 text-slate-800 dark:bg-zinc-700 dark:text-zinc-200" 
                                : "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border border-sky-300"
                            }`}>
                              Rev.{file.version}
                            </span>
                            <span className="font-bold text-zinc-800 dark:text-zinc-200 text-xs">
                              {file.label}
                            </span>
                            <span className="text-zinc-500 font-mono text-[11px]">
                              {file.fileName} ({file.fileSize})
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                            <span>{file.uploadedAt} | {file.author}</span>
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => triggerActualFileDownload(file.fileName, file.id, file.downloadUrl, file.fileUrl, { 
                                projectNo: selectedItem.projectNo, 
                                customer: selectedItem.customerName, 
                                version: file.version, 
                                label: file.label 
                              })}
                              className="h-5 px-2 text-[10px] gap-1 text-sky-700 hover:bg-sky-50 border-sky-300 font-semibold"
                            >
                              <Download className="h-2.5 w-2.5" />
                              다운로드
                            </Button>
                          </div>
                        </div>
                        {file.changeReason && (
                          <div className="p-1.5 rounded bg-white dark:bg-zinc-900 border text-[11px] text-zinc-600 dark:text-zinc-300 flex items-start gap-1.5">
                            <span className="font-bold text-amber-600 dark:text-amber-400 shrink-0">교체/제출 사유:</span>
                            <span>{file.changeReason}</span>
                          </div>
                        )}
                      </div>
                    ))
                  ) : selectedItem.quotationFileName ? (
                    <div className="p-2.5 rounded-md border bg-zinc-50/70 dark:bg-zinc-800/60 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-slate-200 text-slate-800">
                          Rev.1
                        </span>
                        <span className="font-medium text-zinc-800 dark:text-zinc-200">{selectedItem.quotationFileName}</span>
                        <span className="text-[10px] text-zinc-400">({selectedItem.quotationFileSize || "3.0 MB"})</span>
                      </div>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => triggerActualFileDownload(
                          selectedItem.quotationFileName || "견적서.xlsx", 
                          undefined, 
                          selectedItem.quotationDownloadUrl, 
                          selectedItem.quotationFileUrl, 
                          { 
                            projectNo: selectedItem.projectNo, 
                            customer: selectedItem.customerName, 
                            version: 1, 
                            label: "최초 제출 견적" 
                          }
                        )}
                        className="h-6 px-2 text-[10px] gap-1 text-sky-700 hover:bg-sky-50 border-sky-300 font-semibold"
                      >
                        <Download className="h-3 w-3" />
                        다운로드
                      </Button>
                    </div>
                  ) : (
                    <div className="text-zinc-400 text-center py-3 text-xs">
                      등록된 견적제출파일이 없습니다. 상단 [견적파일 교체/신규 버전 등록]을 통해 등록해주세요.
                    </div>
                  )}
                </div>
              </div>

              {/* 상태 변경 바 */}
              <div className="flex items-center justify-between p-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-md border flex-wrap gap-2">
                <span className="font-bold text-zinc-700 dark:text-zinc-300">원청사 진행 상태 전환:</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Button 
                    onClick={() => handleUpdateStatus(selectedItem.id, "고객사제출완료")}
                    size="xs" 
                    variant="outline" 
                    className="h-6 text-[10px] border-sky-300 text-sky-700 hover:bg-sky-50"
                  >
                    고객사 제출완료
                  </Button>
                  <Button 
                    onClick={() => handleUpdateStatus(selectedItem.id, "원청사협의중")}
                    size="xs" 
                    variant="outline" 
                    className="h-6 text-[10px] border-purple-300 text-purple-700 hover:bg-purple-50"
                  >
                    단가 협의중
                  </Button>
                  <Button 
                    onClick={() => handleUpdateStatus(selectedItem.id, "고객 답변 대기")}
                    size="xs" 
                    variant="outline" 
                    className="h-6 text-[10px] border-blue-400 text-blue-800 bg-blue-50 hover:bg-blue-100 font-bold"
                  >
                    고객 답변 대기
                  </Button>
                  <Button 
                    onClick={() => handleUpdateStatus(selectedItem.id, "수주확정")}
                    size="xs" 
                    className="h-6 text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                  >
                    수주 확정 (계약완료)
                  </Button>
                  <Button
                    onClick={() => {
                      if (
                        confirm(
                          `[수주 불발 처리 확인]\n\n견적 [${selectedItem.quotationNo}] 건을 '수주 불발 (실주/미체결)' 상태로 전환하시겠습니까?`
                        )
                      ) {
                        handleUpdateStatus(selectedItem.id, "실주/미체결");
                      }
                    }}
                    size="xs"
                    variant="outline"
                    className="h-6 text-[10px] border-rose-400 text-rose-700 bg-rose-50 hover:bg-rose-100 font-bold"
                  >
                    수주 불발 (실주/미체결)
                  </Button>
                </div>
              </div>

              {/* 메모 입력 및 이력 영역 (댓글 제거, 영업/협의 메모로 대체) */}
              <div className="border rounded-md p-3 flex flex-col gap-2">
                <div className="font-bold text-zinc-800 dark:text-zinc-200 flex items-center justify-between pb-1 border-b">
                  <div className="flex items-center gap-1.5">
                    <Edit3 className="h-3.5 w-3.5 text-sky-600" />
                    <span>원청사 견적 협의 및 검토 메모 ({selectedItem.memos.length}건)</span>
                  </div>
                  <span className="text-[10px] text-zinc-400 font-normal">고객사 미팅 및 단가 조율 기록</span>
                </div>

                {/* 메모 작성 인풋 */}
                <div className="flex items-start gap-1.5 bg-zinc-50 dark:bg-zinc-800/60 p-2 rounded-md border">
                  <textarea 
                    value={newMemoText}
                    onChange={(e) => setNewMemoText(e.target.value)}
                    placeholder="원청사 미팅 내용, 네고 조건, 결제 조건, 특약 사항 등 협의 메모를 기록하세요..."
                    className="w-full h-14 p-2 text-xs bg-white dark:bg-zinc-900 border rounded-md resize-none"
                  />
                  <Button 
                    onClick={handleAddMemo} 
                    size="xs" 
                    className="h-14 px-3 bg-sky-600 hover:bg-sky-700 text-white text-xs shrink-0"
                  >
                    메모 저장
                  </Button>
                </div>

                {/* 메모 히스토리 목록 */}
                <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1 mt-1">
                  {selectedItem.memos.length === 0 ? (
                    <div className="text-zinc-400 text-center py-4 text-xs">등록된 협의 메모가 없습니다. 위 입력란에 메모를 남겨주세요.</div>
                  ) : (
                    selectedItem.memos.map((m, mIdx) => (
                      <div key={m.id || `detail-memo-${mIdx}`} className="p-2.5 rounded-md border bg-zinc-50/70 dark:bg-zinc-800/40 text-xs">
                        <div className="flex items-center justify-between font-bold mb-1">
                          <span className="text-sky-700 dark:text-sky-400 flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {m.author}
                          </span>
                          <span className="text-[10px] font-normal text-zinc-400">{m.createdAt}</span>
                        </div>
                        <p className="text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">{m.content}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border-t flex justify-end">
              <Button onClick={() => setIsDetailModalOpen(false)} className="h-7 text-xs px-4">
                닫기
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}