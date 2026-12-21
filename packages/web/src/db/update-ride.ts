import { openRidesDb } from "./open-rides-db";
import type { RideRow } from "./ride-row";

export async function updateRide(row: RideRow): Promise<void> {
  const db = await openRidesDb();
  try {
    const tx = db.transaction("rides", "readwrite");
    tx.objectStore("rides").put(row);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
