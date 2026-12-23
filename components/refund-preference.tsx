export type RefundPreference = "money" | "credit";

/** Money back or store credit: always the customer's choice. */
export function RefundPreferenceChoice({
  legend,
  value,
  onChange,
}: {
  legend: string;
  value: RefundPreference;
  onChange: (value: RefundPreference) => void;
}) {
  return (
    <fieldset className="text-sm">
      <legend className="mb-1 font-medium text-ink">{legend}</legend>
      {(
        [
          ["money", "Send my money back"],
          ["credit", "Store credit to spend here"],
        ] as const
      ).map(([option, text]) => (
        <label key={option} className="flex items-center gap-2 py-1">
          <input
            type="radio"
            name="refund_preference"
            checked={value === option}
            onChange={() => onChange(option)}
            className="accent-brand-700"
          />
          {text}
        </label>
      ))}
    </fieldset>
  );
}
