"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/store/useCartStore";
import { useRequireAuth } from "@/lib/withAuth";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/format";
import { FadeInSection } from "@/components/animations/FadeInSection";
import type { Address } from "@/lib/api/addresses";
import type { ShippingZone } from "@/lib/api/shipping";
import {
  NIGERIAN_STATES,
  sanitizePhoneInput,
  validateAddressPayload,
} from "@/lib/validation";
import {
  ShoppingBag,
  MapPin,
  Truck,
  ArrowLeft,
  ArrowRight,
  Lock,
  Check,
  Plus,
  Loader2,
  AlertTriangle,
} from "lucide-react";

export function LiveCheckoutForm() {
  const { isAuthenticated, isLoading: authLoading, user } = useRequireAuth("next");
  const { items, getTotalPrice, fetchServerCart } = useCartStore();
  const { showToast } = useToast();

  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [selectedZoneId, setSelectedZoneId] = useState<string>("");
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  // Inline new address form
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addrForm, setAddrForm] = useState({
    fullName: "",
    phoneNumber: "",
    street: "",
    city: "",
    state: "Lagos",
    country: "Nigeria",
    postalCode: "",
    isDefault: true,
  });

  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [savedOrderId, setSavedOrderId] = useState<string | null>(null);
  const [availablePoints, setAvailablePoints] = useState(0);
  const [redeemRewards, setRedeemRewards] = useState(false);
  const [zoneSearch, setZoneSearch] = useState("");

  const cartSignature = items
    .map((i) => `${i.variantId}:${i.quantity}`)
    .sort()
    .join("|");
  const orderStorageKey = `cl_pending_order:${cartSignature}`;

  useEffect(() => {
    setMounted(true);
    fetch("/api/rewards/me", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.points === "number" && data.points > 0) {
          setAvailablePoints(data.points);
        }
      })
      .catch(() => null);
  }, []);

  // Restore saved orderId for the current cart if Payment/initialize previously failed
  useEffect(() => {
    if (!cartSignature || typeof window === "undefined") {
      setSavedOrderId(null);
      return;
    }
    try {
      const raw = sessionStorage.getItem(orderStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          orderId?: string;
          addressId?: string;
          shippingZoneId?: string;
        };
        if (
          parsed.orderId &&
          parsed.addressId === selectedAddressId &&
          parsed.shippingZoneId === selectedZoneId
        ) {
          setSavedOrderId(parsed.orderId);
        } else {
          sessionStorage.removeItem(orderStorageKey);
          setSavedOrderId(null);
        }
      } else {
        setSavedOrderId(null);
      }
    } catch {
      setSavedOrderId(null);
    }
  }, [cartSignature, orderStorageKey, selectedAddressId, selectedZoneId]);

  useEffect(() => {
    if (user) {
      setAddrForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.fullName || "",
        phoneNumber: prev.phoneNumber || user.phone || "",
      }));
    }
  }, [user]);

  const loadCheckoutData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      await fetchServerCart();
      const [addrRes, zonesRes] = await Promise.all([
        fetch("/api/addresses"),
        fetch("/api/shipping/zones"),
      ]);
      const addrData = await addrRes.json();
      const zonesData = await zonesRes.json();

      if (!addrRes.ok) {
        throw new Error(addrData?.error || "Failed to load addresses");
      }
      if (!zonesRes.ok) {
        throw new Error(zonesData?.error || "Failed to load shipping zones");
      }

      const loadedAddresses: Address[] = Array.isArray(addrData.addresses)
        ? addrData.addresses
        : [];
      const loadedZones: ShippingZone[] = Array.isArray(zonesData.zones)
        ? zonesData.zones
        : [];

      setAddresses(loadedAddresses);
      setZones(loadedZones);

      if (loadedAddresses.length > 0) {
        const def = loadedAddresses.find((a) => a.isDefault) || loadedAddresses[0];
        setSelectedAddressId((prev) => prev || def.id);
      } else {
        setShowAddAddress(true);
      }

      if (loadedZones.length > 0) {
        setSelectedZoneId((prev) => prev || loadedZones[0].id);
      }
    } catch (err: unknown) {
      setDataError(
        err instanceof Error ? err.message : "Unable to load checkout details"
      );
    } finally {
      setLoadingData(false);
    }
  }, [fetchServerCart]);

  useEffect(() => {
    if (isAuthenticated) {
      void loadCheckoutData();
    }
  }, [isAuthenticated, loadCheckoutData]);

  const handleSaveInlineAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingAddress) return;
    setCheckoutError(null);
    const validated = validateAddressPayload(addrForm as unknown as Record<string, unknown>);
    if (!validated.ok) {
      setCheckoutError(validated.error);
      showToast("Address Error", validated.error);
      return;
    }

    setSavingAddress(true);
    try {
      const res = await fetch("/api/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.value),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save address");
      }
      showToast("Address Saved", "New delivery address added.");
      setShowAddAddress(false);
      setAddrForm({
        fullName: user?.fullName || "",
        phoneNumber: user?.phone || "",
        street: "",
        city: "",
        state: "",
        country: "Nigeria",
        postalCode: "",
        isDefault: false,
      });
      const refreshRes = await fetch("/api/addresses");
      const refreshData = await refreshRes.json();
      const updatedList: Address[] = Array.isArray(refreshData.addresses)
        ? refreshData.addresses
        : [];
      setAddresses(updatedList);
      if (data.address?.id) {
        setSelectedAddressId(data.address.id);
      } else if (updatedList.length > 0) {
        setSelectedAddressId(updatedList[updatedList.length - 1].id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save address";
      setCheckoutError(msg);
      showToast("Address Error", msg);
    } finally {
      setSavingAddress(false);
    }
  };

  const handlePayNow = async () => {
    if (submittingPayment) return;
    if (!selectedAddressId || !selectedZoneId) {
      setCheckoutError("Please select both a delivery address and a shipping zone.");
      return;
    }

    setSubmittingPayment(true);
    setCheckoutError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          savedOrderId
            ? { orderId: savedOrderId }
            : {
                addressId: selectedAddressId,
                shippingZoneId: selectedZoneId,
                pointsToRedeem: redeemRewards && availablePoints >= 5 ? 5 : 0,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok || !data?.authorizationUrl) {
        if (typeof data?.orderId === "string" && data.orderId) {
          setSavedOrderId(data.orderId);
          try {
            sessionStorage.setItem(
              orderStorageKey,
              JSON.stringify({
                orderId: data.orderId,
                addressId: selectedAddressId,
                shippingZoneId: selectedZoneId,
              })
            );
          } catch {
            // Ignore storage errors
          }
        }
        throw new Error(data?.error || "Unable to initialize payment.");
      }

      window.location.href = data.authorizationUrl;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Checkout failed.";
      setCheckoutError(msg);
      showToast("Checkout Error", msg);
      setSubmittingPayment(false);
    }
  };

  if (authLoading || !mounted || (isAuthenticated && loadingData)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-dark-muted font-medium">Securing checkout session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (items.length === 0) {
    return (
      <FadeInSection className="w-full px-4 sm:px-8 lg:px-16 py-20 text-center">
        <div className="bg-white rounded-2xl p-10 sm:p-14 border border-blush/60 shadow-xs space-y-6 max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-cream-light border border-blush/60 flex items-center justify-center mx-auto text-dark-muted">
            <ShoppingBag className="h-8 w-8 stroke-[1.5]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-dark">
              Your Cart is Empty
            </h1>
            <p className="text-dark-muted text-xs font-light leading-relaxed">
              Your cart is empty. Pick a few pieces you like to get started.
            </p>
          </div>
          <Button
            asChild
            className="w-full rounded-full bg-dark text-cream hover:bg-gold-hover hover:text-cream font-bold text-xs uppercase tracking-wider py-3.5 shadow-sm transition-colors"
          >
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </div>
      </FadeInSection>
    );
  }

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);
  const selectedZone = zones.find((z) => z.id === selectedZoneId);
  const subtotal = getTotalPrice();

  return (
    <FadeInSection className="w-full px-4 sm:px-8 lg:px-16 py-8 sm:py-14">
      <div className="mb-6 space-y-2 text-left">
        <Link
          href="/cart"
          className="inline-flex items-center text-xs font-semibold uppercase tracking-wider text-dark-muted hover:text-gold transition-colors mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5 mr-1" />
          Back to Cart
        </Link>
        <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold block">
          CHECKOUT
        </span>
        <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold text-dark">
          Order Checkout
        </h1>
      </div>

      {/* Step Indicator */}
      <div className="mb-8 max-w-2xl bg-cream/40 p-4 rounded-2xl border border-blush/40">
        <div className="flex items-center justify-between">
          {[
            { num: 1 as const, label: "Confirm Cart" },
            { num: 2 as const, label: "Address & Delivery" },
            { num: 3 as const, label: "Review & Pay" },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className="flex items-center space-x-2 text-left"
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  step === s.num
                    ? "bg-dark text-cream ring-2 ring-gold/40"
                    : step > s.num
                      ? "bg-gold text-cream"
                      : "bg-white text-dark/40 border border-blush/60"
                }`}
              >
                {step > s.num ? <Check className="w-4 h-4 stroke-[3]" /> : s.num}
              </div>
              <span className="hidden sm:inline text-xs font-bold text-dark">
                {s.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {dataError && (
        <div role="alert" className="mb-6 text-xs font-medium text-rose-600 bg-rose-50 p-4 rounded-2xl border border-rose-200">
          {dataError}
        </div>
      )}

      {checkoutError && (
        <div role="alert" className="mb-6 text-xs font-medium text-rose-600 bg-rose-50 p-4 rounded-2xl border border-rose-200">
          {checkoutError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Confirm Cart */}
          {step === 1 && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-6">
              <h2 className="font-heading text-2xl font-bold text-dark">
                Confirm Your Cart
              </h2>
              <div className="divide-y divide-blush/40">
                {items.map((item) => (
                  <div key={item.id} className="py-4 flex items-center space-x-4">
                    <div className="relative w-16 h-16 bg-cream-light rounded-xl overflow-hidden border border-blush/40 flex-shrink-0">
                      {item.image ? (
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-dark-muted">
                          <ShoppingBag className="w-5 h-5 opacity-40" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-heading text-sm font-semibold text-dark truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-dark-muted">
                        {item.color}
                        {item.size ? ` • ${item.size}` : ""} • Qty: {item.quantity}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-dark font-mono">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-4 border-t border-blush/40 flex justify-end">
                <Button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-full px-8 py-3 bg-dark text-cream hover:bg-gold-hover hover:text-cream text-xs font-bold uppercase tracking-wider inline-flex items-center space-x-2"
                >
                  <span>Continue to Delivery</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Address & Shipping Zone */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-5 h-5 text-gold" />
                    <h2 className="font-heading text-xl font-bold text-dark">
                      Delivery Address
                    </h2>
                  </div>
                  <Button
                    type="button"
                    variant="goldOutline"
                    size="sm"
                    onClick={() => setShowAddAddress(!showAddAddress)}
                    className="rounded-full text-xs inline-flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddAddress ? "Close" : "Add New Address"}</span>
                  </Button>
                </div>

                {addresses.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {addresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => setSelectedAddressId(addr.id)}
                        className={`text-left p-4 rounded-2xl border transition-all ${
                          selectedAddressId === addr.id
                            ? "border-gold bg-cream/40 ring-1 ring-gold"
                            : "border-blush/60 hover:border-gold/60"
                        }`}
                      >
                        <p className="font-semibold text-sm text-dark">{addr.fullName}</p>
                        <p className="text-xs text-dark-muted mt-0.5">{addr.phoneNumber}</p>
                        <p className="text-xs text-dark mt-1 leading-relaxed">
                          {addr.street}, {addr.city}, {addr.state}
                        </p>
                      </button>
                    ))}
                  </div>
                )}

                {showAddAddress && (
                  <form
                    onSubmit={handleSaveInlineAddress}
                    className="pt-4 border-t border-blush/40 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        required
                        autoComplete="name"
                        enterKeyHint="next"
                        maxLength={50}
                        placeholder="Full Name"
                        value={addrForm.fullName}
                        onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                        className="rounded-xl text-base sm:text-sm"
                      />
                      <Input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        enterKeyHint="next"
                        maxLength={14}
                        required
                        placeholder="Phone Number"
                        value={addrForm.phoneNumber}
                        onChange={(e) =>
                          setAddrForm({
                            ...addrForm,
                            phoneNumber: sanitizePhoneInput(e.target.value),
                          })
                        }
                        className="rounded-xl text-base sm:text-sm"
                      />
                    </div>
                    <Input
                      required
                      autoComplete="street-address"
                      enterKeyHint="next"
                      minLength={3}
                      maxLength={120}
                      placeholder="Street Address"
                      value={addrForm.street}
                      onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                      className="rounded-xl text-base sm:text-sm"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <Input
                        required
                        autoComplete="address-level2"
                        enterKeyHint="next"
                        minLength={2}
                        maxLength={60}
                        placeholder="City"
                        value={addrForm.city}
                        onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                        className="rounded-xl text-base sm:text-sm"
                      />
                      <select
                        required
                        autoComplete="address-level1"
                        value={addrForm.state}
                        onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                        className="w-full h-11 bg-white border border-blush/60 rounded-xl px-3 text-base sm:text-sm text-dark focus:outline-none focus:border-gold"
                      >
                        {NIGERIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <Input
                        inputMode="numeric"
                        autoComplete="postal-code"
                        enterKeyHint="done"
                        maxLength={10}
                        placeholder="Postal Code"
                        value={addrForm.postalCode}
                        onChange={(e) =>
                          setAddrForm({
                            ...addrForm,
                            postalCode: e.target.value.replace(/\D/g, "").slice(0, 10),
                          })
                        }
                        className="rounded-xl text-base sm:text-sm"
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={savingAddress}
                      className="rounded-full px-6 bg-dark text-cream hover:bg-gold-hover hover:text-cream text-xs font-semibold uppercase tracking-wider"
                    >
                      {savingAddress ? "Saving..." : "Save & Use Address"}
                    </Button>
                  </form>
                )}
              </div>

              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-5">
                <div className="flex items-center space-x-2">
                  <Truck className="w-5 h-5 text-gold" />
                  <h2 className="font-heading text-xl font-bold text-dark">
                    Shipping Zone
                  </h2>
                </div>

                {zones.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center space-x-3 text-xs">
                    <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0" />
                    <div>
                      <p className="font-bold">Delivery isn&apos;t set up yet</p>
                      <p className="text-amber-800/80">
                        No shipping zones are available right now. Payment is blocked until delivery zones are configured.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Input
                      type="search"
                      value={zoneSearch}
                      onChange={(e) => setZoneSearch(e.target.value)}
                      placeholder="Search your delivery location (e.g. Lagos, Berger, Abuja)..."
                      aria-label="Search shipping zone"
                      className="rounded-xl text-base sm:text-sm bg-cream-light/50 border-blush/60 focus:border-gold"
                    />
                    <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                      {zones
                        .filter((zone) =>
                          zone.location
                            .toLowerCase()
                            .includes(zoneSearch.trim().toLowerCase())
                        )
                        .map((zone) => (
                          <button
                            key={zone.id}
                            type="button"
                            onClick={() => setSelectedZoneId(zone.id)}
                            className={`w-full text-left p-4 rounded-2xl border flex items-center justify-between transition-all ${
                              selectedZoneId === zone.id
                                ? "border-gold bg-cream/40 ring-1 ring-gold"
                                : "border-blush/60 hover:border-gold/60"
                            }`}
                          >
                            <div>
                              <p className="font-semibold text-sm text-dark">{zone.location}</p>
                              {zone.estimatedDeliveryTime && (
                                <p className="text-xs text-dark-muted mt-0.5">
                                  Est. {zone.estimatedDeliveryTime}
                                </p>
                              )}
                            </div>
                            <span className="font-mono font-bold text-sm text-dark">
                              {formatPrice(zone.shippingFee)}
                            </span>
                          </button>
                        ))}
                      {zones.filter((zone) =>
                        zone.location
                          .toLowerCase()
                          .includes(zoneSearch.trim().toLowerCase())
                      ).length === 0 && (
                        <p className="text-xs text-dark-muted py-3 text-center">
                          No delivery locations match &ldquo;{zoneSearch}&rdquo;.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-blush/40 flex items-center justify-between">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setStep(1)}
                    className="rounded-full text-xs font-bold uppercase tracking-wider"
                  >
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    Back
                  </Button>
                  <Button
                    type="button"
                    disabled={!selectedAddressId || !selectedZoneId || zones.length === 0}
                    onClick={() => setStep(3)}
                    className="rounded-full px-8 py-3 bg-dark text-cream hover:bg-gold-hover hover:text-cream text-xs font-bold uppercase tracking-wider inline-flex items-center space-x-2 disabled:opacity-50"
                  >
                    <span>Review & Pay</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Review & Pay */}
          {step === 3 && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-6">
              <h2 className="font-heading text-2xl font-bold text-dark">
                Review & Pay
              </h2>

              {selectedAddress && (
                <div className="p-4 rounded-2xl bg-cream/40 border border-blush/40 text-xs space-y-1">
                  <p className="font-bold uppercase tracking-wider text-dark-muted text-[10px]">
                    Delivering To
                  </p>
                  <p className="font-semibold text-dark">{selectedAddress.fullName}</p>
                  <p className="text-dark-muted">
                    {selectedAddress.street}, {selectedAddress.city}, {selectedAddress.state} •{" "}
                    {selectedAddress.phoneNumber}
                  </p>
                </div>
              )}

              {selectedZone && (
                <div className="p-4 rounded-2xl bg-cream/40 border border-blush/40 text-xs flex items-center justify-between">
                  <div>
                    <p className="font-bold uppercase tracking-wider text-dark-muted text-[10px]">
                      Shipping Zone
                    </p>
                    <p className="font-semibold text-dark">{selectedZone.location}</p>
                  </div>
                  <span className="font-mono font-bold text-dark">
                    {formatPrice(selectedZone.shippingFee)}
                  </span>
                </div>
              )}

              {availablePoints >= 5 && (
                <label className="p-4 rounded-2xl bg-cream/60 border border-gold/40 text-xs flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={redeemRewards}
                      onChange={(e) => {
                        setRedeemRewards(e.target.checked);
                        setSavedOrderId(null);
                      }}
                      className="rounded border-blush/60"
                    />
                    <div>
                      <p className="font-bold text-dark">
                        Redeem 5 Loyalty Points (₦1,000 off)
                      </p>
                      <p className="text-dark-muted text-[11px]">
                        You have {availablePoints.toLocaleString()} points available. Applied to products subtotal (excludes delivery fee).
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-700 shrink-0">
                    -₦1,000
                  </span>
                </label>
              )}

              {zones.length === 0 && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
                  Delivery isn&apos;t set up yet. Payment cannot proceed without a shipping zone.
                </div>
              )}

              <div className="pt-4 border-t border-blush/40 flex items-center justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStep(2)}
                  className="rounded-full text-xs font-bold uppercase tracking-wider"
                >
                  <ArrowLeft className="w-4 h-4 mr-1" />
                  Back
                </Button>

                <Button
                  type="button"
                  disabled={
                    submittingPayment ||
                    !selectedAddressId ||
                    !selectedZoneId ||
                    zones.length === 0
                  }
                  onClick={handlePayNow}
                  className="rounded-full px-8 py-3.5 bg-dark text-cream hover:bg-gold-hover hover:text-cream font-bold text-xs uppercase tracking-wider transition-all duration-300 shadow-md inline-flex items-center space-x-2 disabled:opacity-50"
                >
                  {submittingPayment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Redirecting to Paystack...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Pay with Paystack</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-4 lg:sticky lg:top-24">
            <h2 className="font-heading text-xl font-bold text-dark">Order Summary</h2>
            <div className="space-y-2 text-xs border-t border-blush/40 pt-4">
              <div className="flex justify-between text-dark-muted">
                <span>Products Subtotal</span>
                <span className="font-mono font-bold text-dark">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-dark-muted">
                <span>Shipping Fee</span>
                <span className="font-mono font-bold text-dark">
                  {selectedZone ? formatPrice(selectedZone.shippingFee) : "Select a zone"}
                </span>
              </div>
              <p className="text-[11px] text-dark-muted pt-2">
                Final order total is calculated and verified by the server at payment initialization.
              </p>
            </div>
          </div>
        </div>
      </div>
    </FadeInSection>
  );
}
