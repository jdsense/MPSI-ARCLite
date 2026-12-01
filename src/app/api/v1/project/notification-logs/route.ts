import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { ensureNotificationsTable, mapRowToNotification } from "@/lib/notifications-db";

function normalizeVendorKeyword(vendorName: string): string {
  return vendorName
    .replace(/\(주\)|\(사출양산\)|\(금형제작\)/g, "")
    .replace(/[\(\)\s]/g, "")
    .trim();
}

export async function GET(req: NextRequest) {
  try {
    await ensureNotificationsTable();

    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role")?.trim() || "MPSI";
    const vendorName = searchParams.get("vendorName")?.trim() || "";

    const dateFrom = searchParams.get("dateFrom")?.trim() || "";
    const dateTo = searchParams.get("dateTo")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "ALL";
    const filterTargetRole = searchParams.get("targetRole")?.trim() || "ALL";
    const senderCompany = searchParams.get("senderCompany")?.trim() || "";
    const projectNo = searchParams.get("projectNo")?.trim() || "";
    const keyword = searchParams.get("keyword")?.trim() || "";
    const exportAll = searchParams.get("exportAll") === "true";

    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = Math.min(200, Math.max(10, Number(searchParams.get("pageSize") || 50)));

    const conditions: string[] = [];
    const params: unknown[] = [];

    // 1. 업무권한(역할/소속업체)별 엄격한 데이터 격리 (ADMIN만 전체 조회 가능)
    if (role === "ADMIN") {
      if (filterTargetRole && filterTargetRole !== "ALL") {
        params.push(filterTargetRole);
        conditions.push(`"TargetRole" = $${params.length}`);
      }
    } else if (role === "MPSI") {
      conditions.push(`"TargetRole" IN ('MPSI', 'ALL')`);
    } else if (role === "VENDOR_MOLD" || role === "VENDOR_MASS") {
      params.push(role);
      const roleIdx = params.length;
      const cleanVendor = normalizeVendorKeyword(vendorName);

      if (cleanVendor) {
        params.push(cleanVendor);
        const vendorIdx = params.length;
        conditions.push(
          `"TargetRole" IN ($${roleIdx}, 'ALL') AND (
            "TargetVendorName" IS NULL
            OR TRIM("TargetVendorName") = ''
            OR REGEXP_REPLACE(REPLACE("TargetVendorName", '(주)', ''), '[\\(\\)\\s]', '', 'g') ILIKE '%' || $${vendorIdx} || '%'
            OR $${vendorIdx} ILIKE '%' || REGEXP_REPLACE(REPLACE("TargetVendorName", '(주)', ''), '[\\(\\)\\s]', '', 'g') || '%'
          )`
        );
      } else {
        conditions.push(
          `"TargetRole" IN ($${roleIdx}, 'ALL') AND ("TargetVendorName" IS NULL OR TRIM("TargetVendorName") = '')`
        );
      }
    } else {
      params.push(role);
      conditions.push(`"TargetRole" IN ($${params.length}, 'ALL')`);
    }

    // 2. 사용자 검색 필터 조건
    if (dateFrom) {
      params.push(dateFrom);
      conditions.push(`"CreationDateTime" >= $${params.length}::date`);
    }
    if (dateTo) {
      params.push(dateTo);
      conditions.push(`"CreationDateTime" < ($${params.length}::date + INTERVAL '1 day')`);
    }
    if (status === "UNCONFIRMED") {
      conditions.push(`"IsConfirmed" = FALSE`);
    } else if (status === "CONFIRMED") {
      conditions.push(`"IsConfirmed" = TRUE`);
    }
    if (senderCompany) {
      params.push(`%${senderCompany}%`);
      conditions.push(`"SenderCompany" ILIKE $${params.length}`);
    }
    if (projectNo) {
      params.push(`%${projectNo}%`);
      conditions.push(`"ProjectID" ILIKE $${params.length}`);
    }
    if (keyword) {
      params.push(`%${keyword}%`);
      const idx = params.length;
      conditions.push(
        `("Content" ILIKE $${idx} OR "MenuName" ILIKE $${idx} OR "SenderCompany" ILIKE $${idx} OR COALESCE("ProjectID", '') ILIKE $${idx} OR COALESCE("TargetVendorName", '') ILIKE $${idx})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const summarySql = `
      SELECT
        COUNT(*)::int AS total_count,
        COUNT(*) FILTER (WHERE "IsConfirmed" = FALSE)::int AS unconfirmed_count,
        COUNT(*) FILTER (WHERE "IsConfirmed" = TRUE)::int AS confirmed_count
      FROM "MpsiNotifications"
      ${whereClause}
    `;
    const summaryRes = await query(summarySql, params);
    const summaryRow = summaryRes.rows[0] || {
      total_count: 0,
      unconfirmed_count: 0,
      confirmed_count: 0,
    };

    const total = Number(summaryRow.total_count || 0);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * pageSize;

    const listParams = [...params];
    let listSql = `
      SELECT "NotificationID", "MenuName", "MenuPath", "SenderCompany",
             "Content", "ProjectID", "TargetRole", "TargetVendorName",
             "IsConfirmed", "CreationDateTime", "ConfirmedDateTime"
      FROM "MpsiNotifications"
      ${whereClause}
      ORDER BY "CreationDateTime" DESC
    `;

    if (!exportAll) {
      listParams.push(pageSize);
      const limitIdx = listParams.length;
      listParams.push(offset);
      const offsetIdx = listParams.length;
      listSql += ` LIMIT $${limitIdx} OFFSET $${offsetIdx}`;
    }

    const listRes = await query(listSql, listParams);
    const data = listRes.rows.map(mapRowToNotification);

    return NextResponse.json({
      success: true,
      data,
      pagination: {
        page: safePage,
        pageSize,
        total,
        totalPages,
      },
      summary: {
        total,
        unconfirmed: Number(summaryRow.unconfirmed_count || 0),
        confirmed: Number(summaryRow.confirmed_count || 0),
      },
    });
  } catch (error: unknown) {
    console.error("GET /api/v1/project/notification-logs error:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch notification logs";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
