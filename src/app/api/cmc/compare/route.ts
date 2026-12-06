import { NextRequest, NextResponse } from "next/server";
import { getRwaCompareData } from "@/lib/cmc";

export async function GET(request: NextRequest) {
  try {
    const idsParam = request.nextUrl.searchParams.get("ids") || "";
    const refresh = request.nextUrl.searchParams.get("refresh") === "1";
    const parts = idsParam
      .split(",")
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);

    if (parts.length < 2) {
      return NextResponse.json(
        {
          error: "INVALID_COMPARE_IDS",
          message: "Provide two numeric rwa_id values via ?ids=1,2",
        },
        { status: 400 }
      );
    }

    const payload = await getRwaCompareData(parts[0], parts[1], refresh);
    return NextResponse.json(payload, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to compare RWA assets";
    return NextResponse.json(
      { error: "COMPARE_FAILED", message },
      { status: 500 }
    );
  }
}
