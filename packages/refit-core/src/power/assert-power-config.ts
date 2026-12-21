import { assertAutoCdaConfig } from "./assert-auto-cda-config.js";
import type { MassConfig } from "./mass-config.js";
import type { PowerConfig } from "./power-config.js";
import { resolveCda } from "./resolve-cda.js";
import { resolveCrr } from "./resolve-crr.js";
import { totalMassKg } from "./total-mass.js";

function assertMass(mass: MassConfig): void {
  if (
    !(mass.bikeKg > 0 && mass.riderKg > 0 && (mass.gearKg ?? 0) >= 0) ||
    mass.bottlesMl?.some((ml) => !(ml >= 0)) ||
    !Number.isFinite(totalMassKg(mass))
  ) {
    throw new RangeError(
      "Use positive bike and rider masses and nonnegative gear mass and bottle volumes. All values must be finite.",
    );
  }
}

export function assertPowerConfig(cfg: PowerConfig): void {
  const { mass, cda, drivetrainEfficiency } = cfg;
  assertMass(mass);
  if (
    drivetrainEfficiency != null &&
    !(drivetrainEfficiency > 0 && drivetrainEfficiency <= 1)
  ) {
    throw new RangeError(
      "Set drivetrain efficiency above zero and at most one.",
    );
  }
  if (typeof cda === "object") {
    assertAutoCdaConfig(cda);
  }
  const area = resolveCda(cda, 0);
  if (
    !Number.isFinite(area) ||
    area <= 0 ||
    !Number.isFinite(resolveCrr(cfg.crr))
  ) {
    throw new RangeError(
      "Use a positive, finite CdA and valid rolling resistance settings.",
    );
  }
}
