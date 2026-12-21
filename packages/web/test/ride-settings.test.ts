import { expect, spyOn, test } from "bun:test";

import { getManualFtp } from "../src/db/get-manual-ftp";
import { getMassSettings } from "../src/db/get-mass-settings";
import * as db from "../src/db/open-rides-db";
import { resolveRideSettings } from "../src/db/resolve-ride-settings";
import { POWER_DEFAULTS } from "../src/fit/power-defaults";

function settingsDb(values: Map<string, unknown>): IDBDatabase {
  return {
    transaction(_store: string, mode: string) {
      expect(mode).toBe("readonly");
      return {
        objectStore: () => ({
          get(key: string) {
            const request = { result: values.get(key), onsuccess: () => {} };
            queueMicrotask(() => request.onsuccess());
            return request;
          },
        }),
      };
    },
    close() {},
  } as unknown as IDBDatabase;
}

test("invalid saved values do not enter calculations or trigger a write", async () => {
  const values = new Map<string, unknown>();
  const open = spyOn(db, "openRidesDb").mockResolvedValue(settingsDb(values));
  try {
    for (const ftp of [0, 49, 601, Infinity, NaN, "100"]) {
      values.set("ftp", ftp);
      expect(await getManualFtp()).toBeNull();
    }
    for (const ftp of [50, 250, 600]) {
      values.set("ftp", ftp);
      expect(await getManualFtp()).toBe(ftp);
    }
    const mass = { riderKg: 80, bikeKg: 7 };
    for (const invalid of [
      { riderKg: 29 },
      { riderKg: 201 },
      { bikeKg: 2 },
      { bikeKg: 31 },
      { gearKg: -1 },
      { gearKg: 31 },
      { gearKg: Infinity },
      { bottlesMl: [500, 99] },
      { bottlesMl: [3001] },
      { bottlesMl: "500" },
    ]) {
      values.set("mass", { ...mass, ...invalid });
      expect(await getMassSettings()).toBeNull();
    }
    const ride = { ...POWER_DEFAULTS, mass: { ...mass, riderKg: 0 } };
    expect((await resolveRideSettings(ride)).mass).toBeUndefined();
    values.set("mass", mass);
    expect((await resolveRideSettings(ride)).mass).toEqual(mass);
    expect(ride.mass.riderKg).toBe(0);
    for (const limits of [
      { riderKg: 30, bikeKg: 3, gearKg: 0, bottlesMl: [100] },
      { riderKg: 200, bikeKg: 30, gearKg: 30, bottlesMl: [3000] },
      { riderKg: 68.5, bikeKg: 8.2 },
    ]) {
      const valid = { ...POWER_DEFAULTS, mass: limits };
      expect((await resolveRideSettings(valid)).mass).toEqual(limits);
    }
  } finally {
    open.mockRestore();
  }
});
