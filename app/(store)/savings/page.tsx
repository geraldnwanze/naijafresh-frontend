import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { getToken, requireUser } from "@/lib/session";
import type { ContributionPlan } from "@/lib/types";

export const metadata: Metadata = { title: "My savings plans" };

export default async function SavingsPlansPage() {
  await requireUser({ returnTo: "/savings" });
  const token = await getToken();
  const { data: plans } = await apiFetch<{ data: ContributionPlan[] }>("/contribution-plans", { token });

  return (
    <div className="container-page py-8">
      <h1 className="mb-1 text-2xl font-bold text-brand-800">My savings plans</h1>
      <p className="mb-6 text-sm text-ink-soft">Food packs you are paying for month by month.</p>

      {plans.length === 0 ? (
        <EmptyState
          title="No savings plans yet"
          description="Pick a food pack and choose “Pay in installments” to spread the cost over a few months."
          action={{ href: "/products?type=food_pack", label: "Browse food packs" }}
        />
      ) : (
        <ul className="space-y-3">
          {plans.map((plan) => (
            <li key={plan.reference}>
              <Link
                href={`/savings/${plan.reference}`}
                className="flex flex-wrap items-center gap-3 rounded-card border border-black/5 bg-white p-4 transition hover:shadow-md"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{plan.product.name}</p>
                  <p className="text-xs text-ink-soft">
                    {plan.reference} · started {formatDate(plan.created_at)} · {plan.installments_paid} of {plan.months}{" "}
                    paid
                  </p>
                </div>
                {plan.has_overdue && <Badge tone="overdue">Overdue</Badge>}
                <Badge tone={plan.status}>{plan.status_label}</Badge>
                <span className="font-bold text-brand-800">
                  {plan.paid} / {plan.total}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
