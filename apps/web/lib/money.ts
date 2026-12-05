import { toMicros, type Micros } from "@lockin/cost-engine";

/**
 * Display-side helper for constant amounts (demo fixtures, example values in
 * the design system). Parsing is exact and still goes through the engine.
 */
export function amount(decimal: string): Micros {
  return toMicros(decimal);
}
