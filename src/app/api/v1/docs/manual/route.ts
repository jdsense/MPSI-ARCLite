import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "docs", "ARCFORGE_manual.html");
    if (!fs.existsSync(filePath)) {
      return new NextResponse("Manual file not found", { status: 404 });
    }
    const html = fs.readFileSync(filePath, "utf-8");
    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch {
    return new NextResponse("Error reading manual", { status: 500 });
  }
}
