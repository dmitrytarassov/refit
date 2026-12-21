import { idbRequest } from "./idb-request";
import { openRidesDb } from "./open-rides-db";

import { isRideInput } from "../fit/is-ride-input";

export async function getManualFtp(): Promise<number | null> {
  const db = await openRidesDb();
  const store = db.transaction("settings", "readonly").objectStore("settings");
  const stored: unknown = await idbRequest(store.get("ftp"));
  db.close();
  return isRideInput("ftp", stored) ? stored : null;
}
