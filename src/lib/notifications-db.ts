import { query } from "@/lib/db";

export function formatNotificationDateTime(value: unknown, includeSeconds = false): string {
  if (!value) return "";
  const d = new Date(String(value));
  if (isNaN(d.getTime())) return String(value);

  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");

  if (!includeSeconds) {
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`;
  }
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
}

export interface NotificationDbRow {
  NotificationID: string;
  MenuName: string;
  MenuPath: string;
  SenderCompany: string;
  Content: string;
  ProjectID?: string | null;
  TargetRole: string;
  TargetVendorName?: string | null;
  IsConfirmed: boolean;
  CreationDateTime: Date | string;
  ConfirmedDateTime?: Date | string | null;
}

export function mapRowToNotification(row: NotificationDbRow) {
  const formattedDate = formatNotificationDateTime(row.CreationDateTime, false);
  const createdAtFull = formatNotificationDateTime(row.CreationDateTime, true);
  const confirmedAtFull = row.ConfirmedDateTime
    ? formatNotificationDateTime(row.ConfirmedDateTime, true)
    : undefined;

  return {
    id: row.NotificationID,
    menuName: row.MenuName,
    menuPath: row.MenuPath,
    senderCompany: row.SenderCompany,
    senderName: row.SenderCompany,
    content: row.Content,
    projectNo: row.ProjectID || undefined,
    targetRole: row.TargetRole,
    targetVendorName: row.TargetVendorName || undefined,
    createdAt: formattedDate,
    createdAtFull,
    isConfirmed: Boolean(row.IsConfirmed),
    confirmedAt: row.ConfirmedDateTime ? String(row.ConfirmedDateTime) : undefined,
    confirmedAtFull,
  };
}

export async function ensureNotificationsTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS "MpsiNotifications" (
      "NotificationID" VARCHAR(64) PRIMARY KEY,
      "MenuName" VARCHAR(100) NOT NULL,
      "MenuPath" VARCHAR(255) NOT NULL,
      "SenderCompany" VARCHAR(100) NOT NULL,
      "Content" TEXT NOT NULL,
      "ProjectID" VARCHAR(64),
      "TargetRole" VARCHAR(50) NOT NULL,
      "TargetVendorName" VARCHAR(100),
      "IsConfirmed" BOOLEAN DEFAULT FALSE,
      "CreationDateTime" TIMESTAMP DEFAULT NOW(),
      "ConfirmedDateTime" TIMESTAMP
    );
  `);

  const countRes = await query(`SELECT COUNT(*) as count FROM "MpsiNotifications"`);
  if (Number(countRes.rows[0]?.count || 0) === 0) {
    const seedNotifications = [
      {
        id: "noti-init-1",
        menuName: "양산외주 - 양산견적관리",
        menuPath: "/portal/vendor-portal/mass/quotation",
        senderCompany: "MPSI",
        content: "[MI26005P0] Door Armrest Base 사출 양산 견적 요청 및 단가 산출 검토가 전달되었습니다.",
        projectNo: "MI26005P0",
        targetRole: "VENDOR_MASS",
        targetVendorName: "(주)뉴몰드",
        createdAt: "2026-11-05 14:00:00",
      },
      {
        id: "noti-init-2",
        menuName: "금형외주 - 시사출/육성",
        menuPath: "/portal/vendor-portal/mold/trial",
        senderCompany: "MPSI",
        content: "[MI26005P0] 금형 이관 5대 필수 서류 최종 승인이 완료되었습니다. 양산처 이관 일정 확인 바랍니다.",
        projectNo: "MI26005P0",
        targetRole: "VENDOR_MOLD",
        targetVendorName: "우성정공(주)",
        createdAt: "2026-11-05 15:30:00",
      },
      {
        id: "noti-init-3",
        menuName: "양산성 검증/시양산",
        menuPath: "/portal/mass-prod/validation",
        senderCompany: "(주)뉴몰드",
        content: "[MI26005P0] Door Armrest Base 12H 연속 사출 및 6대 성적서 등록이 완료되어 MPSI 승인 검토 요청드립니다.",
        projectNo: "MI26005P0",
        targetRole: "MPSI",
        targetVendorName: null,
        createdAt: "2026-11-05 16:15:00",
      },
    ];

    for (const noti of seedNotifications) {
      await query(
        `INSERT INTO "MpsiNotifications" (
          "NotificationID", "MenuName", "MenuPath", "SenderCompany",
          "Content", "ProjectID", "TargetRole", "TargetVendorName",
          "IsConfirmed", "CreationDateTime"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE, $9)
        ON CONFLICT ("NotificationID") DO NOTHING`,
        [
          noti.id,
          noti.menuName,
          noti.menuPath,
          noti.senderCompany,
          noti.content,
          noti.projectNo,
          noti.targetRole,
          noti.targetVendorName,
          noti.createdAt,
        ]
      );
    }
  }
}
