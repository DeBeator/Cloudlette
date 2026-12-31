import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import {
  BackendConfigError,
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  safeParseJson,
  setAuthCookies,
  unwrapEnvelope,
  verifyOrigin,
} from "@/lib/api/backend";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const originError = verifyOrigin(request);
  if (originError) return originError;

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

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, and WebP images are allowed." },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Image exceeds the 5 MB maximum file size." },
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
        accessTokenOverride: auth.refreshedTokens?.accessToken,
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
  } catch (err: unknown) {
    if (err instanceof BackendConfigError) {
      return NextResponse.json(
        { error: "Service is temporarily unavailable." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Unable to upload product image" },
      { status: 503 }
    );
  }
}
