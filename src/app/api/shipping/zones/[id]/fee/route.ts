import { NextResponse } from "next/server";
import {
  backendFetch,
  extractBackendError,
  safeParseJson,
  unwrapEnvelope,
} from "@/lib/api/backend";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { response } = await backendFetch(
      `/api/shipping/zones/${encodeURIComponent(id)}/fee`,
      { method: "GET", skipAuth: true }
    );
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

    const unwrapped = unwrapEnvelope<unknown>(data);
    // ASSUMED: Shipping fee endpoint returns either a number or an object with shippingFee/fee.
    const fee =
      typeof unwrapped === "number"
        ? unwrapped
        : typeof unwrapped === "object" && unwrapped !== null
          ? ((unwrapped as { shippingFee?: number; fee?: number }).shippingFee ??
            (unwrapped as { fee?: number }).fee ??
            0)
          : 0;

    return NextResponse.json({ fee }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to load shipping fee" },
      { status: 503 }
    );
  }
}
