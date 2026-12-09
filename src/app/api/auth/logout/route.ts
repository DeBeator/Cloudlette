import { NextResponse } from "next/server";
import { clearAuthCookies, verifyOrigin } from "@/lib/api/backend";

export async function POST(request: Request) {
  const originError = verifyOrigin(request);
  if (originError) return originError;

  const response = NextResponse.json({ message: "Logged out successfully" });
  clearAuthCookies(response);
  return response;
}
