"use client";

import Link from "next/link";
import { use, useState } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/states";
import { AdminOrderSkeleton } from "@/components/skeletons/admin";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { ContributionPlan } from "@/lib/types";

export default function AdminSavingsDetailPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  const { token } = useAuth();
  const { toast } = useToast();
  const { data, loading, error, refetch } = useApi<{ data: ContributionPlan }>(`/admin/contribution-plans/${reference}`);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading) return <AdminOrderSkeleton />;
  if (error || !data) return <ErrorState message={error ?? undefined} />;

  const plan = data.data;
  const next = plan.next_installment;

  async function recordPayment() {
    if (!token || !next) return;
    if (!window.confirm(`Record installment ${next.number} (${next.amount}) as paid by bank transfer?`)) return;

    setRecording(true);
    try {
      await apiFetch(`/admin/contribution-plans/${reference}/installments/${next.number}/record-payment`, {
        method: "POST",
        token,
      });
      toast(`Installment ${next.number} recorded.`, "success");
      refetch();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Could not record the payment.", "error");
    } finally {
      setRecording(false);
    }
  }

  async function cancelPlan() {
    if (!token) return;
    const reason = window.prompt(
      `Cancel ${plan.reference}? ${plan.paid_kobo > 0 ? `${plan.paid} will be owed back to the customer. ` : ""}Add a reason (optional), then OK.`,
      "",
    );
    if (reason === null) return;

    setBusy(true);
    try {
      await apiFetch(`/admin/contribution-plans/${reference}/cancel`, {
        method: "POST",
        token,
        body: { reason: reason.trim() || null },
      });
      toast("Plan cancelled.", "success");
      refetch();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Could not cancel the plan.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function recordRefund() {
    if (!token) return;
    const note = window.prompt(
      `Record ${plan.refund_due} as refunded to ${plan.customer?.name ?? "the customer"}. You send the money yourself. Add a note such as the transfer reference (optional), then OK.`,
      "",
    );
    if (note === null) return;

    setBusy(true);
    try {
      await apiFetch(`/admin/contribution-plans/${reference}/refund`, {
        method: "POST",
        token,
        body: { note: note.trim() || null },
      });
      toast("Refund recorded.", "success");
      refetch();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Could not record the refund.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Link href="/admin/savings" className="text-sm text-brand-700 hover:underline">← All savings plans</Link>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-brand-800">{plan.reference}</h1>
        <Badge tone={plan.status}>{plan.status_label}</Badge>
        {plan.has_overdue && <Badge tone="overdue">Overdue</Badge>}
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        {plan.product.name} · {plan.customer?.name} ({plan.customer?.email}) · started {formatDate(plan.created_at)}
      </p>

      {plan.fulfilment_issue && (
        <p role="alert" className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {plan.fulfilment_issue} Restock it, or cancel the plan and refund the customer.
        </p>
      )}

      {plan.status === "cancelled" && (
        <p role="status" data-testid="plan-cancelled" className="mt-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-800">
          Cancelled{plan.cancelled_at ? ` on ${formatDate(plan.cancelled_at)}` : ""}
          {plan.cancellation_reason ? `: “${plan.cancellation_reason}”` : ""}.{" "}
          {plan.refund_due_kobo > 0
            ? `${plan.refund_due} still to refund.`
            : plan.refunded_kobo > 0
              ? `Fully refunded (${plan.refunded}).`
              : "Nothing was paid, so no refund is needed."}
          {plan.refund_note ? ` Note: ${plan.refund_note}` : ""}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="rounded-card border border-black/5 bg-white p-5">
          <h2 className="mb-3 text-lg font-bold text-brand-800">Payment schedule</h2>
          <ol className="divide-y divide-black/5">
            {plan.installments.map((installment) => (
              <li key={installment.number} className="flex flex-wrap items-center gap-3 py-3">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                  {installment.number}
                </span>
                <div className="flex-1">
                  <p className="font-semibold">{installment.amount}</p>
                  <p className="text-xs text-ink-soft">
                    Due {formatDate(installment.due_on)}
                    {installment.paid_at ? ` · paid ${formatDate(installment.paid_at)}` : ""}
                  </p>
                </div>
                {installment.is_paid ? (
                  <Badge tone="paid">Paid</Badge>
                ) : installment.is_overdue ? (
                  <Badge tone="overdue">Overdue</Badge>
                ) : (
                  <Badge tone="pending">Upcoming</Badge>
                )}
              </li>
            ))}
          </ol>
        </section>

        <aside className="space-y-4">
          <section className="rounded-card border border-black/5 bg-white p-5">
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-ink-soft">Total</dt><dd className="font-semibold">{plan.total}</dd></div>
              <div className="flex justify-between text-emerald-700"><dt>Paid</dt><dd>{plan.paid}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">Still to pay</dt><dd>{plan.remaining}</dd></div>
            </dl>
            {plan.status === "active" && next && (
              <Button className="mt-4" fullWidth variant="outline" onClick={recordPayment} disabled={recording}>
                {recording ? "Recording…" : `Record bank transfer for installment ${next.number}`}
              </Button>
            )}
            {plan.can_cancel && (
              <Button className="mt-3" fullWidth variant="outline" onClick={cancelPlan} disabled={busy}>
                Cancel plan
              </Button>
            )}
            {plan.refund_due_kobo > 0 && (
              <Button className="mt-4" fullWidth onClick={recordRefund} disabled={busy}>
                {busy ? "Saving…" : `Record ${plan.refund_due} refund`}
              </Button>
            )}
            {plan.refunded_kobo > 0 && (
              <p className="mt-3 flex justify-between text-sm"><span className="text-ink-soft">Refunded</span><span>{plan.refunded}</span></p>
            )}
            {plan.order_reference && (
              <p className="mt-4 text-sm text-ink-soft">Delivered as order {plan.order_reference}.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
