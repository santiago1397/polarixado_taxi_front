import { Car, CarFront, Bus, Truck, Luggage, Briefcase, Crown } from "lucide-react";

const VEHICLE_ICON = {
  UBER_X: Car,
  UBER_COMFORT: CarFront,
  UBER_XL: Bus,
  UBER_XXL: Truck,
  BLACK_CAR: Crown,
};

export function VehicleIcon({ tierKey, ...props }) {
  const Icon = VEHICLE_ICON[tierKey] || Car;
  return <Icon {...props} />;
}

export function BagIcon({ bagType, ...props }) {
  const Icon = bagType === "large_bag" ? Luggage : Briefcase;
  return <Icon {...props} />;
}
