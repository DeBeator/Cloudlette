import { NextResponse } from "next/server";
import { readJsonBody, verifyOrigin } from "@/lib/api/backend";
import { validateEmail } from "@/lib/validation";

export async function POST(request: Request) {
  const originError = verifyOrigin(request);
  if (originError) return originError;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const body =
    typeof parsed.data === "object" && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {};
  const emailRes = validateEmail(body.email);
  if (!emailRes.ok) {
    return NextResponse.json(
      { error: emailRes.error, fieldErrors: { email: emailRes.error } },
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      error:
        "Forgot password is not available yet. Please try again after account services are connected.",
    },
    { status: 503 }
  );
}
