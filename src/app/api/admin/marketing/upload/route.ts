import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import {
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  safeParseJson,
  setAuthCookies,
  unwrapEnvelope,
  verifyOrigin,
} from "@/lib/api/backend";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const originError = verifyOrigin(req);
  if (originError) return originError;

  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required." }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPEG, PNG, and WebP images are allowed." },
      { status: 400 }
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be 5 MB or smaller." },
      { status: 400 }
    );
  }

  const forward = new FormData();
  forward.append("file", file, file.name);

  try {
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      "/api/Media/upload",
      {
        method: "POST",
        body: forward,
      }
    );

    const raw = await safeParseJson(response);
    const isEnvelopeFailure =
      typeof raw === "object" &&
      raw !== null &&
      "success" in raw &&
      (raw as { success?: unknown }).success === false;

    if (!response.ok || isEnvelopeFailure) {
      const res = NextResponse.json(
        { error: extractBackendError(raw, response.status) },
        { status: response.status >= 400 ? response.status : 400 }
      );
      if (shouldClearCookies) clearAuthCookies(res);
      return res;
    }

    const data = unwrapEnvelope<Record<string, unknown>>(raw) || {};
    const url = typeof data.url === "string" ? data.url : "";
    if (!url) {
      return NextResponse.json(
        { error: "Upload succeeded but no URL was returned." },
        { status: 502 }
      );
    }

    const res = NextResponse.json({ url }, { status: 200 });
    if (refreshedTokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: refreshedTokens.accessToken,
        refreshToken: refreshedTokens.refreshToken,
      });
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to upload image right now." },
      { status: 503 }
    );
  }
}
