"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { DeliveryWindowSelector } from "@/components/delivery-window-selector";
import { useAuth } from "@/components/providers/auth-provider";
import { RefundPreferenceChoice, type RefundPreference } from "@/components/refund-preference";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { ContributionPlan, DeliveryWindow, Order } from "@/lib/types";

function tomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function PayNextButton({ plan }: { plan: ContributionPlan }) {
  const { token } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const next = plan.next_installment;

  if (!next) return null;

  async function pay() {
    if (!token || !next) return;
    setLoading(true);
    try {
      const res = await apiFetch<{
        checkout: { requires_redirect: boolean; authorization_url: string | null; is_mock: boolean; reference: string };
      }>(`/contribution-plans/${plan.reference}/installments/${next.number}/pay`, { method: "POST", token });

      if (res.checkout.requires_redirect && res.checkout.authorization_url) {
        window.location.href = res.checkout.authorization_url;
      } else if (res.checkout.is_mock) {
        router.push(`/checkout/mock-pay?reference=${res.checkout.reference}`);
      } else {
        toast("This payment doesn't need an online checkout.", "info");
      }
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Could not start the payment. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={pay} disabled={loading} size="lg" fullWidth>
      {loading ? "Starting…" : `Pay installment ${next.number} · ${next.amount}`}
    </Button>
  );
}

function CancelPlan({ plan, onCancelled }: { plan: ContributionPlan; onCancelled: () => void }) {
  const { token } = useAuth();
  const { toast } = useToast();
  const [cancelling, setCancelling] = useState(false);
  const [preference, setPreference] = useState<RefundPreference>("money");

  async function cancel() {
    if (!token) return;
    const refund =
      plan.paid_kobo === 0
        ? ""
        : preference === "credit"
          ? ` The ${plan.paid} you have paid becomes store credit.`
          : ` We will refund the ${plan.paid} you have paid.`;
    if (!window.confirm(`Cancel this savings plan?${refund} This cannot be undone.`)) return;

    setCancelling(true);
    try {
      await apiFetch(`/contribution-plans/${plan.reference}/cancel`, {
        method: "POST",
        token,
        body: { refund_preference: preference },
      });
      toast("Your savings plan has been cancelled.", "success");
      onCancelled();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Could not cancel the plan. Please try again.", "error");
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="mt-4 border-t border-black/5 pt-3">
      {plan.paid_kobo > 0 && (
        <RefundPreferenceChoice legend="If you cancel" value={preference} onChange={setPreference} />
      )}
      <button
        type="button"
        onClick={cancel}
        disabled={cancelling}
        className="mt-2 w-full text-center text-xs text-rose-700 hover:underline disabled:opacity-60"
      >
        {cancelling ? "Cancelling…" : "Cancel this plan"}
      </button>
    </div>
  );
}

/** Takes a pending money refund as store credit instead, which happens at once. */
function TakeAsCredit({ plan, onDone }: { plan: ContributionPlan; onDone: () => void }) {
  const { token } = useAuth();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  async function take() {
    if (!token) return;
    if (!window.confirm(`Add ${plan.refund_due} to your store credit instead of getting money back?`)) return;

    setBusy(true);
    try {
      await apiFetch(`/contribution-plans/${plan.reference}/refund-as-credit`, { method: "POST", token });
      toast("Added to your store credit.", "success");
      onDone();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Could not add the credit. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="outline" className="mt-3" onClick={take} disabled={busy}>
      Take {plan.refund_due} as store credit instead
    </Button>
  );
}

function DeliveryForm({ plan, onOrdered }: { plan: ContributionPlan; onOrdered: (order: Order) => void }) {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [windows, setWindows] = useState<DeliveryWindow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    phone: "",
    email: "",
    street: "",
    area: "",
    city: "",
    state: "",
    notes: "",
    delivery_window_id: null as number | null,
    delivery_date: tomorrow(),
  });

  useEffect(() => {
    if (!user) return;
    const [firstName, ...rest] = user.name.split(" ");
    setForm((f) => ({
      ...f,
      first_name: f.first_name || firstName || "",
      last_name: f.last_name || rest.join(" "),
      email: f.email || user.email,
      phone: f.phone || user.phone || "",
    }));
  }, [user]);

  useEffect(() => {
    apiFetch<{ data: DeliveryWindow[] }>("/delivery-windows").then((res) => {
      setWindows(res.data);
      setForm((f) => ({ ...f, delivery_window_id: f.delivery_window_id ?? res.data[0]?.id ?? null }));
    });
  }, []);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setErrors({});

    try {
      const res = await apiFetch<{ data: Order }>(`/contribution-plans/${plan.reference}/order`, {
        method: "POST",
        token,
        body: {
          contact: { first_name: form.first_name, last_name: form.last_name, phone: form.phone, email: form.email },
          delivery: {
            street: form.street,
            area: form.area,
            city: form.city,
            state: form.state || null,
            country: "Nigeria",
            notes: form.notes || null,
          },
          delivery_window_id: form.delivery_window_id,
          delivery_date: form.delivery_date || null,
        },
      });
      toast("Your food pack is on its way to being prepared.", "success");
      onOrdered(res.data);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.errors);
        toast(error.firstError ?? error.message, "error");
      } else {
        toast("Could not place your delivery. Please try again.", "error");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-card border border-emerald-200 bg-emerald-50/50 p-5">
      <div>
        <h2 className="text-lg font-bold text-brand-800">Fully paid. Where should we deliver?</h2>
        <p className="text-sm text-ink-soft">Choose where and when you want your {plan.product.name}.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" required error={errors["contact.first_name"]?.[0]}>
          <Input value={form.first_name} onChange={(e) => set("first_name", e.target.value)} required />
        </Field>
        <Field label="Last name" required error={errors["contact.last_name"]?.[0]}>
          <Input value={form.last_name} onChange={(e) => set("last_name", e.target.value)} required />
        </Field>
        <Field label="Phone number" required error={errors["contact.phone"]?.[0]}>
          <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="080..." required />
        </Field>
        <Field label="Email" required error={errors["contact.email"]?.[0]}>
          <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Street address" required error={errors["delivery.street"]?.[0]}>
            <Input value={form.street} onChange={(e) => set("street", e.target.value)} required />
          </Field>
        </div>
        <Field label="Area / neighbourhood" required error={errors["delivery.area"]?.[0]}>
          <Input value={form.area} onChange={(e) => set("area", e.target.value)} required />
        </Field>
        <Field label="City" required error={errors["delivery.city"]?.[0]}>
          <Input value={form.city} onChange={(e) => set("city", e.target.value)} required />
        </Field>
        <Field label="State" error={errors["delivery.state"]?.[0]}>
          <Input value={form.state} onChange={(e) => set("state", e.target.value)} placeholder="e.g. Lagos" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Delivery notes" error={errors["delivery.notes"]?.[0]}>
            <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
          </Field>
        </div>
      </div>

      <DeliveryWindowSelector
        windows={windows}
        value={form.delivery_window_id}
        onChange={(id) => set("delivery_window_id", id)}
      />
      <Field label="Preferred date" error={errors["delivery_date"]?.[0]}>
        <Input
          type="date"
          value={form.delivery_date}
          min={tomorrow()}
          onChange={(e) => set("delivery_date", e.target.value)}
        />
      </Field>

      <Button type="submit" size="lg" fullWidth disabled={submitting || !form.delivery_window_id}>
        {submitting ? "Placing…" : "Confirm delivery"}
      </Button>
    </form>
  );
}

function PlanDetail() {
  const { reference } = useParams<{ reference: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { data, loading, error, refetch } = useApi<{ data: ContributionPlan }>(`/contribution-plans/${reference}`);

  useEffect(() => {
    if (!authLoading && !user) router.replace(`/login?next=${encodeURIComponent(`/savings/${reference}`)}`);
  }, [authLoading, user, router, reference]);

  if (authLoading || loading) return <LoadingState />;
  if (error || !data) return <ErrorState message={error ?? "We couldn't find that savings plan."} />;

  const plan = data.data;
  const percent = Math.min(100, Math.round((plan.paid_kobo / plan.total_kobo) * 100));

  return (
    <div className="container-page py-8">
      <Link href="/savings" className="text-sm text-brand-700 hover:underline">
        ← All savings plans
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-brand-800">{plan.product.name}</h1>
        <Badge tone={plan.status}>{plan.status_label}</Badge>
        {plan.has_overdue && <Badge tone="overdue">Overdue</Badge>}
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        {plan.reference} · started {formatDate(plan.created_at)}
      </p>

      {plan.status === "cancelled" && (
        <p role="status" data-testid="plan-cancelled" className="mt-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-800">
          This plan was cancelled{plan.cancelled_at ? ` on ${formatDate(plan.cancelled_at)}` : ""}.{" "}
          {plan.refund_due_kobo > 0
            ? `We will refund ${plan.refund_due}${plan.refunded_kobo > 0 ? ` (${plan.refunded} already sent)` : ""}, and let you know once it has been sent.`
            : plan.refunded_kobo > 0
              ? `${plan.refunded} has been refunded.`
              : "Nothing had been paid, so there is nothing to refund."}
        </p>
      )}

      {plan.refund_due_kobo > 0 && <TakeAsCredit plan={plan} onDone={refetch} />}

      {plan.fulfilment_issue && (
        <p role="alert" className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {plan.fulfilment_issue} We are sorting it out and will contact you. You can keep paying, or cancel for a full
          refund of what you have paid.
        </p>
      )}

      {params.get("paid") === "1" && (
        <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Payment received. Thank you!
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {plan.can_choose_delivery && !plan.fulfilment_issue && (
            <DeliveryForm
              plan={plan}
              onOrdered={(order) => router.push(`/orders/${order.id}?placed=1`)}
            />
          )}

          <section className="rounded-card border border-black/5 bg-white p-5">
            <h2 className="mb-4 text-lg font-bold text-brand-800">Payment schedule</h2>
            <ol className="divide-y divide-black/5" data-testid="installment-schedule">
              {plan.installments.map((installment) => (
                <li key={installment.number} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                    {installment.number}
                  </span>
                  <div className="flex-1">
                    <p className="font-semibold text-ink">{installment.amount}</p>
                    <p className="text-xs text-ink-soft">Due {formatDate(installment.due_on)}</p>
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
        </div>

        <aside className="space-y-4">
          <section className="rounded-card border border-black/5 bg-white p-5">
            <h2 className="text-lg font-bold text-brand-800">Progress</h2>
            <div
              className="mt-3 h-2.5 overflow-hidden rounded-full bg-black/[0.06]"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Amount paid"
            >
              <div className="h-full rounded-full bg-brand-600" style={{ width: `${percent}%` }} />
            </div>
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-ink-soft">Pack</dt><dd>{plan.pack_price}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">Delivery</dt><dd>{plan.delivery_fee}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{plan.total}</dd></div>
              <div className="flex justify-between text-emerald-700"><dt>Paid</dt><dd>{plan.paid}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">Still to pay</dt><dd>{plan.remaining}</dd></div>
            </dl>

            <div className="mt-4">
              {plan.status === "active" && <PayNextButton plan={plan} />}
              {plan.status === "ordered" && plan.order_reference && (
                <p className="text-sm text-ink-soft">
                  Delivered as order <span className="font-semibold text-ink">{plan.order_reference}</span>. Find it
                  under <Link href="/orders" className="text-brand-700 hover:underline">My orders</Link>.
                </p>
              )}
              {plan.can_cancel && <CancelPlan plan={plan} onCancelled={refetch} />}
            </div>
          </section>
          <button type="button" onClick={refetch} className="text-xs text-ink-soft hover:underline">
            Refresh
          </button>
        </aside>
      </div>
    </div>
  );
}

export default function SavingsPlanPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <PlanDetail />
    </Suspense>
  );
}
