import { NextResponse } from "next/server";
import {
  BackendConfigError,
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  readJsonBody,
  safeParseJson,
  setAuthCookies,
  unwrapEnvelope,
  verifyOrigin,
} from "@/lib/api/backend";
import { mapBackendAddress, mapBackendAddressList } from "@/lib/api/addresses";
import { validateAddressPayload } from "@/lib/validation";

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
  } catch (err: unknown) {
    if (err instanceof BackendConfigError) {
      return NextResponse.json(
        { error: "Service is temporarily unavailable." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Unable to load addresses" },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const originError = verifyOrigin(request);
  if (originError) return originError;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const body =
    typeof parsed.data === "object" && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {};
  const validated = validateAddressPayload(body);
  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error, fieldErrors: validated.fieldErrors },
      { status: 400 }
    );
  }

  try {
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      "/api/Address",
      {
        method: "POST",
        body: JSON.stringify(validated.value),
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
  } catch (err: unknown) {
    if (err instanceof BackendConfigError) {
      return NextResponse.json(
        { error: "Service is temporarily unavailable." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Unable to save address" },
      { status: 503 }
    );
  }
}
