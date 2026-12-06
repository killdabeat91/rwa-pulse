import { NextRequest, NextResponse } from "next/server";
import { getRwaDashboardData } from "@/lib/cmc";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const assetType = searchParams.get("asset_type");
    const limitParam = searchParams.get("limit");
    const refresh = searchParams.get("refresh") === "1";

    const limit = limitParam ? Number.parseInt(limitParam, 10) : 150;

    const payload = await getRwaDashboardData({
      assetType,
      limit: Number.isFinite(limit) ? limit : 150,
      bypassCache: refresh,
    });

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load RWA data";
    return NextResponse.json(
      {
        error: "RWA_FETCH_FAILED",
        message,
      },
      { status: 500 }
    );
  }
}
