"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void error;
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-10 border border-blush/60 shadow-sm text-center space-y-5">
        <AlertTriangle className="h-10 w-10 text-gold mx-auto" />
        <h1 className="font-heading text-2xl sm:text-3xl font-normal text-dark">
          Something went wrong
        </h1>
        <p className="text-xs sm:text-sm text-dark-muted font-light leading-relaxed">
          We&apos;re having trouble loading this. Please try again.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button
            type="button"
            onClick={reset}
            className="w-full sm:w-auto rounded-full px-6"
          >
            Try Again
          </Button>
          <Button
            asChild
            variant="goldOutline"
            className="w-full sm:w-auto rounded-full px-6"
          >
            <Link href="/shop">Back to Shop</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
