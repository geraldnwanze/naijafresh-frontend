"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { RefundPreferenceChoice, type RefundPreference } from "@/components/refund-preference";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/field";
import { apiFetch, ApiError } from "@/lib/api";
import { ISSUE_REASONS, MAX_PHOTOS } from "@/lib/returns";
import { shrinkImage } from "@/lib/shrink-image";
import type { OrderItem } from "@/lib/types";

/** "Report a problem" on a delivered order, while the reporting window is open. */
export function ReportProblem({ orderId, items }: { orderId: number; items: OrderItem[] }) {
  const { token } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [reason, setReason] = useState<string>(ISSUE_REASONS[0].value);
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [preference, setPreference] = useState<RefundPreference>("money");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        Report a problem
      </Button>
    );
  }

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    setErrors((current) => ({ ...current, photos: "" }));
    try {
      const added = await Promise.all(Array.from(files).slice(0, MAX_PHOTOS).map(shrinkImage));
      setPhotos(added);
    } catch {
      setPhotos([]);
      setErrors((current) => ({ ...current, photos: "We could not read that photo. Try a JPEG or PNG." }));
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!token) return;

    if (selected.length === 0) {
      setErrors({ item_ids: "Choose the items with a problem." });
      return;
    }

    setBusy(true);
    setErrors({});
    try {
      await apiFetch(`/orders/${orderId}/issues`, {
        method: "POST",
        token,
        body: { reason, description: description.trim(), item_ids: selected, photos, refund_preference: preference },
      });
      toast("Thank you. We have your report.", "success");
      setOpen(false);
      setSelected([]);
      setDescription("");
      setPhotos([]);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.errors) {
        setErrors(
          Object.fromEntries(Object.entries(error.errors).map(([key, messages]) => [key.split(".")[0], messages[0]])),
        );
      }
      toast(error instanceof ApiError ? error.message : "Could not send your report. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" aria-label="Report a problem">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-ink">Which items?</legend>
        {items.map((item) => (
          <label key={item.id} className="flex items-center gap-2 py-1 text-sm">
            <input
              type="checkbox"
              checked={selected.includes(item.id)}
              onChange={(e) =>
                setSelected((ids) => (e.target.checked ? [...ids, item.id] : ids.filter((id) => id !== item.id)))
              }
            />
            {item.name}
          </label>
        ))}
        {errors.item_ids && <span className="block text-xs font-medium text-rose-600">{errors.item_ids}</span>}
      </fieldset>

      <Field label="What is wrong?">
        <Select value={reason} onChange={(e) => setReason(e.target.value)}>
          {ISSUE_REASONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </Select>
      </Field>

      <Field label="Tell us what happened" error={errors.description} required>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          minLength={10}
          maxLength={1000}
          required
        />
      </Field>

      <Field
        label={reason === "missing" ? "Photo (optional)" : "Photo of the problem"}
        hint={photos.length > 0 ? `${photos.length} photo(s) ready` : `Up to ${MAX_PHOTOS} photos.`}
        error={errors.photos}
      >
        <input
          type="file"
          accept="image/*"
          multiple
          required={reason !== "missing"}
          onChange={(e) => addPhotos(e.target.files)}
          className="block w-full text-sm"
        />
      </Field>

      <RefundPreferenceChoice legend="If we refund you" value={preference} onChange={setPreference} />

      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send report"}</Button>
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
