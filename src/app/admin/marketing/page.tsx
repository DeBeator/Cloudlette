"use client";

import { useCallback, useEffect, useState } from "react";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export const dynamic = "force-dynamic";

interface Subscriber {
  email: string;
  name: string;
  createdAt: string | null;
}

export default function AdminMarketingPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(true);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const loadSubscribers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/marketing/subscribers", {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Unable to load subscribers."
        );
      }
      if (data?.connected === false) {
        setConnected(false);
        setInfoMessage(data?.message || "Brevo isn't connected yet.");
        setSubscribers([]);
        return;
      }
      setConnected(true);
      const list = Array.isArray(data?.subscribers)
        ? (data.subscribers as Subscriber[])
        : [];
      setSubscribers(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load subscribers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscribers();
  }, [loadSubscribers]);

  const toggleAll = () => {
    if (selected.size === subscribers.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(subscribers.map((s) => s.email)));
    }
  };

  const toggleOne = (email: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email);
      else next.add(email);
      return next;
    });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selected.size === 0) {
      showToast("No Recipients", "Select at least one subscriber.");
      return;
    }
    if (!subject.trim() || !body.trim()) {
      showToast("Missing Fields", "Enter both a subject and a message.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/admin/marketing/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          emails: Array.from(selected),
          subject: subject.trim(),
          body: body.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string" ? data.error : "Failed to send email."
        );
      }
      showToast(
        "Email Sent",
        `Sent to ${data?.sentCount ?? selected.size} subscriber(s).`
      );
      setSubject("");
      setBody("");
    } catch (err) {
      showToast(
        "Send Failed",
        err instanceof Error ? err.message : "Failed to send email."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <FadeInSection className="space-y-6 pt-2 sm:pt-0">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
          CUSTOMER MAILING
        </span>
        <h1 className="font-heading text-3xl font-normal text-dark">
          Email Marketing
        </h1>
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 h-48 animate-pulse" />
      ) : error ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 space-y-3">
          <p className="text-sm text-dark-muted">{error}</p>
          <button
            type="button"
            onClick={loadSubscribers}
            className="text-xs font-semibold uppercase tracking-wider text-gold-hover underline"
          >
            Try again
          </button>
        </div>
      ) : !connected ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60">
          <p className="text-sm text-dark-muted">{infoMessage}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-blush/50 flex items-center justify-between">
              <h2 className="font-heading text-lg text-dark">
                Subscribers ({subscribers.length})
              </h2>
              {subscribers.length > 0 && (
                <button
                  type="button"
                  onClick={toggleAll}
                  className="text-xs font-semibold text-gold-hover underline"
                >
                  {selected.size === subscribers.length
                    ? "Deselect All"
                    : "Select All"}
                </button>
              )}
            </div>

            {subscribers.length === 0 ? (
              <div className="p-6 text-sm text-dark-muted">
                No subscribers yet.
              </div>
            ) : (
              <ul className="divide-y divide-blush/30 max-h-96 overflow-y-auto">
                {subscribers.map((sub) => (
                  <li key={sub.email}>
                    <label className="flex items-center gap-3 px-5 py-3 cursor-pointer hover:bg-cream-light/40">
                      <input
                        type="checkbox"
                        checked={selected.has(sub.email)}
                        onChange={() => toggleOne(sub.email)}
                        className="rounded border-blush/60"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-dark truncate">
                          {sub.email}
                        </div>
                        {sub.name && (
                          <div className="text-xs text-dark-muted truncate">
                            {sub.name}
                          </div>
                        )}
                      </div>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="lg:col-span-7 bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-4"
          >
            <h2 className="font-heading text-lg text-dark">Compose Email</h2>

            <div className="space-y-1.5">
              <label
                htmlFor="marketing-subject"
                className="text-xs font-semibold uppercase tracking-wider text-dark block"
              >
                Subject
              </label>
              <Input
                id="marketing-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="New arrivals at Cloudlette"
                className="bg-white border-blush/60 focus:border-gold rounded-xl py-3 px-4 text-base sm:text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="marketing-body"
                className="text-xs font-semibold uppercase tracking-wider text-dark block"
              >
                Message
              </label>
              <textarea
                id="marketing-body"
                rows={7}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your email message here..."
                className="w-full bg-white border border-blush/60 rounded-xl p-4 text-base sm:text-sm text-dark focus:outline-none focus:border-gold resize-y"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-dark-muted">
                {selected.size} recipient(s) selected
              </span>
              <Button
                type="submit"
                disabled={sending || selected.size === 0}
                className="rounded-full px-6"
              >
                {sending ? "Sending..." : "Send Email"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </FadeInSection>
  );
}
