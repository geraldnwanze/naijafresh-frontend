"use client";

import { formatDate } from "@/lib/format";
import type { StoreCredit } from "@/lib/types";
import { useApi } from "@/lib/use-api";

/** The customer's store credit and where it came from. */
export function StoreCreditCard() {
  const { data } = useApi<StoreCredit>("/account/store-credit");

  if (!data) return null;

  return (
    <section className="rounded-card border border-black/5 bg-white p-5" data-testid="store-credit">
      <h2 className="text-lg font-bold text-brand-800">Store credit</h2>
      <p className="mt-1 text-3xl font-extrabold text-brand-800">{data.balance}</p>
      <p className="text-sm text-ink-soft">Use it at checkout. It can&apos;t be topped up or withdrawn.</p>
      {data.entries.length > 0 && (
        <ul className="mt-3 divide-y divide-black/5 text-sm">
          {data.entries.map((entry) => (
            <li key={entry.id} className="flex justify-between gap-3 py-2">
              <span>
                {entry.description}
                <span className="block text-xs text-ink-soft">{formatDate(entry.created_at)}</span>
              </span>
              <span className={entry.amount_kobo > 0 ? "font-semibold text-emerald-700" : "font-semibold"}>
                {entry.amount}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
