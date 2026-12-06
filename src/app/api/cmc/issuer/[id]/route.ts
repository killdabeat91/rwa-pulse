import { NextRequest, NextResponse } from "next/server";
import { getRwaIssuerDetail } from "@/lib/cmc";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const refresh = request.nextUrl.searchParams.get("refresh") === "1";

    if (!id || id.length > 64) {
      return NextResponse.json(
        { error: "INVALID_ISSUER_ID", message: "Invalid issuer_id." },
        { status: 400 }
      );
    }

    const payload = await getRwaIssuerDetail(id, refresh);
    return NextResponse.json(payload, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch issuer detail";
    return NextResponse.json(
      { error: "ISSUER_FETCH_FAILED", message },
      { status: 500 }
    );
  }
}
