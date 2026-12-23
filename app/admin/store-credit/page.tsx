"use client";

import { useState } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { TableSkeleton } from "@/components/ui/skeletons";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDate, formatNaira } from "@/lib/format";
import type { Paginated, StoreCreditEntry } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function AdminStoreCreditPage() {
  const { token } = useAuth();
  const { toast } = useToast();
  const { data, loading, error, refetch } = useApi<Paginated<StoreCreditEntry> & { outstanding: string }>(
    "/admin/store-credit",
  );
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!token) return;
    const amountKobo = Math.round(Number(amount) * 100);
    if (!amountKobo) return;

    const action = amountKobo > 0 ? `Give ${formatNaira(amountKobo)} to` : `Take ${formatNaira(-amountKobo)} from`;
    if (!window.confirm(`${action} ${email}?`)) return;

    setBusy(true);
    try {
      await apiFetch("/admin/store-credit", {
        method: "POST",
        token,
        body: { email: email.trim(), amount_kobo: amountKobo, note: note.trim() },
      });
      toast("Store credit updated.", "success");
      setEmail("");
      setAmount("");
      setNote("");
      refetch();
    } catch (err) {
      toast(err instanceof ApiError ? (err.firstError ?? err.message) : "Could not update the credit.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-brand-800">Store credit</h1>
      <p className="text-sm text-ink-soft">
        Owed to customers: <span className="font-semibold text-ink">{data?.outstanding ?? "…"}</span>
      </p>

      <form onSubmit={submit} className="mt-4 grid gap-3 rounded-card border border-black/5 bg-white p-5 sm:grid-cols-4">
        <Field label="Customer email" required>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Amount (₦)" hint="Negative takes credit back." required>
          <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </Field>
        <Field label="Reason (the customer sees it)" required>
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} required />
        </Field>
        <div className="self-end">
          <Button type="submit" fullWidth disabled={busy}>{busy ? "Saving…" : "Update credit"}</Button>
        </div>
      </form>

      <div className="mt-4">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error} />
        ) : !data || data.data.length === 0 ? (
          <EmptyState title="No store credit yet" description="Refunds and goodwill credit appear here." />
        ) : (
          <div className="overflow-x-auto rounded-card border border-black/5 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-cream-100 text-left text-xs uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="px-4 py-2">Date</th>
                  <th className="px-4 py-2">Customer</th>
                  <th className="px-4 py-2">What happened</th>
                  <th className="px-4 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {data.data.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-2 text-ink-soft">{formatDate(entry.created_at)}</td>
                    <td className="px-4 py-2">
                      {entry.customer?.name}
                      <span className="block text-xs text-ink-soft">{entry.customer?.email}</span>
                    </td>
                    <td className="px-4 py-2">
                      {entry.type_label}
                      <span className="block text-xs text-ink-soft">{entry.description}</span>
                    </td>
                    <td className="px-4 py-2 text-right font-semibold">{entry.amount}</td>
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
