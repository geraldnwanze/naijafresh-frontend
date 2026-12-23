import type { Metadata } from "next";
import Link from "next/link";

import { REPORT_WINDOW_HOURS } from "@/lib/returns";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Returns and refunds",
  description: `If something arrives spoiled, damaged, missing or wrong, report it within ${REPORT_WINDOW_HOURS} hours of delivery and we will replace it or refund you.`,
  path: "/returns",
});

export default function ReturnsPage() {
  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="text-3xl font-extrabold text-brand-800">Returns and refunds</h1>
      <p className="mt-3 text-ink-soft">
        If something in your order arrives spoiled, damaged, missing or wrong, we will put it right.
      </p>

      <h2 className="mt-8 text-lg font-bold text-brand-800">How to report a problem</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink">
        <li>
          Open the order under <Link href="/orders" className="font-semibold text-brand-700 underline">My orders</Link>.
        </li>
        <li>Choose <strong>Report a problem</strong> and tick the items affected.</li>
        <li>Tell us what happened and add a photo. A missing item needs no photo.</li>
      </ol>
      <p className="mt-3 text-sm text-ink">
        Please report within <strong>{REPORT_WINDOW_HOURS} hours of delivery</strong>.
      </p>

      <h2 className="mt-8 text-lg font-bold text-brand-800">What we do</h2>
      <p className="mt-3 text-sm text-ink">
        We check your report, then replace the item or refund what you paid for it. You do not have to send food back.
        We will tell you the outcome in your notifications and by email.
      </p>
      <p className="mt-3 text-sm text-ink">
        You choose how a refund reaches you: your money back, or store credit to spend here. Store credit can&apos;t be
        topped up or withdrawn, and any part of an order you paid with store credit is refunded as store credit.
      </p>

      <h2 className="mt-8 text-lg font-bold text-brand-800">Change of mind</h2>
      <p className="mt-3 text-sm text-ink">
        Because this is food, we do not take back fresh, frozen or meal-kit items if you change your mind.
      </p>

      <h2 className="mt-8 text-lg font-bold text-brand-800">Savings plans</h2>
      <p className="mt-3 text-sm text-ink">
        You can cancel a savings plan before the pack is ordered for delivery, and we refund everything you have paid.
      </p>

      <p className="mt-8 text-xs text-ink-soft">This policy does not reduce your rights under Nigerian consumer law.</p>
    </div>
  );
}
