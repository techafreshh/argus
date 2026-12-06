// The record: ARGUS' own 41-year Oceanic Niño Index series, generated from
// fixtures/noaa_oni.csv (NOAA CPC ONI v5 + OISST). Everything on the landing
// that claims a number resolves back to this file.
import { ONI } from "./data/oni";

export { ONI };
export type { OniMonth } from "./data/oni";

export const RECORD_START = ONI[0]?.m ?? "1982-01";
export const RECORD_END = ONI[ONI.length - 1]?.m ?? "2025-12";

/** "1997-11" → "1997" / "11" parts and display forms. */
export function formatMonth(m: string): string {
  return m; // ISO month reads as an instrument stamp as-is
}

export function yearOf(m: string): string {
  return m.slice(0, 4);
}

export function monthOf(m: string): string {
  return m.slice(5, 7);
}

/** Phase of a monthly ONI value by the ±0.5 °C oceanic convention. */
export function phaseOf(oni: number): "warm" | "cool" | "neutral" {
  if (oni >= 0.5) return "warm";
  if (oni <= -0.5) return "cool";
  return "neutral";
}

export const LIMITS = { min: -2.3, max: 3.0 } as const;

/** Map an ONI value to the record's y space (0 = min line, 1 = max). */
export function oniToY(oni: number): number {
  return (oni - LIMITS.min) / (LIMITS.max - LIMITS.min);
}

/** Index (0..ONI.length-1) of the first month of a given year, or exact month. */
export function indexOf(m: string): number {
  const exact = ONI.findIndex((r) => r.m === m);
  if (exact >= 0) return exact;
  const firstOfYear = ONI.findIndex((r) => r.m.startsWith(`${m}-`));
  return firstOfYear >= 0 ? firstOfYear : 0;
}

export const STATIONS = [
  { m: "1982-11", label: "the first full record", oni: 2.1 },
  { m: "1997-11", label: "the century's strongest peak", oni: 2.4 },
  { m: "2015-11", label: "the repeat everyone misread", oni: 2.3 },
  { m: "2022-08", label: "a replay from another archive", oni: -0.8 },
  { m: "2023-12", label: "the most recent El Niño", oni: 2.0 },
] as const;

/** The numbers currently in force on the deployed system (2025-12 window). */
export const NOW = {
  oni: -0.63, // ARGUS' own Niño3.4 computation
  noaa: -0.6, // official NOAA CPC value for the same season
  agreement: 97.0, // 40-year phase agreement, own vs official
  phase: "La Niña",
  state: "Weak · Cooling",
  analog1: { year: "1984", score: 0.8781 },
  analog2: { year: "2019", score: 0.8731 },
  analog3: { year: "2013", score: 0.8542 },
  months: ONI.length,
  watches: 20,
  queued: 61,
} as const;
