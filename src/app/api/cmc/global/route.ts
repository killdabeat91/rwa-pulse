import { NextRequest, NextResponse } from "next/server";
import { getGlobalMetricsData } from "@/lib/cmc";

export async function GET(request: NextRequest) {
  try {
    const refresh = request.nextUrl.searchParams.get("refresh") === "1";
    const payload = await getGlobalMetricsData(refresh);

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
        : "Failed to load global metrics";
    return NextResponse.json(
      { error: "GLOBAL_METRICS_FAILED", message },
      { status: 500 }
    );
  }
}
