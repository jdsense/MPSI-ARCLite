// src/app/api/v1/admin/permissions/route.ts
import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

let isTableEnsured = false;

async function ensurePermissionTable() {
  if (isTableEnsured) return;
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS "MpsiPermissionConfig" (
        "ConfigKey" VARCHAR(50) PRIMARY KEY,
        "ConfigValue" TEXT NOT NULL,
        "ModifierID" VARCHAR(50) DEFAULT 'ADMIN',
        "ModificationDateTime" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    isTableEnsured = true;
  } catch (err) {
    console.error("[MpsiPermissionConfig Init Error]", err);
    isTableEnsured = true;
  }
}

// 1. GET: DB에 영구 저장된 역할(roles) 및 메뉴권한(menuPermissions) 조회
export async function GET() {
  try {
    await ensurePermissionTable();
    const res = await query(
      `SELECT "ConfigKey", "ConfigValue", "ModificationDateTime" FROM "MpsiPermissionConfig" WHERE "ConfigKey" IN ('roles', 'menuPermissions')`
    );

    let roles = null;
    let menuPermissions = null;
    let updatedAt: string | null = null;

    for (const row of res.rows) {
      try {
        const parsed = typeof row.ConfigValue === "string" ? JSON.parse(row.ConfigValue) : row.ConfigValue;
        if (row.ConfigKey === "roles") roles = parsed;
        if (row.ConfigKey === "menuPermissions") menuPermissions = parsed;
        if (row.ModificationDateTime) {
          updatedAt = new Date(row.ModificationDateTime).toISOString();
        }
      } catch {}
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          roles,
          menuPermissions,
          updatedAt,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error: any) {
    console.error("GET /api/v1/admin/permissions error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load permissions" },
      { status: 500 }
    );
  }
}

// 2. PUT / POST: 역할(roles) 및 메뉴권한(menuPermissions) DB 영구 저장
export async function PUT(req: NextRequest) {
  try {
    await ensurePermissionTable();
    const body = await req.json();

    if (Array.isArray(body.roles)) {
      await query(
        `INSERT INTO "MpsiPermissionConfig" ("ConfigKey", "ConfigValue", "ModifierID", "ModificationDateTime")
         VALUES ('roles', $1, 'ADMIN', NOW())
         ON CONFLICT ("ConfigKey") DO UPDATE SET
           "ConfigValue" = EXCLUDED."ConfigValue",
           "ModifierID" = EXCLUDED."ModifierID",
           "ModificationDateTime" = NOW()`,
        [JSON.stringify(body.roles)]
      );
    }

    if (Array.isArray(body.menuPermissions)) {
      await query(
        `INSERT INTO "MpsiPermissionConfig" ("ConfigKey", "ConfigValue", "ModifierID", "ModificationDateTime")
         VALUES ('menuPermissions', $1, 'ADMIN', NOW())
         ON CONFLICT ("ConfigKey") DO UPDATE SET
           "ConfigValue" = EXCLUDED."ConfigValue",
           "ModifierID" = EXCLUDED."ModifierID",
           "ModificationDateTime" = NOW()`,
        [JSON.stringify(body.menuPermissions)]
      );
    }

    return NextResponse.json({
      success: true,
      message: "권한 설정이 PostgreSQL DB에 영구 저장되었습니다.",
    });
  } catch (error: any) {
    console.error("PUT /api/v1/admin/permissions error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to save permissions" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return PUT(req);
}
