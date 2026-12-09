import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { ensureNotificationsTable, mapRowToNotification } from "@/lib/notifications-db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    await ensureNotificationsTable();

    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role") || "";
    const vendorName = searchParams.get("vendorName") || "";

    let sql = `
      SELECT "NotificationID", "MenuName", "MenuPath", "SenderCompany",
             "Content", "ProjectID", "TargetRole", "TargetVendorName",
             "IsConfirmed", "CreationDateTime", "ConfirmedDateTime"
      FROM "MpsiNotifications"
    `;
    const params: unknown[] = [];

    // 계정별 타겟 필터링 (사용자 요청: "각 계정에 맞게 업데이트 되어야해. MPSI가 우성정공한테 남기면 우성정공 알림에만")
    if (role === "MPSI") {
      sql += ` WHERE ("TargetRole" = 'MPSI' OR "TargetRole" = 'ALL')`;
    } else if (role === "VENDOR_MOLD") {
      const coreKeyword = (vendorName || "우성정공")
        .replace(/\(주\)|주식회사|\(금형제작\)|\(사출양산\)|[\(\)\s]/g, "")
        .trim() || "우성";
      sql += ` WHERE "TargetRole" IN ('VENDOR_MOLD', 'ALL') AND ("TargetVendorName" IS NULL OR "TargetVendorName" = '' OR "TargetVendorName" = '전체 업체' OR "TargetVendorName" ILIKE $1 OR "TargetVendorName" ILIKE '%우성%')`;
      params.push(`%${coreKeyword}%`);
    } else if (role === "VENDOR_MASS") {
      const coreKeyword = (vendorName || "뉴몰드")
        .replace(/\(주\)|주식회사|\(금형제작\)|\(사출양산\)|[\(\)\s]/g, "")
        .trim() || "뉴몰드";
      sql += ` WHERE "TargetRole" IN ('VENDOR_MASS', 'ALL') AND ("TargetVendorName" IS NULL OR "TargetVendorName" = '' OR "TargetVendorName" = '전체 업체' OR "TargetVendorName" ILIKE $1 OR "TargetVendorName" ILIKE '%뉴몰드%')`;
      params.push(`%${coreKeyword}%`);
    }

    sql += ` ORDER BY "CreationDateTime" DESC LIMIT 100`;

    const res = await query(sql, params);
    const notifications = res.rows.map(mapRowToNotification);

    return NextResponse.json({
      success: true,
      data: notifications,
      total: notifications.length,
    });
  } catch (error: unknown) {
    console.error("GET /api/v1/notifications error:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch notifications";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureNotificationsTable();
    const body = await req.json();

    const {
      menuName,
      menuPath,
      senderCompany,
      content,
      projectNo,
      targetRole,
      targetVendorName,
    } = body;

    if (!menuName || !content || !targetRole) {
      return NextResponse.json(
        { success: false, error: "menuName, content, and targetRole are required" },
        { status: 400 }
      );
    }

    const notiId = `noti-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const cleanSenderCompany = senderCompany ? senderCompany.replace(/\s+[가-힣]+(\s*(차장|부장|과장|대리|팀장|이사|수석|대표))?/g, "").trim() : "MPSI";

    await query(
      `INSERT INTO "MpsiNotifications" (
        "NotificationID", "MenuName", "MenuPath", "SenderCompany",
        "Content", "ProjectID", "TargetRole", "TargetVendorName",
        "IsConfirmed", "CreationDateTime"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE, NOW())`,
      [
        notiId,
        menuName,
        menuPath || "/portal",
        cleanSenderCompany,
        content,
        projectNo || null,
        targetRole,
        targetVendorName || null,
      ]
    );

    const createdRes = await query(
      `SELECT * FROM "MpsiNotifications" WHERE "NotificationID" = $1`,
      [notiId]
    );

    const createdNoti = mapRowToNotification(createdRes.rows[0]);

    return NextResponse.json({
      success: true,
      data: createdNoti,
      message: "Notification created successfully",
    });
  } catch (error: unknown) {
    console.error("POST /api/v1/notifications error:", error);
    const message = error instanceof Error ? error.message : "Failed to create notification";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await ensureNotificationsTable();
    const body = await req.json();
    const { id, all, role } = body;

    if (all) {
      // 해당 계정의 모든 미확인 알림 일괄 확인
      let sql = `UPDATE "MpsiNotifications" SET "IsConfirmed" = TRUE, "ConfirmedDateTime" = NOW() WHERE "IsConfirmed" = FALSE`;
      const params: unknown[] = [];

      if (role === "MPSI") {
        sql += ` AND ("TargetRole" = 'MPSI' OR "TargetRole" = 'ALL')`;
      } else if (role === "VENDOR_MOLD") {
        sql += ` AND "TargetRole" IN ('VENDOR_MOLD', 'ALL')`;
      } else if (role === "VENDOR_MASS") {
        sql += ` AND "TargetRole" IN ('VENDOR_MASS', 'ALL')`;
      }

      await query(sql, params);
      return NextResponse.json({ success: true, message: "All notifications confirmed" });
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Notification id is required" },
        { status: 400 }
      );
    }

    await query(
      `UPDATE "MpsiNotifications" SET "IsConfirmed" = TRUE, "ConfirmedDateTime" = NOW() WHERE "NotificationID" = $1`,
      [id]
    );

    return NextResponse.json({
      success: true,
      message: `Notification ${id} confirmed`,
    });
  } catch (error: unknown) {
    console.error("PATCH /api/v1/notifications error:", error);
    const message = error instanceof Error ? error.message : "Failed to confirm notification";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

