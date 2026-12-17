import type { Metadata } from "next";

import { NO_INDEX } from "@/lib/site";

// Personal pages: keep them out of search results and link previews.
export const metadata: Metadata = NO_INDEX;

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
