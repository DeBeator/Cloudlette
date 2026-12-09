import { NextResponse } from "next/server";
import { proxyAdminRequest } from "@/lib/api/admin-proxy";
import { readJsonBody } from "@/lib/api/backend";
import { validateBoundedText, validatePrice } from "@/lib/validation";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { id } = await context.params;
  const body =
    typeof parsed.data === "object" && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {};

  const locRes = validateBoundedText(body.location, "Location", 2, 100);
  if (!locRes.ok) return NextResponse.json({ error: locRes.error }, { status: 400 });

  const feeRes = validatePrice(body.shippingFee);
  if (!feeRes.ok) return NextResponse.json({ error: feeRes.error }, { status: 400 });

  const etaRes = validateBoundedText(
    body.estimatedDeliveryTime,
    "Estimated delivery time",
    1,
    100
  );
  if (!etaRes.ok) return NextResponse.json({ error: etaRes.error }, { status: 400 });

  return proxyAdminRequest(
    `/api/shipping/zones/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: JSON.stringify({
        id,
        location: locRes.value,
        shippingFee: feeRes.value,
        estimatedDeliveryTime: etaRes.value,
      }),
    },
    request
  );
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyAdminRequest(
    `/api/shipping/zones/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    request
  );
}
