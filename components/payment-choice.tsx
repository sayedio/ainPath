"use client";

import { useI18n } from "@/lib/i18n/context";
import type { PaymentChannel } from "@/lib/types";
import { cn } from "@/lib/utils";

/** How the buyer paid. Used when a case starts and again on the story step. */
export function PaymentChoice({
  value,
  onChange,
  unknown,
}: {
  value: PaymentChannel | null;
  onChange: (p: PaymentChannel) => void;
  /** also offer "not sure" */
  unknown?: boolean;
}) {
  const { t } = useI18n();
  const D = t.demo;
  const options: [PaymentChannel, string][] = [
    ["MFS_BKASH", D.payBkash],
    ["MFS_NAGAD", D.payNagad],
    ["MFS_ROCKET", D.payRocket],
    ["CARD_DEBIT_CREDIT", D.payCard],
    ["CASH_ON_DELIVERY", D.payCod],
    ["PLATFORM_WALLET", D.payWallet],
    ...(unknown ? ([["UNKNOWN", D.payUnknown]] as [PaymentChannel, string][]) : []),
  ];
  return (
    <fieldset>
      <legend className="text-sm font-medium text-foreground">{D.payment}</legend>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {options.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={cn(
              "min-h-11 rounded-lg border px-3 py-2 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              value === id ? "border-primary bg-primary/8 font-medium" : "border-border bg-card hover:border-foreground/20"
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
