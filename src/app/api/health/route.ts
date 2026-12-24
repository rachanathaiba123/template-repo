import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json(
    { status: "ok", service: "project-template" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
