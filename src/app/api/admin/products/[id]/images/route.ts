import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import {
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  safeParseJson,
  setAuthCookies,
  unwrapEnvelope,
} from "@/lib/api/backend";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const incomingForm = await request.formData();
    const file = incomingForm.get("file");

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: "Image file is required" },
        { status: 400 }
      );
    }

    const forwardForm = new FormData();
    forwardForm.append("file", file);
    forwardForm.append("isPrimary", String(incomingForm.get("isPrimary") ?? "false"));
    forwardForm.append(
      "displayOrder",
      String(incomingForm.get("displayOrder") ?? "0")
    );

    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      `/api/products/${encodeURIComponent(id)}/images`,
      {
        method: "POST",
        body: forwardForm,
      }
    );

    const data = await safeParseJson(response);
    const isEnvelopeFailure =
      typeof data === "object" &&
      data !== null &&
      "success" in data &&
      (data as { success?: unknown }).success === false;

    if (!response.ok || isEnvelopeFailure) {
      const res = NextResponse.json(
        { error: extractBackendError(data, response.status) },
        { status: response.status >= 400 ? response.status : 400 }
      );
      if (shouldClearCookies) clearAuthCookies(res);
      return res;
    }

    const res = NextResponse.json({ data: unwrapEnvelope(data) }, { status: 200 });
    const tokens = refreshedTokens ?? auth.refreshedTokens;
    if (tokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to upload product image" },
      { status: 503 }
    );
  }
}
