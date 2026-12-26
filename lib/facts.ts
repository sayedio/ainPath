/** What a valid fact value looks like. One place, used by the API, the pipeline and the forms. */
import type { FactKey } from "./types";
import { isCalendarDate } from "./text";

export const DATE_KEYS: FactKey[] = ["order_date", "delivery_date", "delivery_date_alt"];

export const FACT_OPTIONS: Partial<Record<FactKey, string[]>> = {
  rejection_reason: ["substitute_approved", "item_as_described", "outside_window", "other", "none"],
  prior_action: ["platform_return_rejected", "platform_return_pending", "seller_contacted", "none"],
  has_receipt: ["yes", "no"],
  chat_context: ["address_confirmation", "substitution_approval", "unclear", "none"],
  delivery_estimate_in_order: ["yes", "no"],
};

/** today: nothing in a case can have happened after it. */
export function isValidFactValue(key: FactKey, value: string, today: string): boolean {
  if (!value) return true;
  if (DATE_KEYS.includes(key)) return isCalendarDate(value) && value <= today;
  const options = FACT_OPTIONS[key];
  return !options || options.includes(value);
}
