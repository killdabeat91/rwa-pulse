import { NextRequest, NextResponse } from "next/server";
import { searchRwaMap } from "@/lib/cmc";

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get("q") || "";
    const payload = await searchRwaMap(q);
    return NextResponse.json(payload, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to query RWA map";
    return NextResponse.json(
      { error: "MAP_LOOKUP_FAILED", message },
      { status: 500 }
    );
  }
}
