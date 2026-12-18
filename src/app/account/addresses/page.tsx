"use client";

import { useCallback, useEffect, useState } from "react";
import { AccountSidebar } from "@/components/account/AccountSidebar";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useRequireAuth } from "@/lib/withAuth";
import type { Address } from "@/lib/api/addresses";
import {
  NIGERIAN_STATES,
  sanitizePhoneInput,
  validateAddressPayload,
} from "@/lib/validation";
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Star,
  Loader2,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface AddressFormState {
  fullName: string;
  phoneNumber: string;
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  isDefault: boolean;
}

const EMPTY_FORM: AddressFormState = {
  fullName: "",
  phoneNumber: "",
  street: "",
  city: "",
  state: "Lagos",
  country: "Nigeria",
  postalCode: "",
  isDefault: false,
};

export default function AddressesPage() {
  const { isAuthenticated, isLoading: authLoading } = useRequireAuth();
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressFormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/addresses");
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load addresses");
      }
      setAddresses(Array.isArray(data.addresses) ? data.addresses : []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load addresses";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      void loadAddresses();
    }
  }, [isAuthenticated, loadAddresses]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, isDefault: addresses.length === 0 });
    setShowForm(true);
    setError(null);
  };

  const openEditForm = (addr: Address) => {
    setEditingId(addr.id);
    setForm({
      fullName: addr.fullName,
      phoneNumber: addr.phoneNumber,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      country: addr.country || "Nigeria",
      postalCode: addr.postalCode,
      isDefault: addr.isDefault,
    });
    setShowForm(true);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    const validated = validateAddressPayload(form as unknown as Record<string, unknown>);
    if (!validated.ok) {
      setError(validated.error);
      showToast("Validation Error", validated.error);
      return;
    }

    setSaving(true);
    try {
      const url = editingId ? `/api/addresses/${editingId}` : "/api/addresses";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.value),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save address");
      }
      showToast(
        editingId ? "Address Updated" : "Address Added",
        "Your shipping address has been saved."
      );
      setShowForm(false);
      setEditingId(null);
      await loadAddresses();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save address";
      setError(msg);
      showToast("Address Error", msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/addresses/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete address");
      }
      showToast("Address Removed", "Shipping address deleted.");
      await loadAddresses();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete address";
      showToast("Delete Failed", msg);
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      const res = await fetch(`/api/addresses/${id}/set-default`, {
        method: "PATCH",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update default address");
      }
      showToast("Default Updated", "Default shipping address updated.");
      await loadAddresses();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update default";
      showToast("Update Failed", msg);
    }
  };

  return (
    <FadeInSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="md:col-span-4 lg:col-span-3">
          <AccountSidebar />
        </div>

        <div className="md:col-span-8 lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-blush/40 pb-4">
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
                SAVED LOCATIONS
              </span>
              <div className="relative inline-block">
                <h1 className="font-heading text-3xl sm:text-4xl font-normal text-dark pb-2">
                  Shipping Addresses
                </h1>
                <span className="absolute bottom-0 left-0 w-16 h-0.5 bg-gold rounded-full" />
              </div>
            </div>

            <Button
              type="button"
              onClick={openCreateForm}
              className="rounded-full px-5 py-2.5 bg-dark text-cream hover:bg-gold-hover hover:text-cream text-xs font-semibold uppercase tracking-wider inline-flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add Address</span>
            </Button>
          </div>

          <div className="space-y-6">
              {error && (
                <div role="alert" className="text-xs font-medium text-rose-600 bg-rose-50 p-3.5 rounded-xl border border-rose-200">
                  {error}
                </div>
              )}

              {showForm && (
                <form
                  onSubmit={handleSubmit}
                  className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-4"
                >
                  <h2 className="font-heading text-xl font-bold text-dark">
                    {editingId ? "Edit Shipping Address" : "New Shipping Address"}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                        Full Name
                      </label>
                      <Input
                        required
                        autoComplete="name"
                        enterKeyHint="next"
                        maxLength={50}
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        placeholder="Amara Okafor"
                        className="rounded-xl text-base sm:text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                        Phone Number
                      </label>
                      <Input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        enterKeyHint="next"
                        maxLength={14}
                        required
                        value={form.phoneNumber}
                        onChange={(e) =>
                          setForm({ ...form, phoneNumber: sanitizePhoneInput(e.target.value) })
                        }
                        placeholder="08012345678"
                        className="rounded-xl text-base sm:text-sm"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                      Street Address
                    </label>
                    <Input
                      required
                      autoComplete="street-address"
                      enterKeyHint="next"
                      minLength={3}
                      maxLength={120}
                      value={form.street}
                      onChange={(e) => setForm({ ...form, street: e.target.value })}
                      placeholder="14 Admiralty Way, Lekki Phase 1"
                      className="rounded-xl text-base sm:text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                        City
                      </label>
                      <Input
                        required
                        autoComplete="address-level2"
                        enterKeyHint="next"
                        minLength={2}
                        maxLength={60}
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        placeholder="Lagos"
                        className="rounded-xl text-base sm:text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                        State
                      </label>
                      <select
                        required
                        autoComplete="address-level1"
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                        className="w-full h-11 bg-white border border-blush/60 rounded-xl px-3 text-base sm:text-sm text-dark focus:outline-none focus:border-gold"
                      >
                        {NIGERIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                        Country
                      </label>
                      <Input
                        required
                        autoComplete="country-name"
                        enterKeyHint="next"
                        maxLength={60}
                        value={form.country}
                        onChange={(e) => setForm({ ...form, country: e.target.value })}
                        placeholder="Nigeria"
                        className="rounded-xl text-base sm:text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                        Postal Code
                      </label>
                      <Input
                        inputMode="numeric"
                        autoComplete="postal-code"
                        enterKeyHint="done"
                        maxLength={10}
                        value={form.postalCode}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            postalCode: e.target.value.replace(/\D/g, "").slice(0, 10),
                          })
                        }
                        placeholder="105102"
                        className="rounded-xl text-base sm:text-sm"
                      />
                    </div>
                  </div>
                  <label className="inline-flex items-center space-x-2 text-xs font-medium text-dark cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isDefault}
                      onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                      className="rounded border-blush"
                    />
                    <span>Set as default shipping address</span>
                  </label>

                  <div className="flex items-center justify-end space-x-3 pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setShowForm(false);
                        setEditingId(null);
                      }}
                      className="rounded-full text-xs uppercase tracking-wider"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={saving}
                      className="rounded-full px-6 bg-dark text-cream hover:bg-gold-hover hover:text-cream text-xs font-semibold uppercase tracking-wider"
                    >
                      {saving ? (
                        <span className="inline-flex items-center space-x-2">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving...</span>
                        </span>
                      ) : editingId ? (
                        "Update Address"
                      ) : (
                        "Save Address"
                      )}
                    </Button>
                  </div>
                </form>
              )}

              {authLoading || loading ? (
                <div className="bg-white rounded-3xl p-8 border border-blush/60 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-gold" />
                </div>
              ) : addresses.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 sm:p-12 border border-blush/60 text-center space-y-4 shadow-xs">
                  <div className="w-14 h-14 rounded-full bg-cream mx-auto flex items-center justify-center text-gold border border-gold/20">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <h2 className="font-heading text-2xl font-bold text-dark">
                    No Saved Addresses
                  </h2>
                  <p className="text-xs sm:text-sm text-dark-muted font-light">
                    Add your delivery address to speed up checkout.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-heading text-lg font-bold text-dark">
                            {addr.fullName}
                          </h3>
                          {addr.isDefault && (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-gold/15 text-gold-hover text-[10px] font-bold uppercase tracking-wider border border-gold/30">
                              <Star className="w-3 h-3 fill-current" />
                              <span>Default</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-dark-muted">{addr.phoneNumber}</p>
                        <p className="text-xs text-dark leading-relaxed">
                          {addr.street}
                          <br />
                          {addr.city}, {addr.state} {addr.postalCode}
                          <br />
                          {addr.country}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-blush/40">
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleSetDefault(addr.id)}
                            className="text-xs font-semibold text-gold-hover hover:underline mr-auto"
                          >
                            Set Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditForm(addr)}
                          className="inline-flex items-center space-x-1 text-xs font-semibold text-dark-muted hover:text-dark px-2 py-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(addr.id)}
                          className="inline-flex items-center space-x-1 text-xs font-semibold text-rose-600 hover:text-rose-700 px-2 py-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
        </div>
      </div>
    </FadeInSection>
  );
}
