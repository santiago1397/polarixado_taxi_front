// Frontend mirror of backend/services/fareRules.js. Must stay in sync.

export const TIER_ORDER = ["UBER_X", "UBER_COMFORT", "UBER_XL", "UBER_XXL", "BLACK_CAR"];

const STATE_RE = /(?:^|,\s*)([A-Z]{2})(?:\s+\d{5})?(?:,|$|\s)/;
const FAR_FUTURE_MS = 8.64e15;

export function extractState(address) {
  if (!address || typeof address !== "string") return null;
  const m = address.match(STATE_RE);
  return m ? m[1] : null;
}

export function findBand(tier, distanceMiles) {
  if (!tier?.bands?.length) return null;
  for (const b of tier.bands) {
    if (b.maxMiles === null || b.maxMiles === undefined) return b;
    if (distanceMiles <= b.maxMiles) return b;
  }
  return tier.bands[tier.bands.length - 1];
}

export function findZone(origin, destination, zones) {
  if (!Array.isArray(zones) || zones.length === 0) return null;
  const oState = extractState(origin?.address);
  const dState = extractState(destination?.address);
  const exact = zones.find((z) => z.originState === oState && z.destinationState === dState);
  if (exact) return exact;
  const wildcard = zones.find((z) => z.originState === oState && z.destinationState === "*");
  if (wildcard) return wildcard;
  return zones[zones.length - 1] || null;
}

function bandsFor(tier, zone) {
  if (!zone) return tier.bands;
  const override = zone.bandOverrides?.[tier.key || tier.id];
  if (Array.isArray(override) && override.length) return override;
  return tier.bands;
}

function haversineKm(a, b) {
  if (a?.lat == null || a?.lng == null || b?.lat == null || b?.lng == null) return Infinity;
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function compiledPatterns(place) {
  if (place._compiled) return place._compiled;
  const sources = Array.isArray(place.matchAddresses) ? place.matchAddresses : [];
  place._compiled = sources.map((s) => (s instanceof RegExp ? s : new RegExp(String(s), "i")));
  return place._compiled;
}

export function isInNamedPlace(point, place) {
  if (!point || !place) return false;
  if (place.center && place.radiusKm != null) {
    if (haversineKm(point, place.center) <= place.radiusKm) return true;
  }
  if (point.address) {
    const patterns = compiledPatterns(place);
    if (patterns.some((re) => re.test(point.address))) return true;
  }
  return false;
}

function getNamedPlaceSurcharge(point, namedPlaces, distanceMiles) {
  if (!Array.isArray(namedPlaces)) return null;
  const place = namedPlaces.find((p) => isInNamedPlace(point, p));
  if (!place || !Array.isArray(place.surchargeBands) || place.surchargeBands.length === 0) return null;
  let chosen = null;
  for (const b of place.surchargeBands) {
    const lo = b.minMiles ?? 0;
    const hi = b.maxMiles ?? Infinity;
    if (distanceMiles > lo && distanceMiles <= hi) { chosen = b; break; }
  }
  if (!chosen) {
    const sorted = [...place.surchargeBands].sort((a, b) => (a.maxMiles ?? 0) - (b.maxMiles ?? 0));
    chosen = sorted[sorted.length - 1] || null;
  }
  if (!chosen) return null;
  return { amount: Number(chosen.amount), placeId: place.id, placeLabel: place.label };
}

function hourInEastern(at) {
  if (!(at instanceof Date) || Number.isNaN(at.getTime())) return null;
  return Number(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: "America/New_York" }).format(at)
  );
}

// Mirror of backend/services/tollDetector.js — keep in sync.
// Toll *data* (anchors, fee, radius, direction-aware flag) comes from
// config.tollRoads (admin-edited via TollsTab). Only the algorithm lives here.
export function detectTolls(routeGeoJSON, origin, destination, tollRoads) {
  if (!Array.isArray(tollRoads) || !tollRoads.length) return 0;
  const coords = routeGeoJSON?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return 0;

  const points = coords.map(([lng, lat]) => ({ lat, lng }));
  let total = 0;

  for (const road of tollRoads) {
    if (road.directionAware && (origin?.lng ?? 0) >= -74.0) continue;
    const radius = road.radiusKm ?? 0.5;
    const anchors = Array.isArray(road.anchors) ? road.anchors : [];
    const hit = anchors.some((anchor) => points.some((pt) => haversineKm(pt, anchor) <= radius));
    if (hit) total += Number(road.flatFee) || 0;
  }

  return Number(total.toFixed(2));
}

// Detect NJ→NY using the same longitude heuristic as backend tollDetector.js:
// NJ is west of the Hudson (lng < -74.0), NY is east (lng > -74.0).
function isNJtoNY(origin, destination) {
  const oLng = origin?.lng;
  const dLng = destination?.lng;
  if (typeof oLng !== "number" || typeof dLng !== "number") return false;
  return oLng < -74.0 && dLng > -74.0;
}

function getCrossingSurcharge(origin, destination, base, perMileTotal, crossingRules) {
  if (!Array.isArray(crossingRules) || crossingRules.length === 0) return null;
  for (const rule of crossingRules) {
    if (!rule || rule.active === false) continue;
    const multiplier = Number(rule.multiplier);
    if (!Number.isFinite(multiplier) || multiplier <= 1) continue;
    const matches = rule.id === "NJ_TO_NY" && isNJtoNY(origin, destination);
    if (!matches) continue;
    const applies = Array.isArray(rule.appliesTo) ? rule.appliesTo : [];
    const multiplied =
      (applies.includes("base") ? base : 0) +
      (applies.includes("perMile") ? perMileTotal : 0);
    if (multiplied <= 0) return null;
    const amount = Number((multiplied * (multiplier - 1)).toFixed(2));
    return { amount, label: rule.label || "Crossing surcharge", ruleId: rule.id };
  }
  return null;
}

function getTimeOfDaySurcharge(at, windows) {
  if (!Array.isArray(windows) || windows.length === 0) return null;
  const hour = hourInEastern(at);
  if (hour == null) return null;
  const w = windows.find((win) => hour >= win.startHour && hour < win.endHour);
  if (!w) return null;
  return { amount: Number(w.amount) || 0, windowId: w.id, label: w.label };
}

// Computes the breakdown preview for a single (tier, distance) pair.
// `config` is the full /api/config response object.
export function computeFare({
  config,
  vehicleType,
  distanceMiles,
  etaMin,
  origin,
  destination,
  mode = "ASAP",
  scheduledAt = null,
  createdAt = new Date().toISOString(),
  isDeal = false,
  routeGeoJSON = null,
}) {
  if (!config) return null;
  const tier = config.vehicleTiers?.[vehicleType];
  if (!tier) return null;

  const dist = Math.max(0, Number(distanceMiles) || 0);
  const eta = Math.max(0, Number(etaMin) || 0);

  const zone = findZone(origin, destination, config.zones);
  const effectiveBands = bandsFor(tier, zone);
  const band = findBand({ ...tier, bands: effectiveBands }, dist);

  const base = Number(band.base) || 0;
  const perMileTotal = Number((dist * (Number(band.perMile) || 0)).toFixed(2));

  let ewrSurcharge = 0;
  let ewrLabel = null;
  if (!isDeal) {
    const ewr = getNamedPlaceSurcharge(destination, config.namedPlaces, dist);
    if (ewr) {
      ewrSurcharge = Number(ewr.amount);
      ewrLabel = "Newark Airport Surcharge";
    }
  }

  let todSurcharge = 0;
  let todLabel = null;
  if (!isDeal) {
    const pickupTime = mode === "SCHEDULED" && scheduledAt ? new Date(scheduledAt) : new Date(createdAt);
    if (pickupTime.getTime() < FAR_FUTURE_MS) {
      const tod = getTimeOfDaySurcharge(pickupTime, config.timeOfDaySurcharge);
      if (tod) {
        todSurcharge = Number(tod.amount);
        todLabel = tod.label || "Time-of-day surcharge";
      }
    }
  }

  const crossing = !isDeal ? getCrossingSurcharge(origin, destination, base, perMileTotal, config.crossingRules) : null;
  const crossingSurcharge = crossing ? crossing.amount : 0;
  const crossingLabel = crossing ? crossing.label : null;
  const crossingRuleId = crossing ? crossing.ruleId : null;

  const tollAmount = !isDeal ? detectTolls(routeGeoJSON, origin, destination, config.tollRoads) : 0;

  const total = Number((base + perMileTotal + ewrSurcharge + todSurcharge + crossingSurcharge + tollAmount).toFixed(2));

  const breakdown = [
    { label: "Base", value: base },
    { label: `Distance (${dist.toFixed(2)} mi × $${Number(band.perMile).toFixed(2)}/mi)`, value: perMileTotal },
  ];
  if (ewrSurcharge > 0 && ewrLabel) breakdown.push({ label: ewrLabel, value: ewrSurcharge });
  if (todSurcharge > 0 && todLabel) breakdown.push({ label: todLabel, value: todSurcharge });
  if (crossingSurcharge > 0 && crossingLabel) breakdown.push({ label: crossingLabel, value: crossingSurcharge });
  if (tollAmount > 0) breakdown.push({ label: "Tolls", value: tollAmount });
  breakdown.push({ label: "Total", value: total, total: true });

  return {
    base,
    perMileTotal,
    perMinuteTotal: 0,
    ewrSurcharge,
    timeOfDaySurcharge: todSurcharge,
    crossingSurcharge,
    crossingRuleId,
    tollAmount,
    total,
    currency: config.currency || "USD",
    breakdown,
    bandRate: Number(band.perMile) || 0,
    zoneId: zone?.id || null,
  };
}

export function fmtMoney(n, currency = "USD") {
  return `${currency} ${Number(n).toFixed(2)}`;
}

export function bagTypeLabel(bagType, count) {
  if (bagType === "large_bag") return count === 1 ? "large bag" : "large bags";
  return count === 1 ? "carry-on" : "carry-ons";
}
