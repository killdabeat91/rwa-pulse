import { NextRequest, NextResponse } from "next/server";
import { getRwaAssetDetail } from "@/lib/cmc";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const refresh = request.nextUrl.searchParams.get("refresh") === "1";

    if (!id || id.length > 80) {
      return NextResponse.json(
        { error: "INVALID_RWA_ID", message: "Invalid RWA asset identifier." },
        { status: 400 }
      );
    }

    const payload = await getRwaAssetDetail(id, refresh);
    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to load RWA asset details";
    return NextResponse.json(
      { error: "RWA_DETAIL_FAILED", message },
      { status: 500 }
    );
  }
}
