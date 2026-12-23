"use client";

import Link from "next/link";
import { use, useState } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { AdminOrderSkeleton } from "@/components/skeletons/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ErrorState } from "@/components/ui/states";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDate, formatNaira } from "@/lib/format";
import type { OrderIssue } from "@/lib/types";
import { useApi } from "@/lib/use-api";

type Outcome = "refunded" | "replaced" | "rejected";

export default function AdminIssuePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { token } = useAuth();
  const { toast } = useToast();
  const { data, loading, error, refetch } = useApi<{ data: OrderIssue }>(`/admin/issues/${id}`);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading) return <AdminOrderSkeleton />;
  if (error || !data) return <ErrorState message={error ?? undefined} />;

  const issue = data.data;
  const max = issue.max_refund_kobo ?? 0;
  const amountKobo = amount.trim() === "" ? max : Math.round(Number(amount) * 100);

  // Money goes out only up to what was paid as money; the rest is credit.
  const wantsCredit = issue.refund_preference === "credit";
  const moneyCap = issue.full_refund_split?.money_kobo ?? 0;
  const moneyKobo = wantsCredit ? 0 : Math.min(amountKobo, moneyCap);
  const creditKobo = amountKobo - moneyKobo;
  const refundPlan = [
    moneyKobo > 0 ? `send ${formatNaira(moneyKobo)} yourself` : "",
    creditKobo > 0 ? `${formatNaira(creditKobo)} is added to their store credit` : "",
  ]
    .filter(Boolean)
    .join(" and ");

  async function settle(outcome: Outcome) {
    if (!token) return;

    if (outcome === "rejected" && !note.trim()) {
      toast("Tell the customer why in the note.", "error");
      return;
    }
    const question = {
      refunded: `Record ${formatNaira(amountKobo)} as refunded? You ${moneyKobo > 0 ? "" : "send nothing: "}${refundPlan}.`,
      replaced: "Tell the customer a replacement is arranged?",
      rejected: "Decline this report?",
    }[outcome];
    if (!window.confirm(question)) return;

    setBusy(true);
    try {
      await apiFetch(`/admin/issues/${id}/resolve`, {
        method: "POST",
        token,
        body: { outcome, note: note.trim() || null, amount_kobo: outcome === "refunded" ? amountKobo : null },
      });
      toast("Report settled.", "success");
      refetch();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Could not settle the report.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Link href="/admin/issues" className="text-sm text-brand-700 hover:underline">← All problem reports</Link>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-brand-800">{issue.reason_label}</h1>
        <Badge tone={issue.status}>{issue.status_label}</Badge>
      </div>
      {issue.order && (
        <p className="mt-1 text-sm text-ink-soft">
          Order{" "}
          <Link href={`/admin/orders/${issue.order.id}`} className="font-semibold text-brand-700 hover:underline">
            {issue.order.reference}
          </Link>{" "}
          · {issue.order.customer_name} · {issue.order.customer_phone} · {issue.order.customer_email} · reported{" "}
          {formatDate(issue.created_at)}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="rounded-card border border-black/5 bg-white p-5">
          <p className="whitespace-pre-line text-sm text-ink">{issue.description}</p>
          <ul className="mt-4 divide-y divide-black/5 text-sm">
            {issue.items?.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 py-2">
                <span>{item.name} × {item.quantity_label}</span>
                <span className="font-semibold">{item.line_total}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-3">
            {issue.photos?.map((photo, index) => (
              // eslint-disable-next-line @next/next/no-img-element -- a data URL from the API
              <img key={index} src={photo} alt={`Photo ${index + 1} from the customer`} className="max-h-72 rounded-lg border border-black/10" />
            ))}
          </div>
        </section>

        <aside className="h-fit space-y-4 rounded-card border border-black/5 bg-white p-5 text-sm">
          {issue.status === "open" ? (
            <>
              <p className="rounded-lg bg-cream-100 px-3 py-2" data-testid="refund-plan">
                Customer wants <strong>{wantsCredit ? "store credit" : "money back"}</strong>.
                {amountKobo > 0 ? ` If you refund, ${refundPlan}.` : ""}
              </p>
              <Field label="Refund amount (₦)" hint={`Up to ${formatNaira(max)}. Leave empty for the full amount.`}>
                <Input type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </Field>
              <Field label="Note to the customer" hint="Required when declining. For a refund, the transfer reference helps.">
                <Textarea maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
              <Button fullWidth onClick={() => settle("refunded")} disabled={busy || max === 0}>Record refund</Button>
              <Button fullWidth variant="outline" onClick={() => settle("replaced")} disabled={busy}>Arrange replacement</Button>
              <Button fullWidth variant="outline" onClick={() => settle("rejected")} disabled={busy}>Decline</Button>
            </>
          ) : (
            <p data-testid="issue-outcome">
              {issue.status_label}
              {issue.refund_kobo > 0 ? `: ${issue.refund}` : ""}
              {issue.refund_credit_kobo > 0 ? ` (${issue.refund_credit} as store credit)` : ""}
              {issue.resolved_at ? ` on ${formatDate(issue.resolved_at)}` : ""}.
              {issue.resolution_note ? ` Note: ${issue.resolution_note}` : ""}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
