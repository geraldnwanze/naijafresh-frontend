import { describe, expect, it } from "vitest";

import { emojiFor } from "@/components/product-image";

describe("placeholder pictures", () => {
  it.each([
    ["Frozen Goat Meat", ["goat", "meat", "pepper soup"], "🥩"],
    ["Frozen Shaki (Tripe)", ["shaki", "tripe", "soup"], "🥩"],
    ["Fresh Tomatoes", ["tomato", "rice"], "🍅"],
  ])("goes by the name of %s before its tags", (name, tags, emoji) => {
    expect(emojiFor({ name, tags })).toBe(emoji);
  });

  it("falls back to the tags when the name says nothing", () => {
    expect(emojiFor({ name: "Ugba", tags: ["spice"] })).toBe("🧂");
  });
});
