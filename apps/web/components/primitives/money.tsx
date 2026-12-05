"use client";

import { formatMoney, type CurrencyCode, type Micros, type MoneyStyle } from "@lockin/cost-engine";

import { cn } from "@/lib/cn";

export interface MoneyProps {
  value: Micros;
  currency: CurrencyCode;
  style?: MoneyStyle;
  decimals?: number;
  signed?: boolean;
  className?: string;
  /** Always shown on hover at 6dp: the number is never prettier than the truth. */
  exact?: boolean;
}

export function Money({
  value,
  currency,
  style = "full",
  decimals,
  signed = false,
  className,
  exact = true,
}: MoneyProps) {
  const text = formatMoney(value, {
    currency,
    style,
    signed,
    ...(decimals === undefined ? {} : { decimals }),
  });

  return (
    <span
      className={cn("tabular", className)}
      title={exact ? formatMoney(value, { currency, style: "exact" }) : undefined}
    >
      {text}
    </span>
  );
}
