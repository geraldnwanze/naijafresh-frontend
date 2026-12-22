"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { apiFetch, ApiError } from "@/lib/api";
import { cn, formatNaira } from "@/lib/format";
import type { ContributionPlan, Product } from "@/lib/types";

/**
 * "Pay in installments" for a food pack: pick how many months, see what each
 * costs, and start a savings plan. Hidden unless the pack offers installments.
 */
export function InstallmentPlanPicker({ product }: { product: Product }) {
  const options = product.installment_options ?? [];
  const { user, token } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [months, setMonths] = useState<number | null>(options[0]?.months ?? null);
  const [starting, setStarting] = useState(false);

  if (options.length === 0) return null;

  const chosen = options.find((o) => o.months === months) ?? null;

  async function start() {
    if (!chosen) return;
    if (!user || !token) {
      router.push(`/login?next=${encodeURIComponent(`/products/${product.slug}`)}`);
      return;
    }

    setStarting(true);
    try {
      const res = await apiFetch<{ data: ContributionPlan }>("/contribution-plans", {
        method: "POST",
        token,
        body: { product_id: product.id, months: chosen.months },
      });
      router.push(`/savings/${res.data.reference}`);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Could not start the plan. Please try again.", "error");
      setStarting(false);
    }
  }

  return (
    <div id="installments" className="mt-4 scroll-mt-24 rounded-card border border-brand-200 bg-brand-50 p-5" data-testid="installment-picker">
      <h2 className="text-base font-bold text-brand-800">Pay in installments</h2>
      <p className="mt-1 text-sm text-ink-soft">
        Spread the cost over a few months. We deliver once the last installment is paid.
      </p>

      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Number of months">
        {options.map((option) => (
          <button
            key={option.months}
            type="button"
            role="radio"
            aria-checked={option.months === months}
            onClick={() => setMonths(option.months)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm font-medium transition",
              option.months === months
                ? "border-brand-700 bg-brand-700 text-white"
                : "border-black/15 bg-white text-ink-soft hover:border-brand-400",
            )}
          >
            {option.months} months
          </button>
        ))}
      </div>

      {chosen && (
        <p className="mt-3 text-sm text-ink">
          <span className="text-xl font-extrabold text-brand-800">{formatNaira(chosen.monthly_kobo)}</span> a month for{" "}
          {chosen.months} months
          <span className="block text-xs text-ink-soft">
            {chosen.total} in total, delivery included. First installment{" "}
            {formatNaira(chosen.first_kobo)} due today.
          </span>
        </p>
      )}

      <Button className="mt-4" fullWidth variant="outline" onClick={start} disabled={starting || !product.in_stock}>
        {starting ? "Starting…" : "Start a savings plan"}
      </Button>
    </div>
  );
}
