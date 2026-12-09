import { NextResponse } from "next/server";
import {
  backendFetch,
  extractBackendError,
  safeParseJson,
} from "@/lib/api/backend";
import { mapShippingZoneList } from "@/lib/api/shipping";

export async function GET() {
  try {
    const { response } = await backendFetch("/api/shipping/zones", {
      method: "GET",
      skipAuth: true,
    });
    const data = await safeParseJson(response);
    const isEnvelopeFailure =
      typeof data === "object" &&
      data !== null &&
      "success" in data &&
      (data as { success?: unknown }).success === false;

    if (!response.ok || isEnvelopeFailure) {
      return NextResponse.json(
        { error: extractBackendError(data, response.status) },
        { status: response.status >= 400 ? response.status : 400 }
      );
    }

    const zones = mapShippingZoneList(data);
    return NextResponse.json({ zones }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to load shipping zones" },
      { status: 503 }
    );
  }
}
