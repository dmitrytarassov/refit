import type { MassConfig } from "refit-core";

import { idbRequest } from "./idb-request";
import { isValidMass } from "./is-valid-mass";
import { openRidesDb } from "./open-rides-db";

export async function getMassSettings(): Promise<MassConfig | null> {
  const db = await openRidesDb();
  const store = db.transaction("settings", "readonly").objectStore("settings");
  const stored: unknown = await idbRequest(store.get("mass"));
  db.close();
  return isValidMass(stored) ? stored : null;
}
