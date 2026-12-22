"use client";

import Link from "next/link";

import { useAuth } from "@/components/providers/auth-provider";

export function FooterAccountLinks() {
  const { user, loading } = useAuth();

  return (
    <ul className="mt-3 space-y-2 text-sm">
      <li><Link href="/orders" className="hover:underline">My orders</Link></li>
      <li><Link href="/savings" className="hover:underline">Savings plans</Link></li>
      <li><Link href="/account" className="hover:underline">My account</Link></li>
      {!user && !loading && (
        <li><Link href="/login" className="hover:underline">Sign in</Link></li>
      )}
    </ul>
  );
}
