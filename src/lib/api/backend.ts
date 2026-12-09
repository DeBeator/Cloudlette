import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

export const ACCESS_TOKEN_COOKIE = "cl_access_token";
export const REFRESH_TOKEN_COOKIE = "cl_refresh_token";

export interface ExtractedTokens {
  accessToken: string | null;
  refreshToken: string | null;
}

export interface BackendFetchResult {
  response: Response;
  refreshedTokens: ExtractedTokens | null;
  shouldClearCookies: boolean;
}

export function getBackendUrl(): string {
  const url = process.env.BACKEND_URL || "https://api.cloudlette.com.ng";
  return url.replace(/\/+$/, "");
}

function getCookieOptions(maxAge?: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}

export function setAuthCookies(
  response: NextResponse,
  tokens: { accessToken: string; refreshToken?: string | null }
): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, getCookieOptions());
  if (tokens.refreshToken) {
    response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, getCookieOptions());
  }
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", getCookieOptions(0));
  response.cookies.set(REFRESH_TOKEN_COOKIE, "", getCookieOptions(0));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickFirstString(obj: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val;
    }
  }
  return null;
}

/**
 * Tolerant token extractor for register/login/refresh-token responses.
 * Checks top-level, `data`, and `data.tokens`.
 */
// ASSUMED: Backend register/login/refresh-token responses place access and refresh tokens under one of these standard key names at top-level, data, or data.tokens.
export function extractTokens(payload: unknown): ExtractedTokens {
  const accessKeys = ["accessToken", "token", "jwt", "access_token"];
  const refreshKeys = ["refreshToken", "refresh_token"];

  const candidates: Record<string, unknown>[] = [];
  if (isRecord(payload)) {
    candidates.push(payload);
    if (isRecord(payload.data)) {
      candidates.push(payload.data);
      if (isRecord(payload.data.tokens)) {
        candidates.push(payload.data.tokens);
      }
    }
  }

  let accessToken: string | null = null;
  let refreshToken: string | null = null;

  for (const candidate of candidates) {
    if (!accessToken) {
      accessToken = pickFirstString(candidate, accessKeys);
    }
    if (!refreshToken) {
      refreshToken = pickFirstString(candidate, refreshKeys);
    }
  }

  return { accessToken, refreshToken };
}

/**
 * Logs only the key names of a response object (never values) for debugging unexpected shapes.
 */
export function logResponseKeyNames(context: string, payload: unknown): void {
  if (!isRecord(payload)) {
    console.error(`[${context}] Non-object response type:`, typeof payload);
    return;
  }

  const topKeys = Object.keys(payload);
  const dataKeys = isRecord(payload.data) ? Object.keys(payload.data) : null;
  const nestedTokenKeys =
    isRecord(payload.data) && isRecord(payload.data.tokens)
      ? Object.keys(payload.data.tokens)
      : null;

  console.error(`[${context}] Response key names:`, {
    topLevel: topKeys,
    ...(dataKeys ? { data: dataKeys } : {}),
    ...(nestedTokenKeys ? { "data.tokens": nestedTokenKeys } : {}),
  });
}

/**
 * Extracts a human-readable error message from both backend error formats:
 * (a) Rule failures: { success: false, message, data: null, errors: ["...", ...] }
 * (b) Validation problem+json: { errors: { FieldName: ["..."] }, title, detail }
 */
export function extractBackendError(payload: unknown, status?: number): string {
  if (isRecord(payload)) {
    const errors = payload.errors;

    // Format (a): errors is an array of strings
    if (Array.isArray(errors)) {
      for (const item of errors) {
        if (typeof item === "string" && item.trim().length > 0) {
          return item;
        }
      }
    }

    // Format (b): application/problem+json where errors is { field: ["msg"] }
    if (isRecord(errors)) {
      for (const fieldMessages of Object.values(errors)) {
        if (Array.isArray(fieldMessages)) {
          for (const msg of fieldMessages) {
            if (typeof msg === "string" && msg.trim().length > 0) {
              return msg;
            }
          }
        } else if (typeof fieldMessages === "string" && fieldMessages.trim().length > 0) {
          return fieldMessages;
        }
      }
    }

    for (const key of ["message", "error", "detail", "title"]) {
      const val = payload[key];
      if (typeof val === "string" && val.trim().length > 0) {
        return val;
      }
    }
  }

  return status ? `Request failed with status ${status}` : "An unexpected error occurred.";
}

/**
 * Unwraps the `{ success, message, data, errors }` envelope when present.
 */
export function unwrapEnvelope<T>(payload: unknown): T {
  if (
    isRecord(payload) &&
    "data" in payload &&
    ("success" in payload || "errors" in payload || "message" in payload)
  ) {
    return payload.data as T;
  }
  return payload as T;
}

export async function safeParseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Server-side fetch helper that attaches `Authorization: Bearer <cl_access_token>`
 * and on 401 attempts a single refresh via `POST /api/Auth/refresh-token`.
 */
export async function backendFetch(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<BackendFetchResult> {
  const { skipAuth = false, headers: customHeaders, ...rest } = options;
  const baseUrl = getBackendUrl();
  const targetUrl = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

  const cookieStore = await cookies();
  const accessToken = skipAuth ? undefined : cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = skipAuth ? undefined : cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;

  const buildHeaders = (token?: string): Headers => {
    const headers = new Headers(customHeaders);
    const isFormData = typeof FormData !== "undefined" && rest.body instanceof FormData;
    if (!headers.has("Content-Type") && rest.body && !isFormData) {
      headers.set("Content-Type", "application/json");
    }
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  };

  let response = await fetch(targetUrl, {
    ...rest,
    headers: buildHeaders(accessToken),
    cache: rest.cache ?? "no-store",
  });

  if (response.status !== 401 || skipAuth || !refreshToken) {
    return {
      response,
      refreshedTokens: null,
      shouldClearCookies: false,
    };
  }

  // Try refreshing the token once
  try {
    const refreshRes = await fetch(`${baseUrl}/api/Auth/refresh-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });

    if (!refreshRes.ok) {
      return {
        response,
        refreshedTokens: null,
        shouldClearCookies: true,
      };
    }

    const refreshBody = await safeParseJson(refreshRes);
    const extracted = extractTokens(refreshBody);

    if (!extracted.accessToken) {
      logResponseKeyNames("Auth/refresh-token", refreshBody);
      return {
        response,
        refreshedTokens: null,
        shouldClearCookies: true,
      };
    }

    const refreshedTokens: ExtractedTokens = {
      accessToken: extracted.accessToken,
      refreshToken: extracted.refreshToken ?? refreshToken,
    };

    response = await fetch(targetUrl, {
      ...rest,
      headers: buildHeaders(refreshedTokens.accessToken!),
      cache: rest.cache ?? "no-store",
    });

    return {
      response,
      refreshedTokens,
      shouldClearCookies: response.status === 401,
    };
  } catch {
    return {
      response,
      refreshedTokens: null,
      shouldClearCookies: true,
    };
  }
}
