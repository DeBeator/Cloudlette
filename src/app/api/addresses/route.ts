import { NextResponse } from "next/server";
import {
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  safeParseJson,
  setAuthCookies,
  unwrapEnvelope,
} from "@/lib/api/backend";
import { mapBackendAddress, mapBackendAddressList } from "@/lib/api/addresses";

export async function GET() {
  try {
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      "/api/Address",
      { method: "GET" }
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

    const addresses = mapBackendAddressList(data);
    const res = NextResponse.json({ addresses }, { status: 200 });
    if (refreshedTokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: refreshedTokens.accessToken,
        refreshToken: refreshedTokens.refreshToken,
      });
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to load addresses" },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const payload = {
      fullName: String(body?.fullName ?? "").trim(),
      phoneNumber: String(body?.phoneNumber ?? "").trim(),
      street: String(body?.street ?? "").trim(),
      city: String(body?.city ?? "").trim(),
      state: String(body?.state ?? "").trim(),
      country: String(body?.country ?? "Nigeria").trim() || "Nigeria",
      postalCode: String(body?.postalCode ?? "").trim(),
      isDefault: Boolean(body?.isDefault),
    };

    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      "/api/Address",
      {
        method: "POST",
        body: JSON.stringify(payload),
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

    const address = mapBackendAddress(unwrapEnvelope(data));
    const res = NextResponse.json({ address }, { status: 200 });
    if (refreshedTokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: refreshedTokens.accessToken,
        refreshToken: refreshedTokens.refreshToken,
      });
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to save address" },
      { status: 503 }
    );
  }
}
