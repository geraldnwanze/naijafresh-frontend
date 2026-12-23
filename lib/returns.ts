/** Hours after delivery in which a problem can be reported. Matches the API (config/naijafresh.php). */
export const REPORT_WINDOW_HOURS = 24;

export const ISSUE_REASONS = [
  { value: "spoiled", label: "Spoiled or gone bad" },
  { value: "damaged", label: "Damaged" },
  { value: "missing", label: "Missing from my order" },
  { value: "wrong", label: "Wrong item" },
] as const;

export const MAX_PHOTOS = 3;
