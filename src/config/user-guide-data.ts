// src/config/user-guide-data.ts

export type GuideRoleKey = "mpsi" | "mold" | "mass" | "admin";

export interface GuideScreenshot {
  src: string;
  label: string;
  caption: string;
}

export interface GuideFieldRow {
  field: string;
  required: boolean;
  example: string;
  desc: string;
}

export interface GuideActionStep {
  id: string;
  title: string;
  detail: string;
  subSteps?: string[];
  uiHint?: string;
  shotIndex?: number; // 해당 액션과 연결된 스크린샷 인덱스
}

export interface GuideFaqTip {
  question: string;
  answer: string;
}

export interface GuideStageItem {
  id: string;
  stepNo: number;
  shortTitle: string;
  title: string;
  menuPath: string;
  menuLabel: string;
  handoffBadge: string;
  summary: string;
  inputFromPrev: string;
  outputToNext: string;
  statusFlow?: string[];
  screenshots: GuideScreenshot[];
  fieldGuide?: GuideFieldRow[];
  actions: GuideActionStep[];
  warnings?: string[];
  tips: GuideFaqTip[];
  matchPaths: string[];
}

export interface GuideRoleMeta {
  key: GuideRoleKey;
  label: string;
  shortLabel: string;
  badge: string;
  isAdmin?: boolean;
  accent: "sky" | "purple" | "emerald" | "amber";
  headline: string;
  overview: string;
  stages: GuideStageItem[];
}

export const OVERALL_PROCESS_PILLARS = [
  {
    no: "01",
    title: "기초정보 · 세팅",
    actors: "MPSI / 관리자",
    desc: "고객사·금형처·사출처·품목 마스터 등록",
  },
  {
    no: "02",
    title: "원청사 견적 · 수주",
    actors: "MPSI ↔ 금형·양산외주",
    desc: "Q번호 견적 접수 → 외주 사전의뢰 → 수주확정 → MI 승격",
  },
  {
    no: "03",
    title: "금형견적 · 설계 · 제작",
    actors: "금형외주 ↔ MPSI",
    desc: "금형비 비교·수주확정 → DR·3D설계 승인 → 가공일정 관리",
  },
  {
    no: "04",
    title: "시사출 · 5대서류 · 이관",
    actors: "금형 → MPSI → 양산",
    desc: "T1~T4 판정, 5대 승인서류 검증 및 양산처 금형 이관",
  },
  {
    no: "05",
    title: "양산견적 · 시양산 · PPAP",
    actors: "양산외주 ↔ MPSI",
    desc: "사출 단가 확정 → 12H/Cpk 검증 → PPAP 승인 · 설변/PM",
  },
];

export const GUIDE_ROLES: Record<GuideRoleKey, GuideRoleMeta> = {
  mpsi: {
    key: "mpsi",
    label: "MPSI 본사",
    shortLabel: "MPSI",
    badge: "전체 공정 총괄",
    accent: "sky",
    headline: "원청사 견적(Q번호) 접수부터 수주확정, 금형개발, 시사출 이관, 양산 PPAP까지 전 공정을 총괄합니다.",
    overview:
      "MPSI 본사는 모든 업무의 시작점이자 최종 승인자입니다. ① 의뢰 발행(MPSI) → ② 자료·견적·실적 제출(금형/양산 외주) → ③ 검토 및 승인(MPSI) 순서로 데이터가 자동 연계됩니다.",
    stages: [
      {
        id: "mpsi-basic-info",
        stepNo: 1,
        shortTitle: "기초정보 준비",
        title: "기초정보 마스터 등록 (외주업체 · 고객사 · 품목 · 사원)",
        menuPath: "/portal/basic-info/vendor",
        menuLabel: "기초정보 > 공급/외주업체 · 고객 · 품목 · 사원",
        handoffBadge: "사전 준비 (MPSI)",
        summary:
          "견적이나 프로젝트를 만들기 전에 사용할 거래처(고객사·금형처·사출처)와 품목 정보를 미리 등록해 두는 준비 단계입니다.",
        inputFromPrev: "신규 거래처 사업자등록증 정보, 담당자 연락처, 제품 도면번호·단가 정보",
        outputToNext: "원청사 견적·프로젝트 등록·금형/양산 외주처 선택 드롭다운에 실시간 반영",
        screenshots: [
          {
            src: "/guide-shots/live-basic-vendor.png",
            label: "공급/외주업체 목록",
            caption: "등록된 고객사·금형 협력사·양산 협력사·공통 공급업체를 한눈에 조회하고 우측 상단 [신규 업체 등록]으로 추가합니다.",
          },
          {
            src: "/guide-shots/live-basic-vendor-modal.png",
            label: "신규 업체 등록 모달",
            caption: "업체 구분을 [금형 협력사 / 양산 협력사 / 공급업체(공통) / 고객사] 중 선택하면 전 화면의 외주처 목록에 자동 연동됩니다.",
          },
          {
            src: "/guide-shots/live-basic-customer.png",
            label: "고객정보 관리",
            caption: "[등록]으로 행을 추가해 인라인으로 입력한 뒤, 반드시 상단 [저장] 버튼을 눌러 DB에 반영합니다.",
          },
          {
            src: "/guide-shots/live-basic-item.png",
            label: "품목정보 관리",
            caption: "품목 8대 구분·품목코드·도면번호·기준단가를 관리합니다. 등록한 품목은 견적/프로젝트 등록 시 자동 완성됩니다.",
          },
        ],
        fieldGuide: [
          { field: "업체 구분", required: true, example: "금형 협력사 / 양산 협력사", desc: "금형처·사출처 선택창 노출 기준이 되므로 정확히 선택" },
          { field: "업체명 / 사업자번호", required: true, example: "대한금형(주) / 128-81-99887", desc: "견적서·발주서·알림에 표시되는 공식 업체명" },
          { field: "고객사 국가식별자", required: false, example: "KR, US, JP, DE (자유입력)", desc: "주요 22개국 선택 또는 직접 입력 가능" },
          { field: "품목식별자 / 품목명", required: true, example: "84710-NT500-LH / Front Door Cover", desc: "견적/프로젝트 등록 시 품번·품명 자동 바인딩" },
        ],
        actions: [
          {
            id: "m1-1",
            title: "금형·양산 외주 협력사 등록하기",
            detail:
              "[기초정보 > 공급/외주업체 정보]에서 우측 상단 [신규 업체 등록] 버튼을 클릭합니다. 모달 맨 왼쪽 상단의 '업체 구분'을 반드시 역할에 맞게 선택해야 외주처 선택창에 자동으로 뜹니다.",
            subSteps: [
              "금형 제작만 하는 업체 → '금형 협력사 (금형 외주처 연동)' 선택",
              "사출 양산만 하는 업체 → '양산 협력사 (양산 외주처 연동)' 선택",
              "금형·양산 둘 다 가능한 업체 → '공급업체(공통)' 선택",
              "업체명·사업자번호·대표자·연락처 입력 후 [업체 정보 저장] 클릭",
            ],
            uiHint: "기초정보 > 공급/외주업체 정보 > [+ 신규 업체 등록]",
            shotIndex: 1,
          },
          {
            id: "m1-2",
            title: "원청 고객사 정보 등록 및 저장하기",
            detail:
              "[기초정보 > 고객정보]는 표 안에서 바로 입력하는 방식입니다. 우측 상단 [등록] 버튼을 누르면 맨 위에 노란색 신규 행이 생성됩니다.",
            subSteps: [
              "고객사식별자(자동 채번 확인), 고객사명, 사업자등록번호, 대표자명, 국가식별자 입력",
              "입력이 끝나면 반드시 좌측의 하늘색 [저장] 버튼을 클릭해 DB에 저장 완료",
            ],
            uiHint: "기초정보 > 고객정보 > [등록] → 내용 입력 → [저장]",
            shotIndex: 2,
          },
          {
            id: "m1-3",
            title: "품목 마스터 등록하기",
            detail:
              "[기초정보 > 품목정보]에서 [+ 신규 품목 등록]을 눌러 품목 8대 구분, 품목식별자(품번), 도면번호, 품목명, 기준단가를 저장합니다.",
            uiHint: "기초정보 > 품목정보 > [+ 신규 품목 등록]",
            shotIndex: 3,
          },
        ],
        warnings: [
          "고객정보 화면에서 [등록]만 누르고 [저장]을 누르지 않은 채 검색/이동하면 입력한 행이 저장되지 않습니다.",
          "신규 외주업체가 로그인까지 해야 한다면, 등록 후 [시스템관리 > 계정관리]에서 로그인 ID를 발급해 주어야 합니다.",
        ],
        tips: [
          {
            question: "신규 공급업체를 등록했는데 원청사 견적이나 프로젝트의 외주처 선택창에 안 보입니다.",
            answer:
              "[공급/외주업체 정보]에서 해당 업체 수정 모달을 열어 '업체 구분'이 [금형 협력사], [양산 협력사], 또는 [공급업체(공통)]으로 되어 있는지 확인하세요. '고객사'로 되어 있으면 외주처 목록에 나오지 않습니다.",
          },
          {
            question: "국가명을 '대한민국' 외 다른 나라로 바꾸고 싶습니다.",
            answer:
              "[공급/외주업체 정보]에서는 국가 입력란을 지우고 자유롭게 입력 가능하며, [고객정보]의 국가식별자도 드롭다운 선택 또는 직접 입력 후 [저장]하시면 됩니다.",
          },
        ],
        matchPaths: [
          "/portal/basic-info/vendor",
          "/portal/basic-info/customer",
          "/portal/basic-info/item",
          "/portal/basic-info/employee",
        ],
      },
      {
        id: "mpsi-prime-quote",
        stepNo: 2,
        shortTitle: "원청사 견적",
        title: "원청사 견적 접수 · 외주 사전의뢰 · 수주확정 · 프로젝트 승격",
        menuPath: "/portal/quotation",
        menuLabel: "금형-견적관리 > 원청사 견적 (수주관리)",
        handoffBadge: "MPSI → 금형·양산외주 → 수주",
        summary:
          "실무 업무의 가장 첫 출발점입니다! 고객사로부터 견적 요청을 받으면 임시 번호(Q번호)로 접수하고, ① 외주처 사전검토를 거쳐 견적을 올리거나 ② MPSI가 직접 견적을 등록한 뒤, 고객사 수주가 확정되면 정식 프로젝트(MI번호)로 승격시킵니다.",
        inputFromPrev: "고객사 견적 요청서(RFQ), 3D/2D 도면, 예상 연간 양산 볼륨, 제출 마감일",
        outputToNext:
          "외주 사전의뢰 시 금형/양산 협력사 포털로 즉시 의뢰 발행 · [수주 확정] → [프로젝트 승격] 시 정식 프로젝트(MI번호) 자동 생성",
        statusFlow: [
          "1. 견적요청접수 (Q번호)",
          "2. 외주사전검토중 (선택)",
          "3. 고객사제출완료",
          "4. 단가협의중 / 답변대기",
          "5. 수주확정 (계약완료)",
          "6. 프로젝트 승격 (MI번호 전환)",
        ],
        screenshots: [
          {
            src: "/guide-shots/live-quotation-list.png",
            label: "1) 원청사 견적 관리대장",
            caption: "우측 상단에 보라색 [견적 검토후 견적등록](외주 선의뢰)과 파란색 [+ 신규 원청사 견적 등록](직접 등록) 2가지 시작 버튼이 있습니다.",
          },
          {
            src: "/guide-shots/live-quotation-prereview.png",
            label: "2) 외주 사전 검토 후 견적등록",
            caption: "고객사에 가격을 내기 전, 금형·양산 외주처에 먼저 도면을 보내 사전 견적을 받아볼 때 사용하는 모달입니다.",
          },
          {
            src: "/guide-shots/live-quotation-register.png",
            label: "3) 신규 원청사 견적 직접 등록",
            caption: "MPSI가 직접 금형 견적가와 LH/RH 패밀리 부품 개당 단가, 공식 견적서 파일을 입력해 등록하는 모달입니다.",
          },
          {
            src: "/guide-shots/mpsi-quote-detail.jpg",
            label: "4) 상세 모달 · 수주확정 · 승격",
            caption: "목록의 [상세/메모]를 열어 Rev.1/Rev.2 네고 견적서 교체, 상태 전환([수주 확정]), 최종 외주처 결정 및 [프로젝트 승격]을 진행합니다.",
          },
        ],
        fieldGuide: [
          { field: "견적번호 (Q 채번)", required: true, example: "Q26014-01 (자동 생성)", desc: "수주 전 임시 번호. 수주 후 승격하면 정식 MI26014P0으로 전환됨" },
          { field: "원청사 (고객사명)", required: true, example: "현대자동차 (남양연구소)", desc: "드롭다운 선택 또는 직접 입력" },
          { field: "견적명 / 제품명(품목명)", required: true, example: "현대 NT5 도어 트림 / Front Door Cover", desc: "기초정보 품목 선택 시 자동 채워짐" },
          { field: "금형 견적가 (원)", required: false, example: "96,000,000", desc: "일회성 금형 투자비 (외주 사전검토 단계에서는 비워둘 수 있음)" },
          { field: "사출 부품 개당 단가", required: false, example: "LH 2,050원 / RH 1,950원", desc: "패밀리 금형(LH/RH) 및 다품목은 [+ 단가 행 추가]로 개별 입력" },
          { field: "사전 의뢰 외주처 선택", required: false, example: "우성정공(주), 대한금형(주) 복수 선택", desc: "[견적 검토후 견적등록] 시 선택하면 해당 협력사 포털로 즉시 발송" },
        ],
        actions: [
          {
            id: "m2-1",
            title: "상황에 맞는 등록 버튼 고르기 (2가지 시작 방법)",
            detail:
              "[금형-견적관리 > 원청사 견적 (수주관리)] 화면 우측 상단에는 시작 버튼이 2개 있습니다. 업무 상황에 따라 딱 하나를 골라 시작하면 됩니다.",
            subSteps: [
              "방법 A — 외주처에 먼저 가격을 물어봐야 할 때: 보라색 [견적 검토후 견적등록] 클릭 → 고객사/제품 정보 + 도면 첨부 + 금형/양산 외주처 복수 선택 후 발행 (선택한 협력사 포털에 자동 등록됨)",
              "방법 B — MPSI가 바로 고객사 견적서를 올릴 때: 파란색 [+ 신규 원청사 견적 등록] 클릭 → 금형가·부품단가·견적서 첨부 후 등록",
            ],
            uiHint: "원청사 견적 > [견적 검토후 견적등록] 또는 [+ 신규 원청사 견적 등록]",
            shotIndex: 0,
          },
          {
            id: "m2-2",
            title: "[방법 A] 외주 사전 검토 의뢰 발행하기",
            detail:
              "보라색 [견적 검토후 견적등록] 모달에서 기본 정보(원청사, 견적명, 제품명)를 입력하고, 아래 '2. 사전 견적 검토 의뢰 외주처 선택'에서 의뢰할 금형 외주처와 양산 외주처 버튼을 클릭해 선택(복수 가능)한 뒤 등록합니다.",
            subSteps: [
              "등록 즉시 상태가 '외주사전검토중'으로 저장되며, 선택한 협력사의 [견적 관리] 화면과 알림 센터로 자동 전송됩니다.",
              "협력사들이 회신한 견적은 [금형 견적 관리] 및 [양산 견적 관리]에서 비교한 뒤, 원청사 견적가에 반영할 수 있습니다.",
            ],
            uiHint: "[견적 검토후 견적등록] 모달 > 외주처 버튼 다중 선택 > 등록",
            shotIndex: 1,
          },
          {
            id: "m2-3",
            title: "[방법 B] 금형가 · LH/RH 부품 단가 · 견적서 파일 입력하기",
            detail:
              "파란색 [+ 신규 원청사 견적 등록] 모달에서 고객사 정보, 예상 양산 볼륨, 금형 견적가, 제출 마감일을 입력합니다. 좌/우(LH/RH) 패밀리 부품이면 [+ 단가 행 추가]로 부품별 단가를 각각 적고, 공식 견적서 파일(Excel/PDF)을 첨부해 [원청사 견적 등록]을 누릅니다.",
            uiHint: "[+ 신규 원청사 견적 등록] > [+ 단가 행 추가] > [파일 추가] > [원청사 견적 등록]",
            shotIndex: 2,
          },
          {
            id: "m2-4",
            title: "고객사 제출 → 네고 버전(Rev.2) 교체 → 수주 확정하기",
            detail:
              "목록 우측 끝 [상세/메모] 버튼을 열어 진행 상태를 순서대로 변경합니다. 고객사 구매팀 네고로 금액이 바뀌면 [견적파일 교체/신규 버전 등록]으로 Rev.2 파일을 올리고 교체 사유를 남깁니다.",
            subSteps: [
              "상태 전환 순서: [고객사 제출완료] → (네고 시) [단가 협의중] / [고객 답변 대기] → 계약 성사 시 [수주 확정 (계약완료)]",
              "수주 확정 후 하단에 열리는 '최종 금형/양산 외주처 결정' 드롭다운에서 발주할 업체를 선택하고 [최종 외주 결정 저장]을 클릭합니다.",
            ],
            uiHint: "목록 [상세/메모] > 상태 전환 버튼 > [수주 확정 (계약완료)]",
            shotIndex: 3,
          },
          {
            id: "m2-5",
            title: "정식 프로젝트로 승격하기 (Q번호 → MI번호)",
            detail:
              "수주가 확정된 건의 상세 모달 상단(또는 하단)에 나타나는 [프로젝트 승격] 버튼을 누르면, 임시 견적번호(예: Q26014-01)가 정식 프로젝트번호(예: MI26014P0)로 변환되어 [프로젝트 관리대장]과 금형·양산 공정에 자동 등록됩니다.",
            uiHint: "수주확정 상세 모달 > [프로젝트 승격]",
            shotIndex: 3,
          },
        ],
        warnings: [
          "Q로 시작하는 번호는 아직 수주 전 '임시 견적' 상태입니다. 반드시 [수주 확정] → [프로젝트 승격]을 거쳐야 정식 프로젝트(MI번호)로 공정 관리가 시작됩니다.",
          "외주 사전의뢰 목록에 원하는 협력사가 안 보인다면 STEP 1([공급/외주업체 정보])에서 업체 구분이 '금형 협력사' 또는 '양산 협력사'로 되어 있는지 확인하세요.",
        ],
        tips: [
          {
            question: "'견적 검토후 견적등록'과 '신규 원청사 견적 등록' 중 무엇을 먼저 써야 하나요?",
            answer:
              "외주처(우성정공, 대한금형, 뉴몰드 등)에 먼저 견적을 받아보고 고객사 제출 가격을 정해야 한다면 보라색 [견적 검토후 견적등록]을 쓰세요. 이미 내부 산출가가 있어 고객사에 바로 제출하는 건이라면 파란색 [+ 신규 원청사 견적 등록]을 쓰시면 됩니다.",
          },
          {
            question: "자체 제작/자체 양산 프로젝트도 여기서 수주 확정할 수 있나요?",
            answer:
              "네, 최종 외주처 결정 드롭다운에서 'MPSI 자체제작팀' 또는 'MPSI 자체사출라인'을 선택하시면 자체 생산으로 프로젝트가 승격됩니다.",
          },
        ],
        matchPaths: ["/portal/quotation"],
      },
      {
        id: "mpsi-project",
        stepNo: 3,
        shortTitle: "프로젝트 관제",
        title: "프로젝트 관리대장 (0~13단계 전체 현황 관제)",
        menuPath: "/portal/project",
        menuLabel: "프로젝트 관리 > 프로젝트 관리대장",
        handoffBadge: "MPSI 통합 관제",
        summary:
          "수주 확정되어 승격된 모든 정식 프로젝트(MI번호)가 모이는 종합 상황판입니다. 각 프로젝트가 지금 0~13단계 중 어디에 있는지, 누구 차례인지 한눈에 파악할 수 있습니다.",
        inputFromPrev: "원청사 견적에서 [프로젝트 승격]된 정식 프로젝트 (또는 직접 등록 프로젝트)",
        outputToNext: "각 업무 메뉴(금형견적·설계·제작·시사출·양산)에서 승인할 때마다 현재 단계가 자동 갱신됨",
        screenshots: [
          {
            src: "/guide-shots/mpsi-project-list.jpg",
            label: "프로젝트 관리대장 목록",
            caption: "모든 프로젝트의 현재 공정 스텝, 금형처·양산처, 목표 T1·양산일정을 한눈에 모니터링합니다.",
          },
          {
            src: "/guide-shots/mpsi-project-process.jpg",
            label: "0~13단계 상세 공정 모달",
            caption: "프로젝트 행을 클릭하면 0~13단계 전체 타임라인과 각 단계 담당자·업무 내역·첨부 서류를 확인할 수 있습니다.",
          },
          {
            src: "/guide-shots/mpsi-project-register.jpg",
            label: "신규 프로젝트 직접 등록",
            caption: "원청사 견적을 거치지 않고 곧바로 프로젝트를 개설해야 할 때 사용하는 등록 모달입니다.",
          },
          {
            src: "/guide-shots/common-alert.jpg",
            label: "상단 업무 메모 알림 센터",
            caption: "협력사가 견적·서류·메모를 올리면 우측 상단 알림에 실시간 도착하며, [해당 메뉴로 이동]으로 바로 검토할 수 있습니다.",
          },
        ],
        actions: [
          {
            id: "m3-1",
            title: "진행 중인 프로젝트 검색 및 상태 확인",
            detail:
              "상단 기간 필터와 프로젝트번호/품명/진행단계 필터를 이용해 관리 중인 프로젝트를 조회합니다. 각 행의 '현재 공정' 배지로 지금 어느 단계에 있는지 바로 알 수 있습니다.",
            uiHint: "프로젝트 관리 > 프로젝트 관리대장",
            shotIndex: 0,
          },
          {
            id: "m3-2",
            title: "14단계(0~13) 전체 공정 흐름도 열기",
            detail:
              "프로젝트 행의 [상세/공정] 버튼을 클릭하면 0단계(견적/수주)부터 13단계(납품시작)까지 완료·진행중·대기 상태가 한눈에 펼쳐지며, 해당 단계 메뉴로 바로 이동할 수 있습니다.",
            uiHint: "프로젝트 행 클릭 > 0~13단계 상세 공정 모달",
            shotIndex: 1,
          },
          {
            id: "m3-3",
            title: "(예외) 원청사 견적 없이 바로 프로젝트 개설하기",
            detail:
              "긴급 건 등으로 원청사 견적을 생략하고 바로 프로젝트를 등록해야 한다면 우측 상단 [신규 프로젝트 등록]에서 기초정보 품목과 금형/양산 외주처를 지정해 개설합니다.",
            uiHint: "[+ 신규 프로젝트 등록]",
            shotIndex: 2,
          },
        ],
        warnings: [
          "프로젝트 관리대장의 0~13단계 팝업은 '조회/관제용'입니다. 실제 승인이나 다음 단계로 넘기는 작업은 각 해당 업무 메뉴(금형견적·설계·시사출·양산 등)에서 진행해야 합니다.",
        ],
        tips: [
          {
            question: "협력사가 자료를 올렸는지 매번 들어가서 확인해야 하나요?",
            answer:
              "아니요! 화면 우측 상단의 빨간 [알림] 버튼을 누르면 어떤 협력사가 어느 프로젝트에 무엇을 올렸는지 즉시 목록으로 뜨고, [해당 메뉴로 이동]을 누르면 바로 해당 화면으로 이동합니다.",
          },
        ],
        matchPaths: ["/portal/project", "/portal/project/notification-log"],
      },
      {
        id: "mpsi-mold-quote",
        stepNo: 4,
        shortTitle: "금형 견적·확정",
        title: "금형 견적 비교 심의 & 최종 금형 제작처 수주 확정",
        menuPath: "/portal/mold-dev/quotation",
        menuLabel: "금형-개발 관리 > 1. 금형 견적 관리",
        handoffBadge: "금형외주 → MPSI 심의·확정",
        summary:
          "금형 협력사들에 금형 제작 견적을 요청하고, 회신된 4대 금형비(재료비·가공비·관리비·특수사양)와 수정 제출 메모를 비교해 최종 제작처를 확정합니다.",
        inputFromPrev: "원청사 견적 사전의뢰 건 또는 프로젝트 대상 금형 견적 의뢰",
        outputToNext: "최종 [수주 확정] 시 프로젝트의 금형처가 자동 고정되고 [2. 제품검토 및 금형설계]에 자동 등재",
        statusFlow: [
          "견적요청 (외주대기)",
          "외주견적제출",
          "견적검토중 / 네고협의",
          "수주확정 (최종 제작처 고정)",
        ],
        screenshots: [
          {
            src: "/guide-shots/mpsi-moldquote-list.jpg",
            label: "1) 금형 견적 관리 목록",
            caption: "의뢰된 금형 견적 건들의 상태(견적요청/외주견적제출/수주확정)와 제출 금액을 비교합니다.",
          },
          {
            src: "/guide-shots/mpsi-moldquote-register.jpg",
            label: "2) 신규 금형 견적 의뢰",
            caption: "대상 프로젝트를 고르면 사양이 자동 채워지며, 의뢰할 금형 협력사를 복수 체크해 3D/2D 근거자료와 함께 발송합니다.",
          },
          {
            src: "/guide-shots/mpsi-moldquote-detail.jpg",
            label: "3) 업체별 비교 심의 & 수주 확정",
            caption: "각 업체의 4대 원가, 첨부 견적서, 최신 수정 제출 메모(이전 차수 이력 포함)를 확인하고 네고 답변 또는 [수주 확정]을 클릭합니다.",
          },
        ],
        actions: [
          {
            id: "m4-1",
            title: "신규 금형 견적 의뢰 발송 (추가 의뢰 시)",
            detail:
              "[신규 금형 견적 등록]을 눌러 프로젝트를 선택하고, 의뢰할 금형 협력사를 복수 체크한 뒤 목표 T1 일정·금형 출고 납기·기술 근거자료(3D/2D)를 첨부해 발송합니다.",
            uiHint: "1. 금형 견적 관리 > [신규 금형 견적 등록]",
            shotIndex: 1,
          },
          {
            id: "m4-2",
            title: "협력사 제출 견적 · 최신 수정 메모 확인 및 네고 답변",
            detail:
              "목록에서 [상세/심의]를 열어 업체별 카드를 펼칩니다. 4대 원가 합계, 첨부 견적서 다운로드, 그리고 '3. 공급업체 작성 소견 및 특약 메모'에서 최신 수정 제출 메모와 이전 차수 이력을 확인합니다.",
            subSteps: [
              "단가 조율이 필요하면 '4. MPSI 답변 및 네고 기록'에 협의 내용을 입력하고 [답변 등록] 클릭 → 해당 협력사로 즉시 알림 발송",
              "협력사가 수정 견적서를 다시 올리면 최신 금액·파일·수정 메모로 자동 갱신됨",
            ],
            uiHint: "[상세/심의] > 3. 특약 메모 확인 · 4. MPSI 답변 등록",
            shotIndex: 2,
          },
          {
            id: "m4-3",
            title: "최종 금형 제작처 [수주 확정]",
            detail:
              "최종 선정할 업체의 [수주 확정] 버튼을 눌러 확정합니다. 나머지 경쟁 업체의 견적은 자동으로 '반려/미성사' 처리되며, 확정된 업체가 프로젝트 관리대장과 [2. 제품검토 및 금형설계]에 자동 반영됩니다.",
            uiHint: "업체 견적 카드 > [수주 확정]",
            shotIndex: 2,
          },
        ],
        warnings: [
          "수주 확정 후에는 해당 업체가 본 프로젝트의 최종 금형 제작처로 고정되므로, 확정 전 최종 네고 금액과 제작 가능일수를 꼭 확인하세요.",
        ],
        tips: [
          {
            question: "협력사가 1차 제출 후 네고해서 2차 수정 견적을 올렸는데, 이전 1차 메모도 볼 수 있나요?",
            answer:
              "네! '3. 공급업체 작성 소견 및 특약 메모' 최상단에 최신 수정 제출 메모가 [2차 수정 제출] 배지와 함께 표시되고, 그 아래에 이전 제출 메모 이력도 함께 보관됩니다.",
          },
        ],
        matchPaths: ["/portal/mold-dev/quotation"],
      },
      {
        id: "mpsi-mold-design",
        stepNo: 5,
        shortTitle: "설계 승인·발주",
        title: "제품검토(DR) · 3D 금형설계 승인 & 소재·금형 발주",
        menuPath: "/portal/mold-dev/design",
        menuLabel: "금형-개발 관리 > 2. 제품검토 및 금형설계",
        handoffBadge: "금형외주 ↔ MPSI 승인",
        summary:
          "금형 수주 확정 후 진행되는 설계 단계입니다. 제품 구현성 검토(DR) → 금형 발주서 발송 → 3D 금형설계 검토 승인 → 소재 선발주 승인 순으로 진행합니다.",
        inputFromPrev: "수주 확정된 프로젝트 및 금형 협력사가 올린 DR 협의록·CAE·3D 설계 데이터",
        outputToNext: "설계 승인 + 소재 발주 승인 시 [3. 금형제작] 단계(소재발주 및 제작)로 전환",
        statusFlow: [
          "제품검토 대기",
          "제품검토 완료 / 최종검토완료",
          "금형 발주서 발송 승인",
          "금형 3D 설계 승인",
          "소재 발주 승인 → 제작 착수",
        ],
        screenshots: [
          {
            src: "/guide-shots/mpsi-design-list.jpg",
            label: "제품검토 및 금형설계 목록",
            caption: "프로젝트별 제품검토 현황, 금형설계 현황, 소재발주·금형발주 승인 상태를 한눈에 확인합니다.",
          },
          {
            src: "/guide-shots/mpsi-design-approve.jpg",
            label: "검토 승인 및 발주 모달",
            caption: "협력사가 제출한 협의록·CAE·3D 설계 파일을 내려받아 검토하고, 수정요청 또는 최종 승인·발주 버튼을 실행합니다.",
          },
        ],
        actions: [
          {
            id: "m5-1",
            title: "제품검토(DR) 승인 및 금형 발주서 발송",
            detail:
              "대상 프로젝트의 [제품검토 승인]을 열어 협력사가 올린 협의록·CAE 보고서를 확인합니다. 보완이 필요하면 [수정요청], 이상이 없으면 [검토완료 → 최종검토완료] 후 [발주서 금형처에 발송 승인]을 누릅니다.",
            uiHint: "2. 제품검토 및 금형설계 > [제품검토 승인] → [발주서 발송 승인]",
            shotIndex: 1,
          },
          {
            id: "m5-2",
            title: "3D 금형설계 승인 및 소재 선발주 승인",
            detail:
              "금형 협력사가 3D 금형설계 승인 요청을 올리면, [금형 설계 승인] 모달에서 도면을 검토하고 [금형 3D data 검토 완료] 및 [소재 발주 승인]을 클릭합니다.",
            uiHint: "[금형 설계 승인] → [소재 발주 승인]",
            shotIndex: 1,
          },
        ],
        tips: [
          {
            question: "설계 승인이나 수정요청을 누르면 협력사에 바로 전달되나요?",
            answer:
              "네, 모든 상태 전환과 메모는 해당 금형 협력사 포털과 알림 센터로 실시간 전송됩니다.",
          },
        ],
        matchPaths: ["/portal/mold-dev/design"],
      },
      {
        id: "mpsi-mold-mfg",
        stepNo: 6,
        shortTitle: "금형제작 확인",
        title: "금형제작 진척 & 주간 공정일정표 모니터링",
        menuPath: "/portal/mold-dev/manufacture",
        menuLabel: "금형-개발 관리 > 3. 금형제작",
        handoffBadge: "금형외주 → MPSI 확인",
        summary:
          "소재 발주 후 실제 금형 가공이 진행되는 단계입니다. MPSI 본사는 금형처가 매주 올리는 공정일정표와 가공 상태를 실시간 모니터링하고 피드백을 남깁니다.",
        inputFromPrev: "금형 협력사가 업로드한 금형 제작 일정표 및 가공 상태(설계→가공→습합→육성)",
        outputToNext: "금형 협력사가 상태를 '금형 육성 중'으로 저장하면 [4. 시사출/금형 육성]에 자동 등재",
        statusFlow: ["미입력", "금형 설계 중", "가공 중", "습합 중", "금형 육성 중 → 시사출 연계"],
        screenshots: [
          {
            src: "/guide-shots/mpsi-mfg-list.jpg",
            label: "금형제작 관리대장",
            caption: "프로젝트별 금형제작 현황(가공 중/습합 중/육성 중)과 목표 T1 일정을 확인합니다.",
          },
          {
            src: "/guide-shots/mpsi-mfg-detail.jpg",
            label: "제작 상세 및 일정표·피드백",
            caption: "금형처가 올린 최신 공정일정표를 다운로드하고, 본사 피드백 메모를 남겨 일정을 조율합니다.",
          },
        ],
        actions: [
          {
            id: "m6-1",
            title: "제작 현황 조회 및 일정 지연 점검",
            detail:
              "[3. 금형제작] 목록에서 프로젝트별 가공 진행 상태와 목표 T1 일자를 점검합니다.",
            uiHint: "금형-개발 관리 > 3. 금형제작",
            shotIndex: 0,
          },
          {
            id: "m6-2",
            title: "공정일정표 다운로드 및 본사 피드백 메모 작성",
            detail:
              "상세 모달에서 금형처가 업로드한 일정표(Excel/PDF)를 내려받아 확인하고, 납기 단축이나 수정 요청 사항이 있으면 피드백 메모를 등록합니다.",
            uiHint: "상세 모달 > 일정표 다운로드 · 본사 피드백 메모",
            shotIndex: 1,
          },
        ],
        tips: [
          {
            question: "MPSI 화면에서 가공 상태(가공 중/습합 중)를 바꿀 수 있나요?",
            answer:
              "외주 제작 건의 가공 상태 업데이트는 실제 작업을 하는 금형 협력사 포털에서 수행하며, MPSI 화면은 실시간 조회 및 피드백 전용입니다.",
          },
        ],
        matchPaths: ["/portal/mold-dev/manufacture"],
      },
      {
        id: "mpsi-mold-trial",
        stepNo: 7,
        shortTitle: "시사출·5대서류",
        title: "시사출(T1~T4) 판정 · 5대 서류 승인 & 양산처 이관",
        menuPath: "/portal/mold-dev/trial",
        menuLabel: "금형-개발 관리 > 4. 시사출/금형 육성 및 승인",
        handoffBadge: "금형 → MPSI 승인 → 양산",
        summary:
          "금형 개발의 마무리 관문입니다. T1~T4 시사출 성적서를 판정(Pass/Fail)하고, 5대 필수 승인서류를 모두 승인한 뒤 양산 협력사로 금형을 이관합니다.",
        inputFromPrev: "금형 협력사의 시사출 실적(C/T, 성적서) 및 5대 필수 승인 서류 파일",
        outputToNext: "5대 서류 5/5 전수 승인 + 이관 완료일 저장 시 Step 11(시양산)으로 전환",
        statusFlow: ["T1 시사출 제출", "Fail(금형수정) → T2~T4 재시사출", "Pass 승인", "5대 서류 5/5 승인", "이관 완료일 저장 → 양산 연계"],
        screenshots: [
          {
            src: "/guide-shots/mpsi-trial-list.jpg",
            label: "1) 시사출/금형 육성 목록",
            caption: "프로젝트별 현재 시사출 차수(T1~T4), 판정 결과, 5대 서류 승인 현황을 조회합니다.",
          },
          {
            src: "/guide-shots/mpsi-trial-detail.jpg",
            label: "2) 차수별 시사출 결과 판정",
            caption: "금형처가 올린 C/T 실측값과 측정 성적서를 확인해 Pass(양산승인) 또는 Fail(금형수정) 판정을 내립니다.",
          },
          {
            src: "/guide-shots/mpsi-trial-transfer.jpg",
            label: "3) 5대 필수 서류 승인 & 금형 이관",
            caption: "5대 서류 각각에 [승인] 또는 [반려]를 누르고, 사출 양산처·이관 완료실적일을 저장하면 양산 단계로 넘어갑니다.",
          },
        ],
        actions: [
          {
            id: "m7-1",
            title: "T1~T4 시사출 결과 확인 및 Pass/Fail 판정",
            detail:
              "[상세보기]를 열어 금형처가 입력한 실측 C/T, 치수/외관/사양 결과, 성적서 파일을 확인합니다. 수정이 필요하면 Fail(금형수정) + 수정 요청 메모, 적합하면 [시사출 결과 승인 (Pass)]를 클릭합니다.",
            uiHint: "4. 시사출/금형 육성 > [상세보기] > [시사출 결과 승인 (Pass)]",
            shotIndex: 1,
          },
          {
            id: "m7-2",
            title: "5대 필수 승인 서류 전수 검증 (승인 / 반려)",
            detail:
              "모달 상단의 [금형 이관 (5대 필수 서류)] 탭에서 아래 5개 서류를 다운로드해 검토하고 각각 [승인] 또는 [반려(보완요청)]을 누릅니다.",
            subSteps: [
              "① 금형승인원 (금형 및 최종샘플사진)",
              "② CAE 보고서",
              "③ 시사출 완료 보고서 (사출조건표 포함)",
              "④ 금형 제작 사양서",
              "⑤ 금형 검사 체크리스트",
            ],
            uiHint: "금형 이관 탭 > 5개 서류 각각 [승인] / [반려]",
            shotIndex: 2,
          },
          {
            id: "m7-3",
            title: "이관 받을 양산처 확인 & 이관 완료실적일 저장",
            detail:
              "5/5건 승인이 완료되면 이관 계획일과 실제 금형이 양산처로 넘어간 '이관 완료일(실적)'을 입력하고 [저장]을 누릅니다. 즉시 프로젝트가 Step 11(시양산)로 전환됩니다.",
            uiHint: "이관 계획일 · 이관 완료일(실적) > [저장]",
            shotIndex: 2,
          },
        ],
        warnings: [
          "5대 서류가 5/5 모두 승인되어도 '이관 완료일(실적)'을 입력해 저장해야 프로젝트 관리대장이 Step 11(시양산)로 넘어갑니다.",
        ],
        tips: [
          {
            question: "특정 서류 1개만 수정이 필요하면 전부 반려해야 하나요?",
            answer:
              "아니요. 보완이 필요한 서류 1개만 [반려]와 보완 사유를 입력하시면 되며, 나머지 4개는 승인 상태를 유지합니다.",
          },
        ],
        matchPaths: ["/portal/mold-dev/trial"],
      },
      {
        id: "mpsi-mass-quote",
        stepNo: 8,
        shortTitle: "양산 견적·확정",
        title: "사출 양산 견적 비교 심의 & 단가 확정",
        menuPath: "/portal/mass-prod/quotation",
        menuLabel: "금형-양산 관리 > 1. 양산 견적 관리",
        handoffBadge: "양산외주 → MPSI 단가확정",
        summary:
          "사출 양산 협력사에 개당 사출 단가 견적을 의뢰하고, 제출된 원가계산서(재료비·가공비·경비·이윤)를 비교·네고해 최종 양산처를 확정합니다.",
        inputFromPrev: "원청사 사전의뢰 또는 금형 이관 완료 프로젝트에 대한 양산 견적 의뢰",
        outputToNext: "최종 [수주 확정] 시 '단가합의완료' 상태가 되며 [2. 양산성 검증/시양산]으로 연계",
        statusFlow: ["견적요청(외주대기)", "외주견적제출", "검토/네고협의", "단가합의완료 (수주확정)"],
        screenshots: [
          {
            src: "/guide-shots/mpsi-massquote-list.jpg",
            label: "1) 양산 견적 관리대장",
            caption: "사출 양산처별 제출 개당 단가와 진행 상태(견적요청/검토중/단가합의완료)를 비교합니다.",
          },
          {
            src: "/guide-shots/mpsi-massquote-detail.jpg",
            label: "2) 양산 견적 비교 심의 & 단가 확정",
            caption: "양산 협력사가 제출한 C/T, 원가 항목, 원가계산서 파일을 검토하고 네고 답변 또는 [수주 확정]을 처리합니다.",
          },
        ],
        actions: [
          {
            id: "m8-1",
            title: "신규 양산 견적 의뢰 등록 (수동 의뢰)",
            detail:
              "[신규 양산 견적 등록]을 눌러 대상 프로젝트와 의뢰할 양산 협력사(복수 선택)를 지정하고 사양서를 첨부해 견적 요청을 발송합니다.",
            uiHint: "1. 양산 견적 관리 > [신규 양산 견적 등록]",
            shotIndex: 0,
          },
          {
            id: "m8-2",
            title: "업체별 개당 단가 비교 · 네고 협의 → 수주 확정",
            detail:
              "[상세/심의]에서 양산처별 개당 단가, C/T, 원가계산서를 비교하고, 최종 선정 업체의 [수주 확정]을 눌러 단가를 확정합니다.",
            uiHint: "[상세/심의] > [검토시작] → [수주 확정]",
            shotIndex: 1,
          },
        ],
        tips: [
          {
            question: "금형 이관 완료 시 양산 견적이 자동으로 생성되나요?",
            answer:
              "수동 등록 정책에 따라 [1. 양산 견적 관리]에서 필요한 프로젝트에 대해 직접 [신규 양산 견적 등록]으로 의뢰를 생성해 주시면 됩니다.",
          },
        ],
        matchPaths: ["/portal/mass-prod/quotation"],
      },
      {
        id: "mpsi-mass-ppap",
        stepNo: 9,
        shortTitle: "시양산·PPAP·PM",
        title: "시양산 검증(12H/Cpk) · PPAP 최종 승인 & 설변·PM",
        menuPath: "/portal/mass-prod/validation",
        menuLabel: "금형-양산 관리 > 2. 시양산 · 3. PPAP · 4. 설변 PM",
        handoffBadge: "양산외주 ↔ MPSI 최종승인",
        summary:
          "이관된 금형의 시양산 검증(12H 연속가동·Cpk)을 합격 판정하고, PPAP 최종 승인으로 정식 양산에 돌입한 뒤 사후 설계변경과 PM 보전을 관리합니다.",
        inputFromPrev: "양산 협력사가 제출한 시양산 6대 성적서 및 PPAP 패키지",
        outputToNext: "PPAP [Pass] 승인 시 정식 구매발주(PO) 연동 및 Step 13(양산 승인/납품시작) 완료",
        statusFlow: ["시양산 제출", "6대 항목 적합 판정", "PPAP 패키지 제출", "PPAP 최종 승인 (PO 연동)", "양산 중 설변/PM 보전"],
        screenshots: [
          {
            src: "/guide-shots/mpsi-validation-list.jpg",
            label: "1) 시양산 검증 목록",
            caption: "양산 협력사가 제출한 시양산(12H 연속가동·수율·Cpk) 검증 진행 현황을 조회합니다.",
          },
          {
            src: "/guide-shots/mpsi-validation-detail.jpg",
            label: "2) 시양산 6대 항목 검증/판정",
            caption: "치수·외관·금형검사·시사출·공정능력(Cpk)·CAPA 6대 성적서를 확인하고 [적합 판정] 시 PPAP 단계로 자동 연계됩니다.",
          },
          {
            src: "/guide-shots/mpsi-ppap-list.jpg",
            label: "3) 양산 승인(PPAP) 목록",
            caption: "시양산 합격 후 넘어온 프로젝트들의 PPAP 심사 및 최종 승인 상태를 관리합니다.",
          },
          {
            src: "/guide-shots/mpsi-ppap-detail.jpg",
            label: "4) PPAP 최종 양산 승인 모달",
            caption: "제출된 PPAP 패키지를 승인하고 [Pass 최종 양산 승인]을 누르면 전체 프로젝트가 최종 승인 완료됩니다.",
          },
        ],
        actions: [
          {
            id: "m9-1",
            title: "[2. 양산성 검증/시양산] 6대 성적서 확인 및 적합 판정",
            detail:
              "양산처가 올린 시양산 성적서(치수·외관·금형검사·시사출·Cpk·CAPA)를 검토하고 6개 항목 적합 체크 후 [[적합 판정] 양산승인 및 PPAP 연동 확정]을 누릅니다.",
            uiHint: "2. 양산성 검증/시양산 > [상세 검증/판정] > [적합 판정]",
            shotIndex: 1,
          },
          {
            id: "m9-2",
            title: "[3. 양산 승인(PPAP)] 패키지 승인 및 최종 Pass 확정",
            detail:
              "양산처가 제출한 PPAP 문서 패키지를 검토해 승인한 뒤, [[Pass] 최종 양산 승인 (PO 생성 연동)] 버튼을 클릭하면 프로젝트 관리대장이 최종 단계(양산 승인/납품시작)로 완료됩니다.",
            uiHint: "3. 양산 승인(PPAP) > [심사/승인] > [Pass 최종 양산 승인]",
            shotIndex: 3,
          },
          {
            id: "m9-3",
            title: "[4. 설변 PM관리] 양산 중 설계변경 및 누적 타수 PM 관리",
            detail:
              "양산 개시 후 발생하는 설계변경(E채번)과 누적 타수 기반 금형 PM 예방보전은 [4. 설변 PM관리]에서 차수별 이력과 메모로 지속 관리합니다.",
            uiHint: "금형-양산 관리 > 4. 설변 PM관리",
            shotIndex: 2,
          },
        ],
        tips: [
          {
            question: "시양산이나 PPAP에서 보완이 필요하면 어떻게 하나요?",
            answer:
              "반려(보완요청) 버튼과 함께 구체적인 사유를 입력해 저장하면 양산 협력사에 알림이 전송되고, 협력사가 다음 차수(T2 / 2회차)로 보완 서류를 재제출할 수 있습니다.",
          },
        ],
        matchPaths: [
          "/portal/mass-prod/validation",
          "/portal/mass-prod/ppap",
        ],
      },
      {
        id: "mpsi-revision",
        stepNo: 10,
        shortTitle: "설변(E001) 관리",
        title: "설계변경(설변 · E001) 발의 · 차수 분리 · 설변 팝업 상세 안내",
        menuPath: "/portal/mass-prod/revision",
        menuLabel: "프로젝트 관리대장 > [설계변경 발의] · 금형-양산 > 4. 설변 PM관리",
        handoffBadge: "MPSI ↔ 금형·양산외주 설변",
        summary:
          "초도 신작(N001) 양산 승인 이후 고객사 사양 변경(설변)이 발생하면 기존 N001 이력을 동결 보존한 채 E001(2차 E002) 차수를 발의하고, 설변 차수 이력 팝업과 설변 입력 팝업으로 양산 재개 일정·사양서·메모를 관리합니다.",
        inputFromPrev: "초도 신작(N001) 완료 프로젝트 및 고객사 설계변경 요청서(ECR/ECO)",
        outputToNext:
          "프로젝트 관리대장에 N001(동결) + E001(활성) 차수 분리 생성 · 설변 PM관리 화면에 [E001 / 설변 중] 상태 자동 등록",
        statusFlow: [
          "1. N001 양산 완료 (Step 13)",
          "2. [설계변경(E001) 발의] 클릭",
          "3. N001 이력 동결 · E001 활성",
          "4. 차수별 DB 이력 팝업 비교",
          "5. [설변 중] 입력 팝업 (양산시작일·첨부·메모)",
          "6. 완료 후 [상태전환] → 양산 중 / PM 중",
        ],
        screenshots: [
          {
            src: "/guide-shots/live-revision-project-modal.png",
            label: "1) [팝업] 프로젝트 0~13단계 모달 > [설계변경(E채번) 발의]",
            caption:
              "프로젝트 상세 공정 팝업 우측 상단의 주황색 [설계변경(E001/E002 채번) 발의] 버튼을 누르면 기존 차수는 그대로 보존되고 새 설변 차수가 즉시 채번됩니다.",
          },
          {
            src: "/guide-shots/live-revision-project-list.png",
            label: "2) 프로젝트 관리대장 — N001(동결) · E001(활성) 차수 분리 목록",
            caption:
              "설변이 발의된 프로젝트는 [+1] 버튼을 펼쳐 회색 잠금 처리된 과거 N001 이력과 보라색으로 활성화된 현재 E001 차수를 위아래로 비교 확인할 수 있습니다.",
          },
          {
            src: "/guide-shots/live-revision-history-modal.png",
            label: "3) [팝업] N001 / E001 차수별 DB 이력 비교 모달",
            caption:
              "설변 PM관리 목록에서 분홍색 [E001] 배지를 클릭하면 뜨는 팝업입니다. N001(신작)과 E001(설변)의 ①제품검토 ②견적 ③시사출 ④시양산 4대 핵심 이력을 DB에서 실시간 조회해 비교합니다.",
          },
          {
            src: "/guide-shots/live-revision-input-modal.png",
            label: "4) [팝업] 설계 변경 입력 화면 (현재 상태: 설변 중 팝업)",
            caption:
              "목록에서 노란색 [설변 중] 배지 또는 [입력/상세] 버튼을 누르면 뜨는 팝업입니다. 설변 반영 후 초도 양산 시작일 입력([입력 확인])과 사양서 첨부·업무 이력 메모([등록])를 처리합니다.",
          },
          {
            src: "/guide-shots/live-mpsi-revision-list.png",
            label: "5) MPSI 4. 설변 PM관리 (자체 사출공장 전용 목록)",
            caption:
              "MPSI 본사 메뉴 [4. 설변 PM관리 (자체)]에서는 자체 사출라인 배정 프로젝트의 설변·PM을 관리합니다. 상단 드롭다운으로 설변 중 / PM 중 / 양산 중 전체 필터링이 가능합니다.",
          },
        ],
        fieldGuide: [
          {
            field: "차수 구분 (N001 / E001 / E002)",
            required: true,
            example: "N001 → E001 → E002",
            desc: "N001은 초도 신작, E001은 1차 설변, E002는 2차 설변. 발의 시 자동 채번되며 이전 차수는 자동 동결",
          },
          {
            field: "[팝업] 차수별 DB 이력 4대 카드",
            required: false,
            example: "제품검토 · 견적 · 시사출 · 시양산",
            desc: "목록의 [E001] 배지 클릭 시 열리며, N001/E001 각 차수의 승인 이력을 읽기 전용으로 비교 조회",
          },
          {
            field: "[팝업] 양산 시작 일 (설변 입력)",
            required: false,
            example: "2027-03-10",
            desc: "설계변경 반영 후 초도 양산 개시일. 날짜 선택 후 [입력 확인] 클릭 시 DB 저장 및 프로젝트 관리대장 동기화",
          },
          {
            field: "[팝업] 첨부 파일 & 업무 이력 메모",
            required: false,
            example: "EV9_E001_설변사양서.pdf + 메모",
            desc: "[첨부] 버튼으로 파일 업로드 후 메모를 입력해 [등록] 클릭 시 작성 회사명·시간과 함께 영구 누적 보존",
          },
          {
            field: "목록 상단 상태 필터",
            required: false,
            example: "E채번 전체 보기 (양산 중 포함)",
            desc: "기본값은 '설변 중/PM 중'만 표시. '양산 중'으로 복귀한 설변 이력까지 보려면 [E채번 전체 보기] 선택",
          },
        ],
        actions: [
          {
            id: "m10-1",
            title: "[팝업 1] 프로젝트 상세 공정 모달에서 [설계변경(E001 채번) 발의]",
            detail:
              "[프로젝트 관리 > 프로젝트 관리대장]에서 설변이 필요한 프로젝트의 [처리/검수](또는 프로젝트번호)를 클릭해 상세 모달을 열고, 우측 상단 주황색 [설계변경(E001 채번) 발의] 버튼을 누릅니다.",
            subSteps: [
              "확인 팝업에서 [확인]을 누르면 기존 N001 프로젝트의 실적·일정은 그대로 동결 보존됩니다.",
              "동일 프로젝트 번호 아래에 E001 차수가 신규 생성되어 Step 1(제품 data 접수)부터 설변 관리가 시작됩니다.",
              "이후 2차 설변이 필요하면 E001 모달 상단 버튼이 자동으로 [설계변경(E002 채번) 발의]로 바뀝니다.",
            ],
            uiHint: "프로젝트 관리대장 > 프로젝트 클릭 > [설계변경(E001 채번) 발의]",
            shotIndex: 0,
          },
          {
            id: "m10-2",
            title: "프로젝트 관리대장에서 N001(과거 동결) · E001(활성) 차수 확인",
            detail:
              "목록에서 설변 프로젝트 좌측의 [+1] 버튼을 누르면 위쪽의 회색 N001 행(수정/삭제 잠금)과 아래쪽의 보라색 E001 활성 행이 함께 펼쳐집니다.",
            subSteps: [
              "설변 금형 수정 후 재시사출이 필요하면 [금형-개발 > 4. 시사출/금형 육성 및 승인]에서 [+ 다음 차수 (T2) 검사등록]으로 T2 시사출 성적서를 등록하고 MPSI 승인(Pass)할 수 있습니다.",
            ],
            uiHint: "프로젝트 관리대장 > [+1] 확장 버튼 / [- 접기]",
            shotIndex: 1,
          },
          {
            id: "m10-3",
            title: "[팝업 2] 설변 PM관리 목록의 [E001] 클릭 → 차수별 DB 이력 모달 보기",
            detail:
              "설변 PM관리 목록에서 분홍색 [E001] 배지를 클릭하면 [신작(N001) 및 설계변경(E001...) 차수별 DB 이력] 팝업이 열립니다.",
            subSteps: [
              "팝업 안에는 N001 카드와 E001 카드가 시간순으로 나열되며, 각 카드마다 ① 3D 제품 모델 검토 승인 내용 ② 금형/사출 견적 검토 확정 내용 ③ 금형처 시사출 보고서 내용 ④ 양산처 시양산 보고서 내용이 실시간 DB 데이터로 표시됩니다.",
            ],
            uiHint: "설변 PM관리 > 목록 [E001] 배지 클릭",
            shotIndex: 2,
          },
          {
            id: "m10-4",
            title: "[팝업 3] [설변 중] 또는 [입력/상세] 클릭 → 설계 변경 입력 팝업 작성",
            detail:
              "현재 상태가 '설변 중'인 행에서 노란색 [설변 중] 배지 또는 우측 [입력/상세] 버튼을 누르면 [설계 변경 입력 화면] 팝업이 열립니다.",
            subSteps: [
              "① 상단 요약: 프로젝트번호, 신작/설변(E001), 제품명, 금형번호는 자동 바인딩됩니다.",
              "② 업무 이력 메모 & 파일 첨부(먼저 권장): [첨부] 버튼으로 설변 사양서/성적서 파일을 올리고 메모 입력 후 주황색 [등록]을 누르면 파일명·작성자·시간이 하단 다크 로그에 영구 저장됩니다.",
              "③ 양산 시작 일자 입력: 설변 후 초도 양산 개시일을 캘린더에서 선택하고 [입력 확인]을 누르면 DB에 영구 저장되고 프로젝트 관리대장의 양산 시작일과 자동 동기화됩니다.",
            ],
            uiHint: "설변 PM관리 > [설변 중] 또는 [입력/상세] > 메모 [등록] → 양산 시작일 [입력 확인]",
            shotIndex: 3,
          },
          {
            id: "m10-5",
            title: "자체 사출(MPSI 본사) vs 외주 사출(양산 협력사) 관리 화면 구분",
            detail:
              "MPSI 본사의 [금형-양산 관리 > 4. 설변 PM관리 (자체)] 메뉴는 MPSI 자체 사출라인 프로젝트 전용입니다. 외주 양산처((주)뉴몰드 등)에 배정된 프로젝트는 해당 양산 협력사 포털의 [설변 PM관리]에서 직접 입력하고 MPSI 알림으로 공유됩니다.",
            uiHint: "금형-양산 관리 > 4. 설변 PM관리 (자체)",
            shotIndex: 4,
          },
        ],
        warnings: [
          "[설계 변경 입력 화면] 팝업에서 [입력 확인]을 누르면 양산 시작일이 저장되면서 팝업이 자동으로 닫힙니다. 설변 첨부파일이나 메모를 함께 등록할 때는 메모 [등록]을 먼저 진행한 뒤 [입력 확인]을 누르세요.",
          "MPSI 본사의 [4. 설변 PM관리 (자체)]에는 자체 사출 프로젝트만 표시됩니다. 외주 양산처 설변 건이 보이지 않는 것은 정상 필터 동작이며, 양산 협력사 포털에서 관리됩니다.",
          "설변(E001)을 발의하면 과거 N001 행은 감사 이력 보존을 위해 자동으로 수정/삭제가 잠깁니다.",
        ],
        tips: [
          {
            question: "설변 파일을 잘못 올려서 다시 올리면 기존 메모도 지워지나요?",
            answer:
              "아니요. 파일을 재업로드하면 최신 파일로 교체되지만, 이전에 등록한 모든 업무 이력 메모와 작성자·시간 기록은 DB에 영구 누적 보존됩니다.",
          },
          {
            question: "설변이 끝난 뒤 정기 PM 점검이나 정상 양산으로 바꾸려면 어떻게 하나요?",
            answer:
              "다음 단계(STEP 11. 금형 PM 관리)에서 안내하는 [상태전환] 팝업을 열어 '금형 PM (PM 중)' 또는 '정상 양산 (양산 중)'으로 사유와 함께 전환하시면 됩니다.",
          },
        ],
        matchPaths: ["/portal/mass-prod/revision"],
      },
      {
        id: "mpsi-pm",
        stepNo: 11,
        shortTitle: "금형 PM 관리",
        title: "금형 PM (예방보전 · 1~30차) & 상태 전환 팝업 상세 안내",
        menuPath: "/portal/mass-prod/revision",
        menuLabel: "설변 PM관리 > [상태전환] 팝업 · [PM 중] 입력 팝업",
        handoffBadge: "양산 금형 수명·예방보전",
        summary:
          "양산 중인 금형의 누적 타수(샷수)에 따라 정기 예방보전(PM)을 1차부터 30차까지 순차 관리하는 단계입니다. [상태전환] 팝업으로 상태를 바꾸고, [PM 입력] 팝업에서 타수·공정·계획/실적 일정을 기록합니다.",
        inputFromPrev: "양산 가동 중이거나 설변(E001)이 완료된 금형 프로젝트 및 누적 타수 현황",
        outputToNext:
          "상태 전환 이력(설변 중↔PM 중↔양산 중)과 1~30차 PM 타수·공정·계획/실적 일정이 PostgreSQL DB에 영구 기록",
        statusFlow: [
          "1. [상태전환] 팝업 열기",
          "2. '금형 PM (PM 중)' 선택 + 사유 확정",
          "3. [PM 중] / [입력/상세] → PM 입력 팝업",
          "4. 1~30차 차수 · 타수 · 5단계 공정 · 일정 [저장하기]",
          "5. PM 완료 → [상태전환] '정상 양산 (양산 중)' 복귀",
        ],
        screenshots: [
          {
            src: "/guide-shots/live-revision-state-modal.png",
            label: "1) [팝업] 프로젝트 상태 전환 모달 (설변 중 ↔ PM 중 ↔ 양산 중)",
            caption:
              "목록 우측 [상태전환] 버튼을 누르면 뜨는 팝업입니다. 3가지 목표 상태 중 하나를 고르고 전환 사유를 입력해 [상태 전환 확정]을 누르면 즉시 전환되며, 하단 다크 박스에 모든 전환 이력이 누적됩니다.",
          },
          {
            src: "/guide-shots/live-revision-pm-modal.png",
            label: "2) [팝업] 금형 PM 입력 대시보드 모달 (1~30차 · 사양 · 5단계 공정 · 일정표)",
            caption:
              "상태가 [PM 중]일 때 [입력/상세]를 누르면 열리는 전용 PM 팝업입니다. 1~30차 순차 그리드, 누적 타수/보증 샷/PM 주기, 5단계 진행 공정, 빨강(계획)/파랑(실적) 일정표, 업무 메모를 한 화면에서 저장합니다.",
          },
          {
            src: "/guide-shots/live-vendor-mass-revision-e001.png",
            label: "3) 설변·PM 현황표 클릭 포인트 한눈에 보기",
            caption:
              "목록에서 [E001] 클릭 → 차수 이력 팝업 / 노란색 [현재 상태] 또는 [입력/상세] 클릭 → 상태별 입력 팝업(설변 중이면 설변 팝업, PM 중이면 PM 팝업) / [상태전환] 클릭 → 상태 전환 팝업이 열립니다.",
          },
        ],
        fieldGuide: [
          {
            field: "[상태전환 팝업] 목표 상태 3종",
            required: true,
            example: "설변 중 / PM 중 / 양산 중",
            desc: "현재 상태에 따라 [입력/상세] 클릭 시 열리는 팝업이 달라짐 (설변 중→설변 팝업, PM 중→PM 팝업)",
          },
          {
            field: "[상태전환 팝업] 상태 전환 사유",
            required: true,
            example: "5만 타수 도래 정기 분해세척 PM 착수",
            desc: "전환 사유는 필수 입력이며, 팝업 하단 '상태 전환 사유 및 이력'에 작성 시간과 함께 DB 영구 보존",
          },
          {
            field: "[PM 팝업] 차수 순차 그리드 (1~30차)",
            required: true,
            example: "1차(완료✓) → 2차(차기 착수)",
            desc: "파랑✓=완료(과거 열람), 노랑=현재 선택, 점선=다음 착수 가능, 회색=순차 잠금(건너뛰기 불가)",
          },
          {
            field: "[PM 팝업] 누적 금형타수 / PM 주기",
            required: true,
            example: "50,000 샷 / 40,000 샷",
            desc: "숫자만 입력(자동 콤마 표시). 파란색 '금형 보증 샷' 카드는 MPSI 프로젝트 마스터 보증수명과 자동 연동",
          },
          {
            field: "[PM 팝업] 진행 공정 선택 (5단계)",
            required: true,
            example: "1. 금형 분해 점검 중 ~ 5. 양산 대기 중",
            desc: "①분해 점검 → ②부식 수정 → ③금형 조립 → ④시사출 확인 → ⑤양산 대기 중 선택 시 목록 '진행 공정'에 실시간 반영",
          },
          {
            field: "[PM 팝업] 진행 일정표 (계획 / 실적)",
            required: false,
            example: "PM 시작일 · PM 완료일 · 양산 시작일",
            desc: "빨간색 행은 계획 일정, 파란색 행은 실제 완료 실적 일정을 캘린더로 입력해 계획 대비 실적 비교",
          },
        ],
        actions: [
          {
            id: "m11-1",
            title: "[팝업 1] [상태전환] 모달에서 '금형 PM (PM 중)'으로 상태 전환",
            detail:
              "설변 PM관리 목록 우측의 주황색 [상태전환] 버튼을 클릭하면 [프로젝트 상태 전환] 팝업이 열립니다. 가운데 [금형 PM (PM 중)] 카드를 선택하고 전환 사유를 입력한 뒤 [상태 전환 확정]을 누릅니다.",
            subSteps: [
              "전환 사유는 팝업 하단 '상태 전환 사유 및 이력' 다크 박스에 영구 누적 기록됩니다.",
              "상태가 'PM 중'으로 바뀌어야 [입력/상세] 클릭 시 1~30차 PM 입력 대시보드 팝업이 열립니다.",
            ],
            uiHint: "설변 PM관리 > [상태전환] > [금형 PM (PM 중)] > 사유 입력 > [상태 전환 확정]",
            shotIndex: 0,
          },
          {
            id: "m11-2",
            title: "[팝업 2] PM 입력 팝업 상단 — 1~30차 차수 선택 및 7대 타수/사양 입력",
            detail:
              "목록에서 노란색 [PM 중] 배지 또는 [입력/상세] 버튼을 눌러 [PM 입력] 팝업을 엽니다. 1차~30차 그리드에서 작업할 차수(최초는 1차)를 확인하고 타수·사유·주기를 입력합니다.",
            subSteps: [
              "상단 검은 요약 바에는 고객사·차종·제품명·품번·금형번호·캐비티·금형제작처가 자동 연동됩니다.",
              "1행 입력: [현재 PM 차수(자동)] · [누적 금형타수(Shot)] · [PM 사유(작업 개요, 예: 정기 분해세척 및 이젝터핀 점검)].",
              "2행 입력: [직전 PM 일자 / 직전 누적 타수] · [양산 시작 일자] · [금형 보증 샷(MPSI 보증수명 자동 연동)] · [PM 주기(예: 40,000샷)].",
            ],
            uiHint: "PM 입력 팝업 > 1~30차 그리드 + 상단 사양 입력 카드",
            shotIndex: 1,
          },
          {
            id: "m11-3",
            title: "[팝업 2] PM 입력 팝업 하단 — 5단계 진행 공정 · 계획/실적 일정표 · [저장하기]",
            detail:
              "중간 녹색 박스의 '진행 공정 선택' 드롭다운에서 현재 작업 단계를 고르고, 아래 일정표의 계획(빨강)/실적(파랑) 날짜와 업무 이력 메모를 입력한 뒤 우측 하단 초록색 [저장하기] 버튼을 클릭합니다.",
            subSteps: [
              "5단계 진행 공정: 1. 금형 분해 점검 중 → 2. 부식 수정 중 → 3. 금형 조립 중 → 4. 시사출 확인 중 → 5. 양산 대기 중.",
              "일정표 3개 날짜: [PM 시작 일] · [PM 완료 일] · [양산 시작 일]을 계획(빨강)과 실적(파랑)으로 구분해 기록합니다.",
              "[저장하기]를 누르면 현재 차수가 파란색 완료(✓)로 표시되고 다음 차수([다음 2차 PM 작성 →])가 자동 활성화됩니다.",
            ],
            uiHint: "PM 입력 팝업 > 진행 공정 선택 > 일정표 입력 > [저장하기]",
            shotIndex: 1,
          },
          {
            id: "m11-4",
            title: "PM 점검 완료 후 [상태전환]으로 '정상 양산 (양산 중)' 복귀",
            detail:
              "분해점검·조립·시사출 확인이 모두 끝나면 목록에서 다시 [상태전환]을 열어 [정상 양산 (양산 중)]을 선택하고 완료 사유를 적어 [상태 전환 확정]을 누릅니다.",
            uiHint: "설변 PM관리 > [상태전환] > [정상 양산 (양산 중)] > [상태 전환 확정]",
            shotIndex: 0,
          },
        ],
        warnings: [
          "PM 차수(1차~30차)는 반드시 순번대로 진행해야 합니다. 1차를 [저장하기]로 완료하기 전에는 2차 이상 회색 버튼이 잠겨 있어 선택할 수 없습니다.",
          "PM 입력 팝업에서 하단 업무 이력 메모 [등록]과 별개로, 타수·공정·일정 변경분은 반드시 우측 하단 [저장하기] 버튼을 눌러야 DB에 영구 저장됩니다.",
        ],
        tips: [
          {
            question: "과거에 완료한 1차, 2차 PM 기록을 다시 보고 싶으면 어떻게 하나요?",
            answer:
              "PM 입력 팝업 상단의 1~30차 그리드에서 파란색 체크(✓)가 표시된 과거 차수 버튼을 클릭하면 당시 기록한 타수·사유·일정을 언제든 다시 열람할 수 있습니다.",
          },
          {
            question: "'정상 양산 (양산 중)'으로 전환했더니 목록에서 행이 안 보입니다.",
            answer:
              "기본 보기 필터는 현재 작업 중인 '설변 중 / PM 중' 프로젝트만 보여줍니다. 상단 드롭다운을 [E채번 전체 보기 (양산 중 포함)]으로 바꾸면 양산 중으로 복귀한 건까지 모두 조회됩니다.",
          },
        ],
        matchPaths: [],
      },
    ],
  },

  mold: {
    key: "mold",
    label: "금형외주 협력사",
    shortLabel: "금형외주",
    badge: "금형 제작처 전용",
    accent: "purple",
    headline: "MPSI에서 배정된 프로젝트의 금형 견적 → 설계 → 제작 → 시사출 → 5대서류·이관을 순서대로 진행합니다.",
    overview:
      "금형외주 계정은 우리 회사에 배정된 프로젝트만 격리되어 보입니다. MPSI의 의뢰·승인 요청은 우측 상단 알림으로 도착하며, 단계별로 파일과 실적만 올리면 MPSI 본사 화면에 즉시 연동됩니다.",
    stages: [
      {
        id: "mold-login",
        stepNo: 1,
        shortTitle: "로그인·비번변경",
        title: "금형 협력사 로그인 & 본인 비밀번호 직접 변경",
        menuPath: "/auth/login",
        menuLabel: "로그인 화면 & 우측 상단 [비밀번호 변경]",
        handoffBadge: "최초 접속 필수",
        summary:
          "발급받은 금형 협력사 ID로 로그인한 뒤, 보안을 위해 우측 상단 [비밀번호 변경] 버튼으로 본인만 아는 비밀번호로 직접 변경합니다.",
        inputFromPrev: "MPSI 관리자로부터 전달받은 로그인 ID(예: daehan) 및 초기 비밀번호",
        outputToNext: "자사 전용 금형 협력사 포털 진입 완료",
        screenshots: [
          {
            src: "/guide-shots/live-login.png",
            label: "1) 금형 협력사 로그인 화면",
            caption: "[금형 협력사] 탭을 선택하고 입력란의 기존 텍스트를 지운 뒤 본인 ID와 비밀번호로 접속합니다.",
          },
          {
            src: "/guide-shots/live-change-password.png",
            label: "2) 본인 비밀번호 직접 변경 모달",
            caption: "로그인 후 우측 상단 [비밀번호 변경]을 눌러 현재 비밀번호 확인 → 새 비밀번호(영문+숫자+특수문자 8자 이상)로 변경합니다.",
          },
        ],
        actions: [
          {
            id: "mo1-1",
            title: "[금형 협력사] 탭 선택 후 본인 ID/비밀번호로 로그인",
            detail:
              "로그인 화면 상단에서 [금형 협력사] 탭을 누릅니다. 계정 ID 칸에 미리 들어가 있는 문자를 지우고 발급받은 본인 ID(예: daehan)와 비밀번호를 입력한 뒤 [금형 협력사 계정으로 접속하기]를 클릭합니다.",
            uiHint: "/auth/login > [금형 협력사] 탭 > ID/PW 입력",
            shotIndex: 0,
          },
          {
            id: "mo1-2",
            title: "최초 접속 후 우측 상단 [비밀번호 변경]으로 직접 변경",
            detail:
              "접속 후 화면 우측 상단 [로그아웃] 바로 옆의 [비밀번호 변경] 버튼을 클릭합니다. 현재 비밀번호와 새 비밀번호(영문·숫자·특수문자 조합 8자 이상)를 입력해 저장합니다.",
            uiHint: "화면 우측 상단 > [비밀번호 변경]",
            shotIndex: 1,
          },
        ],
        warnings: [
          "비밀번호는 SHA-256 단방향 암호화로 저장되므로 변경 후에는 관리자도 확인할 수 없습니다. 변경한 비밀번호를 안전하게 보관하세요.",
        ],
        tips: [
          {
            question: "비밀번호를 변경했는데 바로 적용되나요?",
            answer:
              "네, DB에 즉시 반영되며 다음 로그인부터 새로 설정한 비밀번호로만 접속할 수 있습니다.",
          },
        ],
        matchPaths: ["/auth/login"],
      },
      {
        id: "mold-projects",
        stepNo: 2,
        shortTitle: "배정 프로젝트",
        title: "자사 배정 프로젝트 & MPSI 실시간 알림 확인",
        menuPath: "/portal/vendor-portal/mold/projects",
        menuLabel: "협력사 - 금형 > 프로젝트 관리",
        handoffBadge: "MPSI → 금형외주 배정",
        summary:
          "로그인 직후 보이는 메인 화면으로, 우리 회사에 배정된 금형 프로젝트 목록과 목표 T1 일정, MPSI 요청 알림을 한눈에 확인합니다.",
        inputFromPrev: "MPSI 본사에서 배정한 금형 프로젝트 및 요청 알림",
        outputToNext: "각 프로젝트의 견적·설계·제작·시사출 업무로 바로 진입",
        screenshots: [
          {
            src: "/guide-shots/live-vendor-mold-projects.png",
            label: "금형외주 프로젝트 관리",
            caption: "자사에 배정된 프로젝트만 격리되어 표시됩니다. 좌측 메뉴가 금형 협력사 전용 5개 메뉴로 자동 구성됩니다.",
          },
          {
            src: "/guide-shots/common-alert.jpg",
            label: "상단 업무 메모 알림 센터",
            caption: "MPSI에서 견적 의뢰·네고 답변·설계 승인·서류 반려를 보내면 상단 알림에 즉시 표시됩니다.",
          },
        ],
        actions: [
          {
            id: "mo2-1",
            title: "배정 프로젝트 목록과 현재 진행 단계 확인",
            detail:
              "목록에서 프로젝트번호, 품명, 목표 T1 납기일, 현재 공정 스텝을 확인합니다.",
            uiHint: "좌측 메뉴 > 프로젝트 관리",
            shotIndex: 0,
          },
          {
            id: "mo2-2",
            title: "우측 상단 [알림]으로 MPSI 신규 요청 확인",
            detail:
              "상단 빨간 [알림] 버튼을 클릭해 미확인 요청을 읽고 [해당 메뉴로 이동]을 누르면 처리해야 할 화면으로 바로 이동합니다.",
            uiHint: "상단 헤더 > [알림] > [해당 메뉴로 이동]",
            shotIndex: 1,
          },
        ],
        tips: [
          {
            question: "다른 금형 협력사의 견적가나 프로젝트도 볼 수 있나요?",
            answer:
              "아니요. 보안 격리 정책에 따라 로그인한 자사에 배정된 건과 자사가 제출한 견적·파일만 조회됩니다.",
          },
        ],
        matchPaths: ["/portal/vendor-portal/mold/projects"],
      },
      {
        id: "mold-quote",
        stepNo: 3,
        shortTitle: "금형 견적 제출",
        title: "금형 견적서 작성·제출 & 네고 수정(재견적)",
        menuPath: "/portal/vendor-portal/mold/quotation",
        menuLabel: "협력사 - 금형 > 견적 관리",
        handoffBadge: "금형외주 → MPSI 제출",
        summary:
          "MPSI가 의뢰한 프로젝트의 도면을 내려받아 4대 금형비와 견적서를 제출하고, MPSI 네고 요청이 오면 수정 제출(재견적)을 진행합니다.",
        inputFromPrev: "MPSI의 금형 견적 의뢰서 및 3D/2D 기술 근거자료",
        outputToNext: "제출 즉시 MPSI [금형 견적 관리] 화면에 반영되고 알림 발송",
        statusFlow: ["견적요청(작성요망)", "제출완료", "MPSI 네고 요청", "수정 제출(재견적)", "수주확정"],
        screenshots: [
          {
            src: "/guide-shots/vendor-mold-quote-list.jpg",
            label: "1) 금형외주 견적 목록",
            caption: "MPSI로부터 도착한 '견적요청(작성요망)' 건의 우측 [견적서 작성] 또는 [수정제출] 버튼을 클릭합니다.",
          },
          {
            src: "/guide-shots/vendor-mold-quote-form.jpg",
            label: "2) 금형 견적서 작성/수정 모달",
            caption: "4대 금형비(재료비·가공비·관리비·특수사양)를 입력하면 합계가 자동 계산되며, 파일 첨부와 제출 메모를 입력해 발송합니다.",
          },
        ],
        fieldGuide: [
          { field: "4대 금형비 (재료/가공/관리/특수)", required: true, example: "15,000,000 / 20,000,000 / 8,000,000 / 2,000,000", desc: "4개 항목을 입력하면 합계(45,000,000원) 자동 산출" },
          { field: "금형 제작일수 (Days)", required: true, example: "40", desc: "수주 후 T1 시사출까지 제작 가능 일수" },
          { field: "근거 견적서 파일", required: false, example: "우성정공_견적서_Rev1.xlsx", desc: "Excel/PDF 견적서 첨부 (수정 제출 시 최신 파일로 교체)" },
          { field: "견적 제출 메모 (상단)", required: true, example: "1천만원 네고 반영하여 1억3천6백만원 수정 제출", desc: "MPSI 상세 화면 최상단에 노출되는 핵심 전달 메모" },
        ],
        actions: [
          {
            id: "mo3-1",
            title: "MPSI 근거자료(3D/2D 도면) 다운로드 및 사양 확인",
            detail:
              "[견적 관리]에서 의뢰 건의 [견적서 작성]을 열어 상단 'MPSI 기술 근거 자료'의 3D/2D 도면과 생산 조건을 다운로드합니다.",
            uiHint: "견적 관리 > [견적서 작성]",
            shotIndex: 0,
          },
          {
            id: "mo3-2",
            title: "4대 금형비 · 제작일수 · 파일 첨부 · 제출 메모 입력 후 제출",
            detail:
              "재료비·가공비·일반관리비·특수사양을 입력해 합계를 확인하고, 금형 제작일수와 견적서 파일, 그리고 '견적 제출 메모'를 작성한 뒤 [MPSI로 견적서 최종 제출]을 클릭합니다.",
            uiHint: "[MPSI로 견적서 최종 제출]",
            shotIndex: 1,
          },
          {
            id: "mo3-3",
            title: "MPSI 네고 요청 시 '수정 제출 (재견적)' 진행하기",
            detail:
              "MPSI에서 네고 답변이 오면 [수정제출] 버튼을 다시 열어 변경된 금액·수정 견적서 파일과 함께 상단 '견적 제출 메모'에 수정 사유를 적어 제출합니다. 과거 차수 이력은 하단에 자동 보관됩니다.",
            uiHint: "제출 구분: [수정 제출 (재견적)] > 상단 [견적 제출 메모] 입력",
            shotIndex: 1,
          },
        ],
        warnings: [
          "수정 제출 시 변경 사유는 반드시 상단의 '견적 제출 메모 (최초 또는 수정 제출 사유)'에 입력해 주세요. MPSI 심의 화면 최상단에 최신 차수 배지와 함께 바로 표시됩니다.",
        ],
        tips: [
          {
            question: "수정 견적서를 올리면 이전 1차 견적 파일은 어떻게 되나요?",
            answer:
              "대표 파일은 최신 수정본으로 교체되며, 과거 1차·2차 제출 금액·메모·일시·파일 다운로드 링크는 하단 '제출 메모 및 견적 관리 이력'에 모두 보존됩니다.",
          },
        ],
        matchPaths: ["/portal/vendor-portal/mold/quotation"],
      },
      {
        id: "mold-design",
        stepNo: 4,
        shortTitle: "제품검토·설계",
        title: "제품검토(DR) · CAE 보고서 & 3D 금형설계 제출",
        menuPath: "/portal/vendor-portal/mold/design",
        menuLabel: "협력사 - 금형 > 제품검토 및 금형설계",
        handoffBadge: "금형외주 → MPSI 승인요청",
        summary:
          "수주 확정된 프로젝트의 제품검토 협의록·CAE 자료와 3D 금형설계 데이터를 업로드해 MPSI 본사 승인을 받습니다.",
        inputFromPrev: "MPSI 금형 견적 수주확정 및 금형 발주서 수신",
        outputToNext: "MPSI 설계 승인 + 소재 발주 승인 완료 시 [금형제작] 착수",
        screenshots: [
          {
            src: "/guide-shots/live-vendor-mold-design.png",
            label: "금형외주 제품검토 및 금형설계",
            caption: "프로젝트별 제품검토(DR) 제출, 발주서 수신 상태, 3D 금형설계 승인 요청을 관리합니다.",
          },
        ],
        actions: [
          {
            id: "mo4-1",
            title: "협의록 / CAE 보고서 업로드 후 [검토요청] 확정",
            detail:
              "[협의록/CAE 제출] 모달에서 제품검토 협의록과 CAE 해석 보고서를 업로드하고, 반드시 [MPSI로 검토요청] 버튼을 눌러 상태를 전환합니다.",
            uiHint: "제품검토 및 금형설계 > [협의록/CAE 제출] → [MPSI로 검토요청]",
            shotIndex: 0,
          },
          {
            id: "mo4-2",
            title: "3D 금형설계 데이터 업로드 및 승인 요청",
            detail:
              "MPSI에서 금형 발주서를 발송하면, [금형 3D/소재 확인]에서 3D 설계 파일을 첨부하고 [MPSI로 금형 3D 설계 승인 요청]을 클릭합니다.",
            uiHint: "[금형 3D/소재 확인] → [3D 설계 승인 요청]",
            shotIndex: 0,
          },
        ],
        warnings: [
          "파일을 업로드한 것만으로는 상태가 바뀌지 않습니다. 반드시 업로드 후 [검토요청] 또는 [승인 요청] 확정 버튼을 클릭해야 MPSI 검토 대기 상태로 넘어갑니다.",
        ],
        tips: [
          {
            question: "MPSI에서 수정요청이 오면 어떻게 하나요?",
            answer:
              "알림이나 메모에서 수정 사유를 확인한 뒤 보완된 파일을 다시 업로드하고 재승인 요청을 누르시면 됩니다.",
          },
        ],
        matchPaths: ["/portal/vendor-portal/mold/design"],
      },
      {
        id: "mold-mfg",
        stepNo: 5,
        shortTitle: "금형제작 현황",
        title: "금형제작 공정일정표 등록 & 가공 상태 업데이트",
        menuPath: "/portal/vendor-portal/mold/manufacture",
        menuLabel: "협력사 - 금형 > 금형제작",
        handoffBadge: "금형외주 → MPSI 보고",
        summary:
          "설계 및 소재 발주 승인 후, 금형 제작 일정표를 업로드하고 가공 진행 단계를 주기적으로 업데이트합니다.",
        inputFromPrev: "MPSI 설계 승인 및 소재 발주 완료",
        outputToNext: "상태를 '금형 육성 중'으로 저장하면 [시사출/금형 육성] 화면에 자동 등재",
        statusFlow: ["금형 설계 중", "가공 중", "습합 중", "금형 육성 중 → 시사출 자동 등재"],
        screenshots: [
          {
            src: "/guide-shots/live-vendor-mold-mfg.png",
            label: "금형외주 금형제작 관리",
            caption: "프로젝트별 공정일정표 업로드 및 가공 진행 상태(설계 중→가공 중→습합 중→금형 육성 중)를 갱신합니다.",
          },
        ],
        actions: [
          {
            id: "mo5-1",
            title: "주간 금형 제작 일정표 파일 업로드",
            detail:
              "해당 프로젝트의 [현황 관리]를 열어 최신 공정일정표(Excel/PDF)를 업로드합니다.",
            uiHint: "금형제작 > [현황 관리] > 공정일정표 업로드",
            shotIndex: 0,
          },
          {
            id: "mo5-2",
            title: "금형제작 현황 단계 변경 및 저장",
            detail:
              "실제 진행에 맞춰 상태를 '가공 중 → 습합 중 → 금형 육성 중'으로 변경하고 [제작 현황 및 실적 저장]을 클릭합니다. '금형 육성 중'으로 저장되면 다음 단계(시사출) 목록에 자동 등록됩니다.",
            uiHint: "금형제작 현황 변경 > [제작 현황 및 실적 저장]",
            shotIndex: 0,
          },
        ],
        tips: [
          {
            question: "시사출 화면에 프로젝트가 안 보여요.",
            answer:
              "[금형제작] 화면에서 해당 프로젝트의 상태를 '금형 육성 중'으로 변경해 저장하면 [시사출/금형 육성] 화면에 자동으로 나타납니다.",
          },
        ],
        matchPaths: ["/portal/vendor-portal/mold/manufacture"],
      },
      {
        id: "mold-trial",
        stepNo: 6,
        shortTitle: "시사출·5대서류",
        title: "T1~T4 시사출 실적 · 5대 필수 서류 업로드 & 금형 이관",
        menuPath: "/portal/vendor-portal/mold/trial",
        menuLabel: "협력사 - 금형 > 시사출/금형 육성",
        handoffBadge: "금형외주 → MPSI → 양산",
        summary:
          "T1~T4 시사출 실측 결과와 성적서를 등록하고, 최종 금형 이관을 위한 5대 필수 승인 서류를 모두 업로드합니다.",
        inputFromPrev: "가공 완료된 금형 및 시사출 테스트 결과",
        outputToNext: "MPSI 5/5 서류 승인 + 이관 완료일 저장 시 양산 협력사로 최종 인계 완료",
        screenshots: [
          {
            src: "/guide-shots/vendor-mold-trial-list.jpg",
            label: "1) 시사출/금형 육성 목록",
            caption: "프로젝트별 시사출 차수(T1~T4)와 판정 상태, 5대 서류 제출 현황을 확인합니다.",
          },
          {
            src: "/guide-shots/mpsi-trial-transfer.jpg",
            label: "2) 5대 필수 승인 서류 구성",
            caption: "금형승인원·CAE 보고서·시사출 완료 보고서·금형 제작 사양서·금형 검사 체크리스트 5종을 각각 업로드합니다.",
          },
        ],
        actions: [
          {
            id: "mo6-1",
            title: "차수별(T1~T4) 시사출 실적 및 측정 성적서 저장",
            detail:
              "[실적 등록/수정] 모달에서 시사출 일자, 실측 C/T(초), 치수/외관/사양 판정, 성적서 파일, 소견을 입력하고 [시사출 결과 저장]을 클릭합니다.",
            uiHint: "시사출/금형 육성 > [실적 등록/수정] > [시사출 결과 저장]",
            shotIndex: 0,
          },
          {
            id: "mo6-2",
            title: "[금형 이관 (5대 필수 서류)] 탭에서 서류 5종 업로드",
            detail:
              "시사출 합격 후 모달 상단의 [금형 이관 (5대 필수 서류)] 탭으로 이동해 5개 서류를 하나씩 업로드합니다.",
            subSteps: [
              "1. 금형승인원 (금형 및 최종샘플사진)",
              "2. CAE 보고서",
              "3. 시사출 완료 보고서 (사출조건표 포함)",
              "4. 금형 제작 사양서",
              "5. 금형 검사 체크리스트",
            ],
            uiHint: "금형 이관 (5대 필수 서류) 탭 > 항목별 [서류 업로드]",
            shotIndex: 1,
          },
          {
            id: "mo6-3",
            title: "반려 서류 보완 및 금형 이관 일정 입력",
            detail:
              "MPSI에서 반려된 서류가 있으면 보완본을 재업로드하고, 승인 완료 후 이관 계획일·실적일을 입력해 양산 협력사로 인계를 마무리합니다.",
            uiHint: "이관 계획일 / 완료실적일 > [저장]",
            shotIndex: 1,
          },
        ],
        tips: [
          {
            question: "T1에서 Fail(금형수정) 판정을 받으면 어떻게 하나요?",
            answer:
              "금형 수정 작업 후 T2 차수로 새 시사출 실적과 성적서를 등록해 다시 MPSI 승인을 요청하시면 됩니다.",
          },
        ],
        matchPaths: ["/portal/vendor-portal/mold/trial"],
      },
    ],
  },

  mass: {
    key: "mass",
    label: "양산외주 협력사",
    shortLabel: "양산외주",
    badge: "사출 양산처 전용",
    accent: "emerald",
    headline: "사출 양산 단가 견적 → 시양산(12H/Cpk) 성적서 → PPAP 승인 → 설변·PM 보전까지 수행합니다.",
    overview:
      "양산외주 계정은 자사에 배정된 사출 양산 프로젝트만 격리되어 노출됩니다. 양산 견적 제출 후 금형을 이관받아 시양산 검증과 PPAP 승인을 통과하면 본격 양산 및 PM 보전 관리로 이어집니다.",
    stages: [
      {
        id: "mass-login",
        stepNo: 1,
        shortTitle: "로그인·비번변경",
        title: "양산 협력사 로그인 & 본인 비밀번호 직접 변경",
        menuPath: "/auth/login",
        menuLabel: "로그인 화면 & 우측 상단 [비밀번호 변경]",
        handoffBadge: "최초 접속 필수",
        summary:
          "발급받은 양산 협력사 ID로 로그인한 뒤, 우측 상단 [비밀번호 변경] 버튼으로 본인만 아는 비밀번호로 직접 변경합니다.",
        inputFromPrev: "MPSI 관리자로부터 전달받은 로그인 ID(예: koreaplas) 및 초기 비밀번호",
        outputToNext: "자사 전용 양산 협력사 포털 진입 완료",
        screenshots: [
          {
            src: "/guide-shots/live-login.png",
            label: "1) 양산 협력사 로그인 화면",
            caption: "[양산 협력사] 탭을 선택하고 입력란의 기존 ID를 지운 뒤 본인 ID와 비밀번호로 접속합니다.",
          },
          {
            src: "/guide-shots/live-change-password.png",
            label: "2) 본인 비밀번호 직접 변경 모달",
            caption: "우측 상단 [비밀번호 변경]을 눌러 현재 비밀번호 확인 후 영문·숫자·특수문자 조합 8자 이상으로 직접 변경합니다.",
          },
        ],
        actions: [
          {
            id: "ma1-1",
            title: "[양산 협력사] 탭 선택 후 본인 ID/비밀번호로 로그인",
            detail:
              "로그인 화면에서 [양산 협력사] 탭을 클릭하고 발급받은 본인 ID(예: koreaplas)와 비밀번호를 입력해 접속합니다.",
            uiHint: "/auth/login > [양산 협력사] 탭",
            shotIndex: 0,
          },
          {
            id: "ma1-2",
            title: "우측 상단 [비밀번호 변경]으로 직접 변경",
            detail:
              "로그인 후 우측 상단 [비밀번호 변경] 버튼을 눌러 본인만 아는 새 비밀번호로 안전하게 변경합니다.",
            uiHint: "화면 우측 상단 > [비밀번호 변경]",
            shotIndex: 1,
          },
        ],
        tips: [
          {
            question: "비밀번호를 분실했을 때는 어떻게 하나요?",
            answer:
              "MPSI 시스템 관리자에게 초기화를 요청하시면 임시 비밀번호로 재설정해 드리며, 접속 후 다시 직접 변경하시면 됩니다.",
          },
        ],
        matchPaths: ["/auth/login"],
      },
      {
        id: "mass-projects",
        stepNo: 2,
        shortTitle: "배정 프로젝트",
        title: "자사 배정 프로젝트 & 금형 이관 현황 확인",
        menuPath: "/portal/vendor-portal/mass/projects",
        menuLabel: "협력사 - 양산 > 프로젝트 관리",
        handoffBadge: "MPSI → 양산외주 배정",
        summary:
          "우리 회사에 배정된 사출 양산 프로젝트 목록, 금형 이관 예정일, 현재 공정 단계와 MPSI 알림을 확인합니다.",
        inputFromPrev: "MPSI에서 배정한 양산 프로젝트 및 금형 이관 정보",
        outputToNext: "견적·시양산·PPAP·설변/PM 각 메뉴로 이동해 업무 수행",
        screenshots: [
          {
            src: "/guide-shots/live-vendor-mass-projects.png",
            label: "양산외주 프로젝트 관리",
            caption: "자사에 배정된 양산 프로젝트만 격리 조회됩니다. 좌측 메뉴가 양산 협력사 전용 5개 메뉴로 자동 구성됩니다.",
          },
          {
            src: "/guide-shots/common-alert.jpg",
            label: "상단 업무 메모 알림 센터",
            caption: "MPSI에서 양산 견적 요청·시양산 판정·PPAP 심사 결과를 보내면 실시간 알림으로 도착합니다.",
          },
        ],
        actions: [
          {
            id: "ma2-1",
            title: "배정 프로젝트 목록 및 금형 이관 일정 확인",
            detail:
              "[프로젝트 관리]에서 프로젝트번호, 품명, 금형 제작처, 이관 일정 및 현재 단계를 확인합니다.",
            uiHint: "좌측 메뉴 > 프로젝트 관리",
            shotIndex: 0,
          },
          {
            id: "ma2-2",
            title: "상단 [알림]으로 신규 요청 바로 확인",
            detail:
              "우측 상단 [알림] 버튼을 클릭해 미확인 요청을 확인하고 [해당 메뉴로 이동]으로 바로 작업 화면을 엽니다.",
            uiHint: "상단 헤더 > [알림]",
            shotIndex: 1,
          },
        ],
        tips: [
          {
            question: "다른 사출 협력사의 단가나 프로젝트가 노출되나요?",
            answer:
              "아니요. 소속 협력사 단위로 완전 격리되어 자사 배정 건만 조회됩니다.",
          },
        ],
        matchPaths: ["/portal/vendor-portal/mass/projects"],
      },
      {
        id: "mass-quote",
        stepNo: 3,
        shortTitle: "양산 견적 제출",
        title: "사출 양산 단가 견적서 제출 & 수정(재견적)",
        menuPath: "/portal/vendor-portal/mass/quotation",
        menuLabel: "협력사 - 양산 > 견적 관리",
        handoffBadge: "양산외주 → MPSI 제출",
        summary:
          "MPSI의 양산 견적 의뢰 조건을 확인하고 사출 개당 단가(재료비·가공비·경비·이윤), 원가계산서 파일, 제출 메모를 입력해 발송합니다.",
        inputFromPrev: "MPSI 양산 견적 의뢰(도면·수지 사양·연간 생산량)",
        outputToNext: "MPSI [양산 견적 관리]에 실시간 반영 → 심의 후 단가합의완료",
        screenshots: [
          {
            src: "/guide-shots/live-vendor-mass-quote.png",
            label: "양산외주 견적 관리",
            caption: "의뢰 건의 [견적서 작성] 또는 [수정제출]을 눌러 C/T, 원가 항목, 원가계산서 파일, 제출 메모를 입력해 제출합니다.",
          },
        ],
        fieldGuide: [
          { field: "C/T (Cycle Time, 초)", required: true, example: "34", desc: "1회 사출 사이클 타임" },
          { field: "개당 원가 4항목 (재료/가공/경비/이윤)", required: true, example: "합계 2,550원", desc: "입력 시 개당 단가가 자동 합산됨" },
          { field: "원가계산서 파일", required: true, example: "뉴몰드_사출원가계산서.xlsx", desc: "양산 견적 제출 시 필수 첨부" },
          { field: "견적 제출 메모", required: true, example: "PP-EPDM 기준 초도 단가 제출", desc: "제출 및 네고 수정 사유 필수 기록" },
        ],
        actions: [
          {
            id: "ma3-1",
            title: "의뢰 사양 확인 및 [견적서 작성] 열기",
            detail:
              "[견적 관리]에서 의뢰 건을 확인하고 [견적서 작성]을 열어 도면·수지 사양·예상 볼륨을 확인합니다.",
            uiHint: "견적 관리 > [견적서 작성]",
            shotIndex: 0,
          },
          {
            id: "ma3-2",
            title: "C/T · 원가 4항목 · 원가계산서 · 메모 입력 후 제출",
            detail:
              "사출 원가 내역, 원가계산서 파일, 견적 메모를 모두 입력하고 [MPSI로 견적서 제출]을 클릭합니다. 네고 요청이 오면 수정 제출로 재발송합니다.",
            uiHint: "[MPSI로 견적서 제출]",
            shotIndex: 0,
          },
        ],
        warnings: [
          "양산 견적 제출 시 '원가계산서 파일'과 '견적 메모'가 모두 입력되어 있어야 정상 제출됩니다.",
        ],
        tips: [
          {
            question: "MPSI에서 단가 네고를 요청하면 어디서 확인하나요?",
            answer:
              "상단 알림 또는 해당 견적 건의 상세/메모 영역에서 MPSI 피드백을 확인하고, 조정된 금액으로 수정 제출하시면 됩니다.",
          },
        ],
        matchPaths: ["/portal/vendor-portal/mass/quotation"],
      },
      {
        id: "mass-validation",
        stepNo: 4,
        shortTitle: "시양산 검증",
        title: "시양산 관리 (12H 연속가동 · Cpk 6대 성적서 제출)",
        menuPath: "/portal/vendor-portal/mass/validation",
        menuLabel: "협력사 - 양산 > 시양산 관리",
        handoffBadge: "양산외주 → MPSI 검증",
        summary:
          "이관받은 금형으로 시양산을 진행하고, 생산 실적(타수·양품/불량·Cpk·C/T)과 6대 검증 성적서를 업로드해 MPSI 검증을 받습니다.",
        inputFromPrev: "금형처에서 이관 완료된 승인 금형",
        outputToNext: "MPSI 적합 판정 시 [양산 승인(PPAP)] 단계로 자동 연계",
        screenshots: [
          {
            src: "/guide-shots/live-vendor-mass-validation.png",
            label: "양산외주 시양산 관리",
            caption: "프로젝트별 시양산 실적 등록 및 6대 성적서(치수·수율·C/T·Cpk·CAPA 등) 업로드 현황을 관리합니다.",
          },
        ],
        actions: [
          {
            id: "ma4-1",
            title: "시양산 실적(사출기·타수·수율·Cpk·C/T) 입력",
            detail:
              "[실적 등록/수정] 모달에서 사출기 호기, 연속 가동 시간(12H), 총 타수, 생산/불량 수량, Cpk, C/T를 입력합니다.",
            uiHint: "시양산 관리 > [실적 등록/수정]",
            shotIndex: 0,
          },
          {
            id: "ma4-2",
            title: "항목별 성적서 파일 업로드 및 검증 자료 제출",
            detail:
              "치수성적서, 수율 집계표, C/T 측정기록, Cpk 분석보고서, CAPA 보고서를 업로드한 뒤 [양산 검증 자료 제출]을 클릭합니다.",
            uiHint: "항목별 [파일 업로드] → [양산 검증 자료 제출]",
            shotIndex: 0,
          },
        ],
        tips: [
          {
            question: "시양산 중 금형 트러블이 발견되면 어떻게 하나요?",
            answer:
              "모달 내 업무 이력 메모 및 긴급 금형 수정 요청란에 증상과 조치 내용을 기록하면 MPSI 본사에 즉시 통보됩니다.",
          },
        ],
        matchPaths: ["/portal/vendor-portal/mass/validation"],
      },
      {
        id: "mass-ppap",
        stepNo: 5,
        shortTitle: "PPAP 승인",
        title: "양산 승인 (PPAP 서류 패키지 제출)",
        menuPath: "/portal/vendor-portal/mass/ppap",
        menuLabel: "협력사 - 양산 > 양산 승인(PPAP 승인)",
        handoffBadge: "양산외주 → MPSI 최종승인",
        summary:
          "시양산 검증을 통과한 프로젝트의 PPAP 문서 패키지를 제출하고 MPSI 본사의 최종 양산 승인을 받습니다.",
        inputFromPrev: "MPSI 시양산 적합 판정 완료 프로젝트",
        outputToNext: "MPSI 최종 승인 시 양산 개시(정식 PO 연동) 및 설변/PM 단계 진입",
        screenshots: [
          {
            src: "/guide-shots/live-vendor-mass-ppap.png",
            label: "양산외주 PPAP 승인 관리",
            caption: "대상 프로젝트의 [서류등록]을 열어 PPAP 패키지 파일과 종합 의견을 차수별로 제출합니다.",
          },
        ],
        actions: [
          {
            id: "ma5-1",
            title: "PPAP 서류 패키지 파일 및 종합 의견 등록",
            detail:
              "[서류등록] 모달에서 PPAP 문서 패키지 파일, 업무 이력 메모, 종합 의견을 입력하고 [[1회차] 서류 패키지 저장 및 MPSI 제출]을 클릭합니다.",
            uiHint: "PPAP 승인 > [서류등록] > [서류 패키지 저장 및 MPSI 제출]",
            shotIndex: 0,
          },
          {
            id: "ma5-2",
            title: "심사 결과 확인 (보완 시 2회차 재제출)",
            detail:
              "MPSI 심사에서 반려된 경우 사유를 확인해 보완 패키지를 다음 회차로 재제출하고, 최종 '승인완료' 상태를 확인합니다.",
            uiHint: "승인 상태 확인 / 보완 재제출",
            shotIndex: 0,
          },
        ],
        tips: [
          {
            question: "최종 승인이 나면 별도 승인서를 받을 수 있나요?",
            answer:
              "네, MPSI에서 최종 양산 승인(Pass) 처리 시 제품공급승인서 전자직인 및 정식 발주(PO)가 연동됩니다.",
          },
        ],
        matchPaths: ["/portal/vendor-portal/mass/ppap"],
      },
      {
        id: "mass-revision",
        stepNo: 6,
        shortTitle: "설변(E001) 대응",
        title: "설계변경(E001) 이력 조회 & 설변 입력 팝업 상세 안내",
        menuPath: "/portal/vendor-portal/mass/revision",
        menuLabel: "협력사 - 양산 > 설변 PM관리 (설변 중)",
        handoffBadge: "양산외주 ↔ MPSI 설변 대응",
        summary:
          "MPSI 본사에서 설계변경(E001 등)을 발의하면 자사 배정 프로젝트가 '설변 중' 상태로 자동 표시됩니다. 차수별 DB 이력 팝업으로 변경 전후 내역을 확인하고, 설변 입력 팝업에 양산 시작일·사양서 첨부·업무 메모를 등록합니다.",
        inputFromPrev: "MPSI 본사의 설계변경(E001) 발의 및 수정 금형 인수",
        outputToNext:
          "설변 양산 시작일·첨부파일·업무 이력 메모가 DB에 영구 저장되고 MPSI 본사 프로젝트 관리대장 및 알림에 자동 반영",
        statusFlow: [
          "1. MPSI E001 발의 → 자동 표시",
          "2. [E001] 클릭 → 차수별 DB 이력 팝업",
          "3. [설변 중] / [입력/상세] → 설변 입력 팝업",
          "4. 파일 첨부 · 업무 메모 [등록]",
          "5. 양산 시작일 선택 → [입력 확인]",
        ],
        screenshots: [
          {
            src: "/guide-shots/live-vendor-mass-revision-e001.png",
            label: "1) 양산외주 설변 PM관리 목록 (E001 자동 연동)",
            caption:
              "MPSI에서 E001 설변을 발의하면 자사에 배정된 프로젝트가 분홍색 [E001] 배지와 노란색 [설변 중] 상태로 목록에 즉시 나타납니다.",
          },
          {
            src: "/guide-shots/live-revision-history-modal.png",
            label: "2) [팝업] N001 / E001 차수별 DB 이력 조회 모달",
            caption:
              "목록에서 [E001] 배지를 누르면 열리는 팝업입니다. 신작(N001)과 설변(E001)의 4대 공정 이력(제품검토·견적·시사출·시양산)을 DB에서 실시간 조회해 비교할 수 있습니다.",
          },
          {
            src: "/guide-shots/live-revision-input-modal.png",
            label: "3) [팝업] 공급업체 설계 변경 입력 화면 (현재 상태: 설변 중)",
            caption:
              "노란색 [설변 중] 배지 또는 [입력/상세] 버튼을 누르면 열리는 팝업입니다. 상단에서 양산 시작일을 [입력 확인]하고, 하단 다크 박스에서 설변 사양서 [첨부] 및 업무 이력 메모를 [등록]합니다.",
          },
        ],
        fieldGuide: [
          {
            field: "목록 클릭 포인트",
            required: false,
            example: "[E001] / [설변 중] / [입력/상세]",
            desc: "[E001]은 차수별 이력 팝업, [설변 중]·[입력/상세]는 설계 변경 입력 팝업을 엽니다",
          },
          {
            field: "[팝업] 양산 시작 일",
            required: true,
            example: "2027-03-10",
            desc: "설변 반영 후 초도 양산 개시 예정일. 캘린더 선택 후 [입력 확인] 클릭 시 DB 저장 및 모달 자동 닫힘",
          },
          {
            field: "[팝업] 첨부 파일 (직접 입력 또는 업로드)",
            required: false,
            example: "EV9_E001_리브보강_설변사양서.pdf",
            desc: "[첨부] 버튼으로 실제 파일을 서버에 업로드하거나 파일명을 입력해 메모와 함께 기록",
          },
          {
            field: "[팝업] 3-4) 업무 이력 메모",
            required: false,
            example: "261220_설변 금형 인수 및 T2 확인 완료",
            desc: "내용 입력 후 [등록]을 누르면 '(주)뉴몰드: 내용 + 날짜/시간' 형식으로 DB에 영구 누적 보존",
          },
        ],
        actions: [
          {
            id: "ma6-1",
            title: "목록에서 [E001] 설변 배정 건 및 컬럼 정보 확인",
            detail:
              "[설변 PM관리] 화면에 들어오면 MPSI가 E001을 발의한 자사 프로젝트가 자동 표시됩니다. 상단 [DB 동기화] 버튼으로 최신 상태를 즉시 새로고침할 수 있습니다.",
            uiHint: "좌측 메뉴 > 설변 PM관리 > [DB 동기화]",
            shotIndex: 0,
          },
          {
            id: "ma6-2",
            title: "[팝업 1] [E001] 배지 클릭 → N001/E001 차수별 DB 이력 팝업 비교",
            detail:
              "목록의 분홍색 [E001] 배지를 클릭해 차수별 DB 이력 팝업을 엽니다. 초도 신작(N001)과 1차 설변(E001)의 제품검토·견적·시사출·시양산 승인 이력을 한 화면에서 비교합니다.",
            uiHint: "설변 PM관리 > 목록 [E001] 배지 클릭",
            shotIndex: 1,
          },
          {
            id: "ma6-3",
            title: "[팝업 2] [입력/상세] 클릭 → 설변 사양서 첨부 · 메모 [등록] → 양산 시작일 [입력 확인]",
            detail:
              "노란색 [설변 중] 배지 또는 우측 [입력/상세] 버튼을 눌러 [공급업체 설계 변경 입력 화면] 팝업을 엽니다.",
            subSteps: [
              "① 하단 다크 영역 '3-4) 업무 이력 메모'에서 [첨부] 버튼으로 설변 사양서/성적서를 올리고 메모 입력 후 주황색 [등록]을 클릭합니다.",
              "② 상단 '양산 시작 일자 입력'에서 초도 양산 재개일을 선택한 뒤 [입력 확인]을 클릭하면 DB에 저장되고 MPSI 본사에 자동 공유됩니다.",
              "팁: [입력 확인]은 저장과 동시에 팝업을 닫으므로, 파일 첨부와 메모 [등록]을 먼저 진행한 뒤 [입력 확인]을 누르는 순서가 편리합니다.",
            ],
            uiHint: "설변 PM관리 > [입력/상세] > 파일 [첨부] · 메모 [등록] → 양산 시작일 [입력 확인]",
            shotIndex: 2,
          },
        ],
        warnings: [
          "[입력 확인] 버튼을 누르면 양산 시작일이 저장되며 팝업이 닫힙니다. 설변 첨부파일이나 메모도 함께 남길 때는 반드시 메모 [등록]을 먼저 하세요.",
        ],
        tips: [
          {
            question: "설변 메모나 양산 시작일을 저장하면 MPSI에 따로 연락해야 하나요?",
            answer:
              "아니요. 저장 즉시 PostgreSQL DB에 기록되고 MPSI 본사 알림 센터와 프로젝트 관리대장에 자동 반영됩니다.",
          },
        ],
        matchPaths: ["/portal/vendor-portal/mass/revision"],
      },
      {
        id: "mass-pm",
        stepNo: 7,
        shortTitle: "금형 PM 관리",
        title: "상태 전환 팝업 & 금형 PM 예방보전 (1~30차) 입력 팝업 안내",
        menuPath: "/portal/vendor-portal/mass/revision",
        menuLabel: "협력사 - 양산 > 설변 PM관리 ([상태전환] · [PM 중])",
        handoffBadge: "양산외주 금형 수명·PM 보전",
        summary:
          "양산 가동 중 정기 PM 타수가 도래하면 [상태전환] 팝업에서 '금형 PM (PM 중)'으로 전환한 뒤, [공급업체 PM 입력] 팝업에서 1차~30차 누적 샷수·5단계 진행 공정·계획/실적 일정을 기록하고 완료 시 정상 양산으로 복귀합니다.",
        inputFromPrev: "양산 중인 금형의 누적 샷수 도달 또는 예방보전(분해세척/수리) 일정 도래",
        outputToNext:
          "1~30차 PM 점검 실적·상태 전환 이력·업무 메모가 DB에 영구 보존되고 MPSI 본사에 실시간 공유",
        statusFlow: [
          "1. [상태전환] 팝업 열기",
          "2. '금형 PM (PM 중)' 선택 + 전환 사유 확정",
          "3. [PM 중] / [입력/상세] → PM 입력 팝업",
          "4. 1~30차 차수 · 타수 · 5단계 공정 · 일정 [저장하기]",
          "5. 완료 후 [상태전환] → '정상 양산 (양산 중)' 복귀",
        ],
        screenshots: [
          {
            src: "/guide-shots/live-revision-state-modal.png",
            label: "1) [팝업] 프로젝트 상태 전환 모달 (설변 중 ↔ PM 중 ↔ 양산 중)",
            caption:
              "목록 우측 주황색 [상태전환] 버튼을 누르면 뜨는 팝업입니다. 3가지 상태 카드 중 목표 상태를 선택하고 사유를 입력해 [상태 전환 확정]을 누르면 하단 다크 이력에 영구 기록됩니다.",
          },
          {
            src: "/guide-shots/live-revision-pm-modal.png",
            label: "2) [팝업] 공급업체 PM 입력 대시보드 (1~30차 · 7대 사양 · 5단계 공정 · 일정표)",
            caption:
              "상태를 [PM 중]으로 바꾼 뒤 [입력/상세]를 누르면 열리는 전용 대시보드 팝업입니다. 1~30차 순차 버튼, 누적 타수/보증 샷/PM 주기, 5단계 진행 공정, 계획(빨강)/실적(파랑) 일정표를 한 화면에서 입력·저장합니다.",
          },
          {
            src: "/guide-shots/live-vendor-mass-revision-e001.png",
            label: "3) 설변 PM관리 목록 — 상태별 팝업 진입 버튼 위치",
            caption:
              "행 우측의 [상태전환] 버튼으로 상태를 바꾼 뒤, 노란색 [현재 상태] 배지나 [입력/상세] 버튼을 누르면 현재 상태에 맞는 입력 팝업이 자동으로 열립니다.",
          },
        ],
        fieldGuide: [
          {
            field: "[상태전환 팝업] 목표 상태 & 사유",
            required: true,
            example: "금형 PM (PM 중) / 5만 타수 분해세척",
            desc: "전환 사유 입력 후 [상태 전환 확정] 클릭 시 즉시 상태 변경 및 이력 DB 영구 보존",
          },
          {
            field: "[PM 팝업] PM 차수 순차 관리 (1~30차)",
            required: true,
            example: "1차 ✓(완료) → 2차(차기 착수)",
            desc: "파랑✓=완료(클릭 시 과거 열람), 노랑=현재 선택, 점선=다음 착수, 회색=잠금(순번대로만 진행)",
          },
          {
            field: "[PM 팝업] 누적 금형타수 · PM 사유 · PM 주기",
            required: true,
            example: "50,000샷 / 정기 세척 / 40,000샷",
            desc: "타수·주기는 숫자만 입력(콤마 자동). 파란색 '금형 보증 샷'은 MPSI 마스터 보증수명이 자동 연동",
          },
          {
            field: "[PM 팝업] 직전 PM 일자/타수 · 양산 시작 일자",
            required: false,
            example: "2027-03-12 / 0샷",
            desc: "직전 예방보전 실적 날짜·타수와 양산 시작 일자를 캘린더·숫자로 입력",
          },
          {
            field: "[PM 팝업] 진행 공정 선택 (5단계)",
            required: true,
            example: "1. 금형 분해 점검 중 ~ 5. 양산 대기 중",
            desc: "분해점검 → 부식수정 → 금형조립 → 시사출확인 → 양산대기 중 선택 시 목록에 즉시 연동",
          },
          {
            field: "[PM 팝업] 일정표 (계획 빨강 / 실적 파랑)",
            required: false,
            example: "PM 시작일 · PM 완료일 · 양산 시작일",
            desc: "계획 행(빨강)과 실적 행(파랑)에 각각 캘린더로 날짜를 입력해 지연 여부 한눈에 관리",
          },
        ],
        actions: [
          {
            id: "ma7-1",
            title: "[팝업 1] [상태전환] 클릭 → '금형 PM (PM 중)' 전환 확정",
            detail:
              "목록 우측 [상태전환] 버튼을 눌러 팝업을 열고 [금형 PM (PM 중)] 카드를 선택합니다. '상태 전환 사유 및 업무 이력 메모'에 PM 착수 사유(예: 5만 타수 정기 분해세척)를 적은 뒤 [상태 전환 확정]을 누릅니다.",
            uiHint: "설변 PM관리 > [상태전환] > [금형 PM (PM 중)] > [상태 전환 확정]",
            shotIndex: 0,
          },
          {
            id: "ma7-2",
            title: "[팝업 2] [입력/상세] 클릭 → 1~30차 PM 차수 선택 및 타수·사양 입력",
            detail:
              "상태가 [PM 중]으로 바뀐 행에서 [입력/상세]를 눌러 [공급업체 PM 입력] 팝업을 엽니다. 상단 1~30차 그리드에서 진행할 차수(최초 1차)를 확인하고 사양 카드의 타수와 사유를 입력합니다.",
            subSteps: [
              "1행: [누적 금형타수 (Shot)]에 현재까지 찍은 총 타수 입력 · [PM 사유]에 작업 개요 입력.",
              "2행: [직전 PM 일자/누적 타수] · [양산 시작 일자] · [PM 주기(예: 40,000샷)] 입력 ('금형 보증 샷' 파란 카드는 MPSI 기준값 자동 표시).",
            ],
            uiHint: "설변 PM관리(PM 중) > [입력/상세] > 상단 1~30차 · 사양 입력 카드",
            shotIndex: 1,
          },
          {
            id: "ma7-3",
            title: "[팝업 2] 5단계 진행 공정 · 계획/실적 일정표 · 업무 메모 입력 후 [저장하기]",
            detail:
              "중간 '진행 공정 선택' 드롭다운에서 현재 작업 공정을 선택하고, 빨강(계획)/파랑(실적) 일정표의 PM 시작일·완료일·양산 시작일을 입력합니다. 필요 시 하단 업무 메모를 [등록]한 뒤, 마지막으로 우측 하단 초록색 [저장하기]를 누릅니다.",
            subSteps: [
              "5단계 공정 순서: 1. 금형 분해 점검 중 → 2. 부식 수정 중 → 3. 금형 조립 중 → 4. 시사출 확인 중 → 5. 양산 대기 중.",
              "[저장하기]를 눌러야 현재 차수가 완료(✓) 처리되고 [다음 2차 PM 작성 →] 버튼이 활성화됩니다.",
            ],
            uiHint: "PM 입력 팝업 > 진행 공정 · 계획/실적 일정표 > 우측 하단 [저장하기]",
            shotIndex: 1,
          },
          {
            id: "ma7-4",
            title: "PM 완료 후 [상태전환]으로 '정상 양산 (양산 중)' 복귀",
            detail:
              "정기 PM 점검과 시사출 확인이 모두 완료되면 목록에서 [상태전환] 팝업을 다시 열어 [정상 양산 (양산 중)]을 선택하고 완료 사유를 입력해 [상태 전환 확정]을 누릅니다.",
            uiHint: "설변 PM관리 > [상태전환] > [정상 양산 (양산 중)] > [상태 전환 확정]",
            shotIndex: 0,
          },
        ],
        warnings: [
          "PM 차수(1차~30차)는 1차부터 순서대로 저장해야 다음 차수가 열립니다. 회색 잠금 차수는 이전 차수 저장 전까지 클릭할 수 없습니다.",
          "하단 업무 메모의 [등록] 버튼은 메모만 저장합니다. 타수·진행 공정·계획/실적 날짜를 저장하려면 반드시 팝업 맨 아래 초록색 [저장하기] 버튼을 클릭하세요.",
        ],
        tips: [
          {
            question: "상태를 '양산 중'으로 바꾼 뒤 목록에서 다시 찾으려면 어떻게 하나요?",
            answer:
              "상단 필터 드롭다운을 [E채번 전체 보기 (양산 중 포함)]으로 변경하시면 양산 중으로 복귀한 프로젝트와 과거 PM 이력까지 모두 다시 조회할 수 있습니다.",
          },
          {
            question: "이전 차수(예: 1차) PM 내용을 수정하거나 다시 볼 수 있나요?",
            answer:
              "네, PM 입력 팝업 상단의 1~30차 그리드에서 파란색 체크(✓)된 완료 차수를 클릭하면 해당 차수의 기록을 다시 확인하고 필요 시 수정 후 [저장하기]할 수 있습니다.",
          },
        ],
        matchPaths: [],
      },
    ],
  },

  admin: {
    key: "admin",
    label: "시스템 관리자",
    shortLabel: "관리자",
    badge: "ADMIN 전용 운영",
    isAdmin: true,
    accent: "amber",
    headline: "신규 외주업체 확장, 업체별 로그인 계정 발급, 화면 권한 매트릭스, 전사 알람로그를 관리합니다.",
    overview:
      "일반 업무롤(MPSI·금형외주·양산외주)과 분리된 관리자 전용 운영 가이드입니다. 새로운 금형처나 사출처를 시스템에 추가하고 로그인 계정을 발급하는 전체 절차를 안내합니다.",
    stages: [
      {
        id: "admin-vendor",
        stepNo: 1,
        shortTitle: "외주업체 추가",
        title: "신규 외주 협력사 마스터 등록 (금형 / 양산 / 공통)",
        menuPath: "/portal/basic-info/vendor",
        menuLabel: "기초정보 > 공급/외주업체 정보",
        handoffBadge: "관리자 세팅 1단계",
        summary:
          "우성·뉴몰드 외에 새로운 금형처·사출처를 추가할 때 가장 먼저 업체 마스터에 등록합니다. 여기서 선택한 '업체 구분'에 따라 전 화면의 외주처 선택창에 자동 연동됩니다.",
        inputFromPrev: "신규 협력사의 사업자정보, 담당자 연락처, 협력 유형(금형/양산/공통)",
        outputToNext: "계정관리의 '소속 협력사' 드롭다운 및 원청사·금형·양산 견적 외주처 목록에 즉시 반영",
        screenshots: [
          {
            src: "/guide-shots/live-basic-vendor.png",
            label: "1) 공급/외주업체 목록",
            caption: "현재 등록된 모든 고객사·금형 협력사·양산 협력사를 구분 배지와 함께 조회합니다.",
          },
          {
            src: "/guide-shots/live-basic-vendor-modal.png",
            label: "2) 신규 업체 등록 모달",
            caption: "'업체 구분'에서 [금형 협력사 / 양산 협력사 / 공급업체(공통)] 중 선택해 저장하면 키워드 없이도 전 화면에 연동됩니다.",
          },
        ],
        actions: [
          {
            id: "ad1-1",
            title: "[+ 신규 업체 등록] 클릭 후 업체 구분 지정",
            detail:
              "[기초정보 > 공급/외주업체 정보]에서 [+ 신규 업체 등록]을 눌러 '업체 구분'을 [금형 협력사], [양산 협력사], [공급업체(공통)] 중 선택합니다.",
            uiHint: "기초정보 > 공급/외주업체 정보 > [+ 신규 업체 등록]",
            shotIndex: 1,
          },
          {
            id: "ad1-2",
            title: "사업자정보 · 국가 · 연락처 입력 후 저장",
            detail:
              "업체명, 사업자번호, 대표자명, 국가(자유 입력 가능), 대표전화·이메일을 입력하고 [업체 정보 저장]을 클릭합니다.",
            uiHint: "[업체 정보 저장]",
            shotIndex: 1,
          },
        ],
        tips: [
          {
            question: "금형 제작과 사출 양산을 모두 수행하는 업체는 어떻게 구분하나요?",
            answer:
              "업체 구분을 '공급업체(공통)'으로 선택하시면 금형 외주처 목록과 양산 외주처 목록 양쪽에 모두 표시됩니다.",
          },
        ],
        matchPaths: ["/portal/basic-info/vendor"],
      },
      {
        id: "admin-users",
        stepNo: 2,
        shortTitle: "계정 발급",
        title: "업체별 로그인 계정(ID) 발급 & 자가 비밀번호 변경 안내",
        menuPath: "/portal/admin/users",
        menuLabel: "시스템관리 > 계정관리",
        handoffBadge: "관리자 세팅 2단계",
        summary:
          "1단계에서 등록한 외주 협력사가 시스템에 접속할 수 있도록 로그인 ID와 초기 비밀번호를 발급하고 소속 업체를 연결합니다.",
        inputFromPrev: "1단계에서 등록 완료된 외주 협력사 마스터",
        outputToNext: "발급한 ID로 /auth/login 접속 가능 · 협력사가 우측 상단 [비밀번호 변경]으로 직접 변경",
        screenshots: [
          {
            src: "/guide-shots/live-admin-users.png",
            label: "1) 계정관리 목록",
            caption: "현재 등록된 관리자·본사·금형/양산 협력사 계정(daehan, koreaplas 등)과 사용 여부를 관리합니다.",
          },
          {
            src: "/guide-shots/live-admin-users-modal.png",
            label: "2) 신규 계정 등록/수정 모달",
            caption: "로그인 ID, 초기 비밀번호(영문+숫자+특수문자 8자 이상), 권한 ID, 소속 협력사를 지정해 저장합니다.",
          },
          {
            src: "/guide-shots/live-change-password.png",
            label: "3) 협력사 본인 비밀번호 변경 화면",
            caption: "보안 신뢰를 위해 최초 로그인 후 협력사 담당자가 직접 우측 상단 [비밀번호 변경]으로 바꾸도록 안내합니다.",
          },
        ],
        actions: [
          {
            id: "ad2-1",
            title: "[신규 계정 추가]로 ID · 초기 비밀번호 설정",
            detail:
              "[시스템관리 > 계정관리]에서 [신규 계정 추가]를 클릭하고, 로그인 ID(영문 소문자 권장), 사용자명, 초기 비밀번호(영문+숫자+특수문자 8자 이상)를 입력합니다.",
            uiHint: "시스템관리 > 계정관리 > [신규 계정 추가]",
            shotIndex: 1,
          },
          {
            id: "ad2-2",
            title: "권한 ID + 소속 협력사 연결 후 저장",
            detail:
              "권한 ID를 [금형 협력사] 또는 [양산 협력사]로 선택하고, '소속 협력사' 드롭다운에서 1단계에 등록한 업체를 선택한 뒤 저장합니다.",
            uiHint: "권한 ID + 소속 협력사 선택 > [저장]",
            shotIndex: 1,
          },
          {
            id: "ad2-3",
            title: "협력사에 접속 정보 및 본인 비밀번호 변경 방법 전달",
            detail:
              "발급한 ID와 초기 비밀번호를 전달하면서, 최초 로그인 후 우측 상단 [비밀번호 변경] 버튼으로 본인만 아는 비밀번호로 직접 변경하도록 안내합니다.",
            uiHint: "협력사 자가 변경: 우측 상단 [비밀번호 변경]",
            shotIndex: 2,
          },
        ],
        warnings: [
          "소속 협력사를 '(본사/해당없음)'으로 잘못 지정하면 협력사 포털에서 프로젝트가 매칭되지 않습니다. 반드시 해당 업체를 선택해 주세요.",
        ],
        tips: [
          {
            question: "거래가 종료된 협력사의 접속을 막으려면?",
            answer:
              "[계정관리]에서 해당 계정을 수정해 '사용 여부'를 미사용으로 저장하면 즉시 로그인이 차단됩니다.",
          },
        ],
        matchPaths: ["/portal/admin/users"],
      },
      {
        id: "admin-permissions",
        stepNo: 3,
        shortTitle: "권한 관리",
        title: "역할별 메뉴 접근 및 조회·등록·수정·삭제 권한 제어",
        menuPath: "/portal/admin/permissions",
        menuLabel: "시스템관리 > 권한관리",
        handoffBadge: "관리자 보안 제어",
        summary:
          "ADMIN · MPSI · 금형협력사 · 양산협력사 역할별로 각 화면의 조회/등록/수정/삭제 권한을 세부 설정합니다.",
        inputFromPrev: "역할별 허용 메뉴 및 기능 권한 정책",
        outputToNext: "사이드바 메뉴 노출 및 화면 내 등록/수정/삭제 버튼 즉시 제어",
        screenshots: [
          {
            src: "/guide-shots/live-admin-permissions.png",
            label: "역할별 권한 매트릭스",
            caption: "화면별로 조회(R)·등록(C)·수정(U)·삭제(D) 권한을 체크박스로 간편하게 제어합니다.",
          },
        ],
        actions: [
          {
            id: "ad3-1",
            title: "화면·역할별 CRUD 권한 체크 후 저장",
            detail:
              "[시스템관리 > 권한관리]에서 대상 화면과 역할의 체크박스를 조정한 뒤 저장합니다.",
            uiHint: "시스템관리 > 권한관리 > 체크박스 조정 → [저장]",
            shotIndex: 0,
          },
        ],
        tips: [
          {
            question: "메뉴 이름이나 순서를 바꾸거나 새 메뉴를 추가하고 싶을 때는?",
            answer:
              "관리자(ADMIN)로 로그인하면 좌측 사이드바 상단에 [메뉴 편집] 버튼이 나타나며, 메뉴명·순서·노출 역할을 직접 편집할 수 있습니다.",
          },
        ],
        matchPaths: ["/portal/admin/permissions"],
      },
      {
        id: "admin-logs",
        stepNo: 4,
        shortTitle: "알람로그 점검",
        title: "전사 업무 알람로그 통합 모니터링 & 추적",
        menuPath: "/portal/project/notification-log",
        menuLabel: "프로젝트 관리 > 알람로그",
        handoffBadge: "관리자 감사·추적",
        summary:
          "MPSI 본사와 모든 금형·양산 협력사 간에 발송된 전체 업무 알림의 발송 일시, 내용, 수신 확인 여부를 한곳에서 조회합니다.",
        inputFromPrev: "전 화면에서 발생한 견적·설계·제작·시사출·양산·PM 알림",
        outputToNext: "미확인 누락 건 점검 및 커뮤니케이션 이력 증적 확보",
        screenshots: [
          {
            src: "/guide-shots/live-admin-logs.png",
            label: "전사 알람로그 조회 화면",
            caption: "기간·발신회사·수신대상·프로젝트번호로 모든 알림 이력과 읽음 상태를 추적합니다.",
          },
        ],
        actions: [
          {
            id: "ad4-1",
            title: "프로젝트별 · 업체별 알림 수신 여부 추적",
            detail:
              "[프로젝트 관리 > 알람로그]에서 프로젝트번호나 발신/수신 업체를 검색해 알림 발송 시각과 상대방 확인(읽음) 여부를 점검합니다.",
            uiHint: "프로젝트 관리 > 알람로그",
            shotIndex: 0,
          },
        ],
        tips: [
          {
            question: "협력사가 '요청 알림을 못 받았다'고 할 때 확인 방법은?",
            answer:
              "알람로그에서 프로젝트번호로 검색하면 정확한 발송 일시, 수신 대상 업체명, 미확인/확인완료 여부를 즉시 확인할 수 있습니다.",
          },
        ],
        matchPaths: ["/portal/project/notification-log"],
      },
    ],
  },
};

/** 현재 포털 경로(from)와 역할(role)을 기준으로 가장 적합한 가이드 롤과 단계를 자동 매칭 */
export function resolveGuideContext(
  fromPath?: string | null,
  roleParam?: string | null
): { roleKey: GuideRoleKey; stepId: string } {
  const cleanPath = (fromPath || "").trim();
  const upperRole = (roleParam || "").toUpperCase();

  let preferredRole: GuideRoleKey = "mpsi";
  if (upperRole === "VENDOR_MOLD" || upperRole === "MOLD") preferredRole = "mold";
  else if (upperRole === "VENDOR_MASS" || upperRole === "MASS") preferredRole = "mass";
  else if (upperRole === "ADMIN") preferredRole = "mpsi";

  if (
    cleanPath.startsWith("/portal/admin") ||
    cleanPath === "/portal/project/notification-log"
  ) {
    const adminStage = GUIDE_ROLES.admin.stages.find((st) =>
      st.matchPaths.some((mp) => cleanPath.startsWith(mp))
    );
    return {
      roleKey: "admin",
      stepId: adminStage?.id || GUIDE_ROLES.admin.stages[0].id,
    };
  }

  if (cleanPath.startsWith("/portal/vendor-portal/mold")) {
    const st = GUIDE_ROLES.mold.stages.find((s) =>
      s.matchPaths.some((mp) => cleanPath.startsWith(mp))
    );
    return { roleKey: "mold", stepId: st?.id || GUIDE_ROLES.mold.stages[0].id };
  }
  if (cleanPath.startsWith("/portal/vendor-portal/mass")) {
    const st = GUIDE_ROLES.mass.stages.find((s) =>
      s.matchPaths.some((mp) => cleanPath.startsWith(mp))
    );
    return { roleKey: "mass", stepId: st?.id || GUIDE_ROLES.mass.stages[0].id };
  }

  if (cleanPath) {
    const matchedInPreferred = GUIDE_ROLES[preferredRole].stages.find((s) =>
      s.matchPaths.some((mp) => cleanPath.startsWith(mp))
    );
    if (matchedInPreferred) {
      return { roleKey: preferredRole, stepId: matchedInPreferred.id };
    }

    const searchOrder: GuideRoleKey[] = ["mpsi", "mold", "mass", "admin"];
    for (const rk of searchOrder) {
      const found = GUIDE_ROLES[rk].stages.find((s) =>
        s.matchPaths.some((mp) => cleanPath.startsWith(mp))
      );
      if (found) {
        return { roleKey: rk, stepId: found.id };
      }
    }
  }

  return {
    roleKey: preferredRole,
    stepId: GUIDE_ROLES[preferredRole].stages[0].id,
  };
}
