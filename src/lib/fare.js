export const TIER_ORDER = ["UBER_X", "UBER_COMFORT", "UBER_XL", "UBER_XXL"];

export function computeFare(distanceMiles, etaMin, tier, currency = "USD") {
  if (!tier) return null;
  const base = Number(tier.baseFare);
  const perMileTotal = Number((Number(distanceMiles) * Number(tier.perMile)).toFixed(2));
  const perMinuteTotal = Number((Number(etaMin || 0) * Number(tier.perMinute)).toFixed(2));
  const total = Number((base + perMileTotal + perMinuteTotal).toFixed(2));
  return { base, perMileTotal, perMinuteTotal, total, currency };
}

export function fmtMoney(n, currency = "USD") {
  return `${currency} ${Number(n).toFixed(2)}`;
}

export function bagTypeLabel(bagType, count) {
  if (bagType === "large_bag") return count === 1 ? "large bag" : "large bags";
  return count === 1 ? "carry-on" : "carry-ons";
}
