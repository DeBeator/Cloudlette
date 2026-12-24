"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { Plus, Trash2, UploadCloud } from "lucide-react";

export const dynamic = "force-dynamic";

interface Subscriber {
  email: string;
  name: string;
  createdAt: string | null;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function AdminMarketingPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(true);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [subject, setSubject] = useState("New Arrivals at Cloudlette");
  const [heading, setHeading] = useState("New Arrivals");
  const [textBlocks, setTextBlocks] = useState<string[]>([
    "A few lovely new additions have just landed at Cloudlette. Thoughtfully selected to complement your everyday style.",
  ]);
  const [imageUrl, setImageUrl] = useState("");
  const [ctaLabel, setCtaLabel] = useState("EXPLORE NEW ARRIVALS →");
  const [ctaUrl, setCtaUrl] = useState("https://cloudlette.com.ng/shop?category=new-arrivals");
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

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Image Too Large", "Please choose an image under 5 MB.");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/marketing/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data?.url !== "string") {
        throw new Error(
          typeof data?.error === "string" ? data.error : "Image upload failed."
        );
      }
      setImageUrl(data.url);
      showToast("Image Uploaded", "Cloudinary image added to template.");
    } catch (err) {
      showToast(
        "Upload Failed",
        err instanceof Error ? err.message : "Image upload failed."
      );
    }
  };

  const htmlContent = useMemo(() => {
    const paragraphsHtml = textBlocks
      .filter((t) => t.trim().length > 0)
      .map(
        (t) =>
          `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#4A3F38;">${escapeHtml(
            t
          ).replace(/\n/g, "<br/>")}</p>`
      )
      .join("");

    const imageHtml = imageUrl
      ? `<div style="margin:20px 0;"><img src="${escapeHtml(
          imageUrl
        )}" alt="Cloudlette" style="width:100%;max-height:360px;object-fit:cover;border-radius:16px;display:block;"/></div>`
      : "";

    const ctaHtml =
      ctaLabel.trim() && ctaUrl.trim()
        ? `<div style="margin:24px 0;"><a href="${escapeHtml(
            ctaUrl
          )}" style="display:inline-block;background:#2A211C;color:#FAF6F0;text-decoration:none;padding:14px 28px;border-radius:9999px;font-size:12px;font-weight:700;letter-spacing:0.12em;">${escapeHtml(
            ctaLabel
          )}</a></div>`
        : "";

    return `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#FAF6F0;font-family:Georgia,serif;color:#2A211C;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:24px;padding:32px 24px;text-align:center;border:1px solid #EFE6DD;">
    <div style="font-size:28px;font-weight:700;color:#2A211C;">Cloudlette</div>
    <div style="font-size:11px;letter-spacing:0.2em;color:#6E6259;margin-top:6px;">BAGS · SHOES · TOPS · MORE</div>
    <hr style="border:none;border-top:1px solid #EFE6DD;margin:20px 0;"/>
    ${imageHtml}
    ${
      heading.trim()
        ? `<h1 style="font-size:26px;font-weight:400;margin:16px 0 12px;color:#2A211C;">${escapeHtml(
            heading
          )}</h1>`
        : ""
    }
    <div style="font-family:sans-serif;">${paragraphsHtml}</div>
    ${ctaHtml}
    <hr style="border:none;border-top:1px solid #EFE6DD;margin:24px 0;"/>
    <div style="font-family:sans-serif;font-size:12px;color:#6E6259;">Nationwide Delivery · Secure Payments · Customer Support</div>
    <div style="font-size:16px;font-weight:700;margin-top:14px;color:#2A211C;">With love, Cloudlette</div>
    <div style="font-family:sans-serif;font-size:12px;color:#6E6259;margin-top:8px;">
      <a href="https://www.instagram.com/bycloudlette" style="color:#6E6259;text-decoration:none;">Instagram</a> ·
      <a href="https://www.tiktok.com/@bycloudlette" style="color:#6E6259;text-decoration:none;">TikTok</a> ·
      <a href="https://wa.me/message/23DKTWB4MIAEE1" style="color:#6E6259;text-decoration:none;">WhatsApp</a>
    </div>
  </div>
</body>
</html>`;
  }, [heading, textBlocks, imageUrl, ctaLabel, ctaUrl]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selected.size === 0) {
      showToast("No Recipients", "Select at least one subscriber.");
      return;
    }
    if (!subject.trim()) {
      showToast("Missing Subject", "Enter an email subject.");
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
          htmlContent,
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
          {/* Subscribers */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden">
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

          {/* Template Editor */}
          <form
            onSubmit={handleSend}
            className="lg:col-span-8 bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-5"
          >
            <h2 className="font-heading text-lg text-dark">
              Editable Email Template
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Email Subject
              </label>
              <Input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="bg-white border-blush/60 focus:border-gold rounded-xl py-2.5 px-4 text-base sm:text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Banner / Product Image
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-blush/60 bg-cream-light/60 text-xs font-semibold text-dark cursor-pointer hover:border-gold">
                  <UploadCloud className="h-4 w-4" />
                  Upload Image
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
                <Input
                  type="url"
                  value={imageUrl.startsWith("data:") ? "" : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste image URL..."
                  className="flex-1 min-w-[200px] bg-white border-blush/60 focus:border-gold rounded-xl py-2 px-3 text-base sm:text-xs"
                />
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="text-xs text-red-600 underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Heading
              </label>
              <Input
                type="text"
                value={heading}
                onChange={(e) => setHeading(e.target.value)}
                className="bg-white border-blush/60 focus:border-gold rounded-xl py-2.5 px-4 text-base sm:text-sm"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-dark">
                  Text Boxes (resizable)
                </label>
                <button
                  type="button"
                  onClick={() => setTextBlocks((prev) => [...prev, ""])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-gold-hover underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Text Box
                </button>
              </div>
              {textBlocks.map((block, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <textarea
                    rows={3}
                    value={block}
                    onChange={(e) =>
                      setTextBlocks((prev) =>
                        prev.map((v, i) => (i === idx ? e.target.value : v))
                      )
                    }
                    placeholder="Write paragraph..."
                    className="flex-1 bg-white border border-blush/60 rounded-xl p-3 text-base sm:text-sm text-dark focus:outline-none focus:border-gold resize-y"
                  />
                  {textBlocks.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setTextBlocks((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove text box"
                      className="p-2 text-dark-muted hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                  Button Label
                </label>
                <Input
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  className="bg-white border-blush/60 focus:border-gold rounded-xl py-2 px-3 text-base sm:text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                  Button Link
                </label>
                <Input
                  type="url"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  className="bg-white border-blush/60 focus:border-gold rounded-xl py-2 px-3 text-base sm:text-xs"
                />
              </div>
            </div>

            {/* Live Preview */}
            <div className="space-y-2 pt-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Live Preview
              </span>
              <div className="rounded-3xl bg-cream-light p-6 text-center border border-blush/60 space-y-4">
                <div className="font-heading text-2xl font-bold text-dark">
                  Cloudlette
                </div>
                <div className="text-[10px] tracking-[0.2em] text-dark-muted uppercase">
                  BAGS · SHOES · TOPS · MORE
                </div>
                <hr className="border-blush/50" />
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="w-full max-h-64 object-cover rounded-2xl"
                  />
                ) : (
                  <div className="rounded-2xl bg-cream-dark/40 border border-blush/50 py-10 text-xs text-dark-muted">
                    Product image goes here
                  </div>
                )}
                {heading && (
                  <h3 className="font-heading text-2xl text-dark">{heading}</h3>
                )}
                <div className="space-y-2 text-sm text-dark-muted max-w-md mx-auto">
                  {textBlocks.map(
                    (t, i) => t.trim() && <p key={i}>{t}</p>
                  )}
                </div>
                {ctaLabel && (
                  <div>
                    <span className="inline-block rounded-full bg-dark text-cream px-6 py-3 text-xs font-bold tracking-wider">
                      {ctaLabel}
                    </span>
                  </div>
                )}
                <hr className="border-blush/50" />
                <div className="text-[11px] text-dark-muted">
                  Nationwide Delivery · Secure Payments · Customer Support
                </div>
                <div className="font-heading text-base font-bold text-dark">
                  With love, Cloudlette
                </div>
                <div className="text-[11px] text-dark-muted">
                  Instagram · TikTok · WhatsApp
                </div>
              </div>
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
