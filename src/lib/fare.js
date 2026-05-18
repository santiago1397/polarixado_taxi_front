export const VEHICLE_TYPES = {
  uber_x: { label: "Uber X", seats: 4, icon: "🚗" },
  uber_xl: { label: "Uber XL", seats: 6, icon: "🚐" },
};

export function computeFare(distanceKm, config, vehicleType = "uber_x") {
  const isXl = vehicleType === "uber_xl";
  const baseFare = isXl ? config.baseFareXl : config.baseFare;
  const perKm = isXl ? config.perKmXl : config.perKm;
  const currency = config.currency || "USD";

  const base = Number(baseFare);
  const perKmTotal = Number((distanceKm * Number(perKm)).toFixed(2));
  const total = Number((base + perKmTotal).toFixed(2));
  return { base, perKmTotal, total, currency };
}

export function fmtMoney(n, currency = "USD") {
  return `${currency} ${Number(n).toFixed(2)}`;
}
