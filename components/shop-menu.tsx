"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { cn } from "@/lib/format";

const SHOP_LINKS = [
  { href: "/products", label: "All products" },
  { href: "/products?type=meal_kit", label: "Meal kits" },
  { href: "/products?type=food_pack", label: "Food packs" },
  { href: "/categories/fresh-protein", label: "Fresh protein" },
  { href: "/categories/frozen-protein", label: "Frozen protein" },
  { href: "/categories/spices-seasonings", label: "Spices & seasonings" },
];

/** The "Shop" dropdown in the header: one button for all the product links. */
export function ShopMenu() {
  const pathname = usePathname();
  const listId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  // Close on navigation, outside click and Escape.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={boxRef}
      className="relative"
      // Close when keyboard focus moves on. Safari does not focus links on click, so a missing
      // target must not close the menu before that click lands.
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className="flex items-center gap-1 text-sm font-medium text-ink-soft hover:text-brand-700"
      >
        Shop
        <span aria-hidden className={cn("text-[10px] transition-transform", open && "rotate-180")}>
          ▼
        </span>
      </button>

      {open && (
        <ul
          id={listId}
          className="absolute left-0 top-full z-50 mt-3 w-52 overflow-hidden rounded-2xl border border-black/10 bg-white py-1 shadow-xl"
        >
          {SHOP_LINKS.map((link) => (
            <li key={link.href}>
              {/* Closed on click too: filter links keep the same path, so the effect above would not run. */}
              <Link
                href={link.href}
                onClick={() => setOpen(false)}
                className="block px-4 py-2 text-sm font-medium text-ink-soft hover:bg-brand-50 hover:text-brand-700"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
