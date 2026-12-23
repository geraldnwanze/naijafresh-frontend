"use client";

import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/field";
import { TableSkeleton } from "@/components/ui/skeletons";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { formatDate } from "@/lib/format";
import type { OrderIssue, Paginated } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const FILTERS = [
  { value: "open", label: "Waiting for us" },
  { value: "", label: "All reports" },
  { value: "refunded", label: "Refunded" },
  { value: "replaced", label: "Replaced" },
  { value: "rejected", label: "Declined" },
];

export default function AdminIssuesPage() {
  const [status, setStatus] = useState("open");
  const { data, loading, error } = useApi<Paginated<OrderIssue>>(
    status ? `/admin/issues?status=${status}` : "/admin/issues",
  );

  return (
    <div>
      <h1 className="text-2xl font-bold text-brand-800">Problem reports</h1>
      <p className="text-sm text-ink-soft">Bad, damaged, missing or wrong items reported by customers.</p>

      <Select aria-label="Filter reports" value={status} onChange={(e) => setStatus(e.target.value)} className="mt-4 max-w-[240px]">
        {FILTERS.map((f) => (
          <option key={f.value} value={f.value}>{f.label}</option>
        ))}
      </Select>

      <div className="mt-4">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error} />
        ) : !data || data.data.length === 0 ? (
          <EmptyState title="No reports here" description="Nothing to deal with." />
        ) : (
          <div className="overflow-x-auto rounded-card border border-black/5 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-cream-100 text-left text-xs uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="px-4 py-2">Order</th>
                  <th className="px-4 py-2">Customer</th>
                  <th className="px-4 py-2">Problem</th>
                  <th className="px-4 py-2">Reported</th>
                  <th className="px-4 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {data.data.map((issue) => (
                  <tr key={issue.id} className="hover:bg-cream-50">
                    <td className="px-4 py-2">
                      <Link href={`/admin/issues/${issue.id}`} className="font-semibold text-brand-700 hover:underline">
                        {issue.order?.reference}
                      </Link>
                    </td>
                    <td className="px-4 py-2">{issue.order?.customer_name}</td>
                    <td className="px-4 py-2">
                      {issue.reason_label}
                      <span className="block text-xs text-ink-soft">{issue.items?.map((i) => i.name).join(", ")}</span>
                    </td>
                    <td className="px-4 py-2 text-ink-soft">{formatDate(issue.created_at)}</td>
                    <td className="px-4 py-2"><Badge tone={issue.status}>{issue.status_label}</Badge></td>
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
