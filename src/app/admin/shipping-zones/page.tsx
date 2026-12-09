"use client";

import { useCallback, useEffect, useState } from "react";
import { USE_MOCK } from "@/api/config";
import { formatPrice } from "@/lib/format";
import { useToast } from "@/components/ui/toast";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Edit2, Trash2, Loader2, Truck } from "lucide-react";

export const dynamic = "force-dynamic";

interface AdminShippingZone {
  id: string;
  location: string;
  shippingFee: number;
  estimatedDeliveryTime: string;
}

export default function AdminShippingZonesPage() {
  const { showToast } = useToast();

  const [zones, setZones] = useState<AdminShippingZone[]>([]);
  const [loading, setLoading] = useState(!USE_MOCK);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [location, setLocation] = useState("");
  const [shippingFee, setShippingFee] = useState("");
  const [estimatedDeliveryTime, setEstimatedDeliveryTime] = useState("");

  const loadZones = useCallback(async () => {
    if (USE_MOCK) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/shipping-zones");
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load shipping zones");
      }
      setZones(Array.isArray(data.data) ? data.data : []);
    } catch (err: unknown) {
      showToast(
        "Load Failed",
        err instanceof Error ? err.message : "Unable to load shipping zones"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadZones();
  }, [loadZones]);

  const openCreate = () => {
    setEditingId(null);
    setLocation("");
    setShippingFee("");
    setEstimatedDeliveryTime("");
    setShowForm(true);
  };

  const openEdit = (zone: AdminShippingZone) => {
    setEditingId(zone.id);
    setLocation(zone.location);
    setShippingFee(String(zone.shippingFee));
    setEstimatedDeliveryTime(zone.estimatedDeliveryTime || "");
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId
        ? `/api/admin/shipping-zones/${editingId}`
        : "/api/admin/shipping-zones";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location,
          shippingFee: Number(shippingFee),
          estimatedDeliveryTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save shipping zone");
      }

      showToast(
        editingId ? "Zone Updated" : "Zone Created",
        `Shipping zone "${location}" saved.`
      );
      setShowForm(false);
      setEditingId(null);
      await loadZones();
    } catch (err: unknown) {
      showToast(
        "Save Failed",
        err instanceof Error ? err.message : "Unable to save shipping zone"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (zone: AdminShippingZone) => {
    try {
      const res = await fetch(`/api/admin/shipping-zones/${zone.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete shipping zone");
      }
      showToast("Zone Deleted", `"${zone.location}" removed.`);
      await loadZones();
    } catch (err: unknown) {
      showToast(
        "Delete Failed",
        err instanceof Error ? err.message : "Unable to delete shipping zone"
      );
    }
  };

  if (USE_MOCK) {
    return (
      <FadeInSection className="space-y-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
            DELIVERY SETTINGS
          </span>
          <h1 className="font-heading text-3xl font-normal text-dark">
            Shipping Zones
          </h1>
        </div>
        <div className="bg-white rounded-3xl p-8 border border-blush/60 text-xs text-dark-muted">
          Shipping zone management is active in live mode (`NEXT_PUBLIC_API_MODE=live`).
        </div>
      </FadeInSection>
    );
  }

  return (
    <FadeInSection className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
            DELIVERY SETTINGS
          </span>
          <h1 className="font-heading text-3xl font-normal text-dark">
            Shipping Zones
          </h1>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="rounded-full bg-gold hover:bg-gold-hover text-dark font-semibold text-xs uppercase tracking-wider px-6 py-3 shadow-md self-start sm:self-auto inline-flex items-center space-x-2"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Add Shipping Zone</span>
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-4"
        >
          <h2 className="font-heading text-xl font-bold text-dark">
            {editingId ? "Edit Shipping Zone" : "New Shipping Zone"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Location
              </label>
              <Input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Lagos Island"
                className="rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Shipping Fee (NGN)
              </label>
              <Input
                required
                type="number"
                min="0"
                step="100"
                value={shippingFee}
                onChange={(e) => setShippingFee(e.target.value)}
                placeholder="3500"
                className="rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Estimated Delivery Time
              </label>
              <Input
                required
                value={estimatedDeliveryTime}
                onChange={(e) => setEstimatedDeliveryTime(e.target.value)}
                placeholder="1-2 business days"
                className="rounded-xl"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-2">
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
              className="rounded-full px-6 bg-dark text-cream hover:bg-gold hover:text-dark text-xs font-semibold uppercase tracking-wider"
            >
              {saving ? "Saving..." : editingId ? "Update Zone" : "Create Zone"}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl p-10 border border-blush/60 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-gold" />
        </div>
      ) : zones.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-blush/60 text-center space-y-3">
          <Truck className="w-10 h-10 text-gold mx-auto opacity-60" />
          <h2 className="font-heading text-xl font-bold text-dark">
            No Shipping Zones Configured
          </h2>
          <p className="text-xs text-dark-muted">
            Add a shipping zone so customers can select delivery at checkout.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-blush/40 bg-cream/30 text-[11px] font-bold uppercase tracking-wider text-dark-muted">
                <th className="py-3.5 px-6">Location</th>
                <th className="py-3.5 px-6">Fee</th>
                <th className="py-3.5 px-6">Estimated Delivery</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blush/30 text-xs">
              {zones.map((zone) => (
                <tr key={zone.id} className="hover:bg-cream/20">
                  <td className="py-4 px-6 font-semibold text-dark">{zone.location}</td>
                  <td className="py-4 px-6 font-mono font-bold text-dark">
                    {formatPrice(zone.shippingFee)}
                  </td>
                  <td className="py-4 px-6 text-dark-muted">
                    {zone.estimatedDeliveryTime || "—"}
                  </td>
                  <td className="py-4 px-6 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEdit(zone)}
                      className="inline-flex items-center space-x-1 text-dark-muted hover:text-dark px-2 py-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(zone)}
                      className="inline-flex items-center space-x-1 text-rose-600 hover:text-rose-700 px-2 py-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </FadeInSection>
  );
}
