"use client";

import { useState, useEffect } from "react";
import { useRequireAuth } from "@/lib/withAuth";
import { useAuthStore } from "@/store/useAuthStore";
import { useToast } from "@/components/ui/toast";
import { AccountSidebar } from "@/components/account/AccountSidebar";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const dynamic = "force-dynamic";

export default function AccountPage() {
  useRequireAuth();

  const { user } = useAuthStore();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [rewardsLoading, setRewardsLoading] = useState(true);
  const [rewardsError, setRewardsError] = useState<string | null>(null);
  const [rewards, setRewards] = useState<{
    points: number;
    cashValue: number | null;
    tier: string | null;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setRewardsLoading(true);
    setRewardsError(null);

    fetch("/api/rewards/me", { credentials: "include" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            typeof data?.message === "string"
              ? data.message
              : "Unable to load loyalty points."
          );
        }
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        setRewards({
          points: typeof data?.points === "number" ? data.points : 0,
          cashValue: typeof data?.cashValue === "number" ? data.cashValue : null,
          tier: typeof data?.tier === "string" ? data.tier : null,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setRewardsError(
          err instanceof Error ? err.message : "Unable to load loyalty points."
        );
      })
      .finally(() => {
        if (!cancelled) setRewardsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSaveChanges = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: wire PATCH /api/users/me when backend is live
    showToast("Profile Update Coming Soon", "Backend profile management will be available shortly.");
  };

  return (
    <FadeInSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Sidebar */}
        <div className="md:col-span-4 lg:col-span-3">
          <AccountSidebar />
        </div>

        {/* Right Main Content */}
        <div className="md:col-span-8 lg:col-span-9 space-y-6">
          {/* Page Heading */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
              ACCOUNT SETTINGS
            </span>
            <div className="relative inline-block">
              <h1 className="font-heading text-3xl sm:text-4xl font-normal text-dark pb-2">
                Account Details
              </h1>
              <span className="absolute bottom-0 left-0 w-16 h-0.5 bg-gold rounded-full" />
            </div>
          </div>

          {/* Loyalty Points */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs max-w-xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold-hover block">
                  LOYALTY REWARDS
                </span>
                <h2 className="font-heading text-2xl text-dark mt-1">
                  Your Points
                </h2>
              </div>
              {rewards?.tier && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-cream text-dark border border-blush/60">
                  {rewards.tier}
                </span>
              )}
            </div>

            {rewardsLoading ? (
              <div className="mt-4 h-10 w-36 rounded-xl bg-cream/70 animate-pulse" />
            ) : rewardsError ? (
              <p className="mt-3 text-sm text-dark-muted">{rewardsError}</p>
            ) : (
              <div className="mt-4 flex items-baseline gap-3">
                <span className="font-heading text-3xl sm:text-4xl text-dark">
                  {(rewards?.points ?? 0).toLocaleString()}
                </span>
                <span className="text-sm text-dark-muted">pts</span>
                {rewards?.cashValue !== null && rewards?.cashValue !== undefined && (
                  <span className="text-sm text-dark-muted ml-2">
                    (₦{rewards.cashValue.toLocaleString()})
                  </span>
                )}
              </div>
            )}

            <p className="mt-3 text-xs text-dark-muted leading-relaxed">
              Earn points every time you shop and enjoy a discount on future
              purchases.
            </p>

            <div className="mt-5 pt-5 border-t border-blush/50 space-y-4">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-dark block">
                HOW IT WORKS
              </span>
              <ul className="space-y-3 text-xs text-dark-muted leading-relaxed">
                <li>
                  Earn 1 point for every <strong className="text-dark">₦20,000</strong> spent, up to 5 points per order.
                </li>
                <li>
                  Accumulate 5 points to get <strong className="text-dark">₦1,000</strong> off your next purchase.
                </li>
                <li>
                  When redeemed, 5 points will be deducted automatically, and any remaining points will stay in your account.
                </li>
              </ul>

              <div className="rounded-2xl bg-cream-light/70 border border-blush/50 p-4 space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-dark block">
                  POINTS GUIDE
                </span>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-blush/50 text-[10px] font-bold uppercase tracking-wider text-dark-muted">
                      <th className="pb-2">Amount Spent</th>
                      <th className="pb-2">Points Earned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blush/30 text-dark">
                    <tr>
                      <td className="py-2 font-medium">₦20,000</td>
                      <td className="py-2 text-dark-muted">1 point</td>
                    </tr>
                    <tr>
                      <td className="py-2 font-medium">₦40,000</td>
                      <td className="py-2 text-dark-muted">2 points</td>
                    </tr>
                    <tr>
                      <td className="py-2 font-medium">₦60,000</td>
                      <td className="py-2 text-dark-muted">3 points</td>
                    </tr>
                    <tr>
                      <td className="py-2 font-medium">₦80,000</td>
                      <td className="py-2 text-dark-muted">4 points</td>
                    </tr>
                    <tr>
                      <td className="py-2 font-medium">₦100,000 and above</td>
                      <td className="py-2 text-dark-muted">5 points (maximum per order)</td>
                    </tr>
                  </tbody>
                </table>
                <p className="text-[11px] italic text-dark-muted pt-1">
                  Please note: Reward points cannot be used to pay for delivery fees.
                </p>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs max-w-xl">
            <form onSubmit={handleSaveChanges} className="space-y-5">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                  Full Name
                </label>
                <Input
                  type="text"
                  required
                  placeholder="e.g. Amara Okafor"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="bg-white border-blush/60 focus:border-gold rounded-xl py-3 px-4 text-sm"
                />
              </div>

              {/* Email (Read-only greyed out) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                    Email Address
                  </label>
                  <span className="text-[10px] text-dark-muted/60 uppercase font-semibold">
                    Read-only
                  </span>
                </div>
                <Input
                  type="email"
                  disabled
                  readOnly
                  value={email}
                  className="bg-cream-light/80 text-dark-muted border-blush/40 rounded-xl py-3 px-4 text-sm cursor-not-allowed opacity-75"
                />
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                  Phone Number
                </label>
                <Input
                  type="tel"
                  placeholder="e.g. 08012345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="bg-white border-blush/60 focus:border-gold rounded-xl py-3 px-4 text-sm"
                />
              </div>

              {/* Submit Button */}
              {/* TODO: wire PATCH /api/users/me when backend is live */}
              <div className="pt-2">
                <Button
                  type="submit"
                  className="rounded-full bg-gold hover:bg-gold-hover text-cream font-semibold text-xs uppercase tracking-wider px-8 py-3.5 shadow-md transition-all duration-300"
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </FadeInSection>
  );
}
