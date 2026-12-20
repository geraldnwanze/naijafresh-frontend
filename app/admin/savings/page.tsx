"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/field";
import { ErrorState, EmptyState } from "@/components/ui/states";
import { TableSkeleton } from "@/components/ui/skeletons";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { ContributionPlan, Paginated } from "@/lib/types";

const FILTERS = [
  { value: "", label: "All plans" },
  { value: "overdue", label: "Overdue" },
  { value: "active", label: "Paying" },
  { value: "paid_up", label: "Paid up, awaiting delivery" },
  { value: "ordered", label: "Ordered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refund_due", label: "Refund due" },
];

export default function AdminSavingsPage() {
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const path = useMemo(() => {
    const p = new URLSearchParams({ per_page: "50" });
    if (filter === "overdue") p.set("overdue", "1");
    else if (filter === "refund_due") p.set("refund_due", "1");
    else if (filter) p.set("status", filter);
    if (debounced) p.set("search", debounced);
    return `/admin/contribution-plans?${p.toString()}`;
  }, [filter, debounced]);

  const { data, loading, error } = useApi<Paginated<ContributionPlan>>(path);

  return (
    <div>
      <h1 className="text-2xl font-bold text-brand-800">Savings plans</h1>
      <p className="text-sm text-ink-soft">Customers paying for a food pack month by month.</p>

      <div className="mt-4 flex flex-wrap gap-3">
        <Input
          placeholder="Search reference, pack, customer…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select aria-label="Filter plans" value={filter} onChange={(e) => setFilter(e.target.value)} className="max-w-[240px]">
          {FILTERS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </Select>
      </div>

      <div className="mt-4">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error} />
        ) : !data || data.data.length === 0 ? (
          <EmptyState title="No plans match" description="Try clearing the filters." />
        ) : (
          <div className="overflow-x-auto rounded-card border border-black/5 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-cream-100 text-left text-xs uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="px-4 py-2">Plan</th>
                  <th className="px-4 py-2">Customer</th>
                  <th className="px-4 py-2">Started</th>
                  <th className="px-4 py-2">Progress</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2 text-right">Paid / total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {data.data.map((plan) => (
                  <tr key={plan.reference} className="hover:bg-cream-50">
                    <td className="px-4 py-2">
                      <Link href={`/admin/savings/${plan.reference}`} className="font-semibold text-brand-700 hover:underline">
                        {plan.reference}
                      </Link>
                      <span className="block text-xs text-ink-soft">{plan.product.name}</span>
                    </td>
                    <td className="px-4 py-2">
                      {plan.customer?.name}
                      <span className="block text-xs text-ink-soft">{plan.customer?.email}</span>
                    </td>
                    <td className="px-4 py-2 text-ink-soft">{formatDate(plan.created_at)}</td>
                    <td className="px-4 py-2">{plan.installments_paid} of {plan.months}</td>
                    <td className="px-4 py-2">
                      <Badge tone={plan.status}>{plan.status_label}</Badge>
                      {plan.has_overdue && <Badge tone="overdue" className="ml-1">Overdue</Badge>}
                      {plan.refund_due_kobo > 0 && <Badge tone="overdue" className="ml-1">Refund due</Badge>}
                      {plan.fulfilment_issue && <Badge tone="active" className="ml-1">Pack short</Badge>}
                    </td>
                    <td className="px-4 py-2 text-right font-semibold">{plan.paid} / {plan.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
