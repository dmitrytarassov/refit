export const RIDE_INPUT_LIMITS = {
  riderKg: { min: 30, max: 200, step: 0.5 },
  bikeKg: { min: 3, max: 30, step: 0.1 },
  gearKg: { min: 0, max: 30, step: 0.1 },
  bottleMl: { min: 100, max: 3000, step: 50 },
  ftp: { min: 50, max: 600, step: 1 },
} as const;

export const MASS_FIELDS = ["riderKg", "bikeKg", "gearKg"] as const;
