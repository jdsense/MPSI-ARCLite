import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

const MANUAL_FILENAME = "ARCFORGE_SCM_사용자매뉴얼_Rev2.pdf";

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "docs", MANUAL_FILENAME);
    if (!fs.existsSync(filePath)) {
      return new NextResponse("Manual file not found", { status: 404 });
    }
    const fileBuffer = fs.readFileSync(filePath);
    const encodedFilename = encodeURIComponent(MANUAL_FILENAME);

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="ARCFORGE_SCM_manual_Rev2.pdf"; filename*=UTF-8''${encodedFilename}`,
        "Content-Length": String(fileBuffer.length),
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch {
    return new NextResponse("Error reading manual", { status: 500 });
  }
}
