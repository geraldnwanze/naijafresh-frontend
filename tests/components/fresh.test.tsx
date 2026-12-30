import { describe, expect, it } from "vitest";

import { isFresh } from "@/lib/fresh";

describe("isFresh", () => {
  it("goes by the fresh tag, and never calls a frozen item fresh", () => {
    expect(isFresh({ tags: ["soup", "Fresh"], is_frozen: false })).toBe(true);
    expect(isFresh({ tags: ["soup"], is_frozen: false })).toBe(false);
    expect(isFresh({ tags: ["fresh"], is_frozen: true })).toBe(false);
  });
});
