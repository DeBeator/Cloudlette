import { NextResponse } from "next/server";
import {
  BackendConfigError,
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  logResponseKeyNames,
  safeParseJson,
  setAuthCookies,
  unwrapEnvelope,
} from "@/lib/api/backend";

export const dynamic = "force-dynamic";

function pickNumber(obj: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "number" && Number.isFinite(val)) {
      return val;
    }
  }
  return null;
}

function pickString(obj: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

export async function GET() {
  try {
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      "/api/Rewards/me",
      { method: "GET" }
    );

    const raw = await safeParseJson(response);

    if (!response.ok) {
      const message = extractBackendError(raw, response.status);
      const res = NextResponse.json({ message }, { status: response.status });
      if (shouldClearCookies) clearAuthCookies(res);
      if (refreshedTokens?.accessToken) {
        setAuthCookies(res, {
          accessToken: refreshedTokens.accessToken,
          refreshToken: refreshedTokens.refreshToken,
        });
      }
      return res;
    }

    const payload = unwrapEnvelope<unknown>(raw);
    const obj =
      payload && typeof payload === "object" && !Array.isArray(payload)
        ? (payload as Record<string, unknown>)
        : null;

    // ASSUMED: backend returns an object with one of these numeric point fields
    const points = obj
      ? pickNumber(obj, ["points", "loyaltyPoints", "balance", "totalPoints", "availablePoints"])
      : null;

    if (points === null) {
      logResponseKeyNames("rewards.me", payload);
    }

    // ASSUMED: optional monetary value, tier, and transaction history fields
    const cashValue = obj
      ? pickNumber(obj, ["cashValue", "nairaValue", "amount", "monetaryValue"])
      : null;
    const tier = obj ? pickString(obj, ["tier", "level", "tierName"]) : null;
    const history =
      obj && Array.isArray(obj.history)
        ? obj.history
        : obj && Array.isArray(obj.transactions)
          ? obj.transactions
          : [];

    const res = NextResponse.json(
      {
        points: points ?? 0,
        cashValue,
        tier,
        history,
      },
      { status: 200 }
    );

    if (refreshedTokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: refreshedTokens.accessToken,
        refreshToken: refreshedTokens.refreshToken,
      });
    }
    return res;
  } catch (err) {
    if (err instanceof BackendConfigError) {
      return NextResponse.json(
        { message: "Service is temporarily unavailable." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { message: "Unable to load loyalty points right now." },
      { status: 502 }
    );
  }
}
