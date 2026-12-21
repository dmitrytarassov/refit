import { decodeFit, encodeFit, trimFit } from "refit-core/fit";

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { buildRideRow } from "../../src/db/build-ride-row";
import { buildDownloadFile } from "../../src/fit/build-download-file";
import { decodeActivity } from "../../src/fit/decode-activity";
import { POWER_DEFAULTS } from "../../src/fit/power-defaults";

async function checkTrimDownload(): Promise<void> {
  const demo = new URL(
    "../../public/examples/MAGENE_C406_2026-08-04_075249_50559196_1785825837.fit",
    import.meta.url,
  );
  const fit = decodeFit(new Uint8Array(await readFile(demo)));
  const records = fit.messages.recordMesgs;
  const session = fit.messages.sessionMesgs[0];
  for (const [start, end] of [
    [session.startTime, records[500].timestamp],
    [records[100].timestamp, session.timestamp],
  ]) {
    const trimmed = decodeFit(encodeFit(trimFit(fit.ordered, start, end)));
    assert.equal(
      trimmed.messages.sessionMesgs[0].totalElapsedTime,
      (+end - +start) / 1000,
    );
  }
  const saved = new Uint8Array(
    encodeFit(
      trimFit(fit.ordered, records[100].timestamp, records[500].timestamp),
    ),
  ).buffer;
  const activity = await decodeActivity(saved, "ride.fit", POWER_DEFAULTS);
  const row = buildRideRow({ ...activity, title: "Morning ride" });
  assert.equal(row.file, saved);
  assert.equal(row.title, "Morning ride");
  assert.equal(
    row.durationSec,
    (+records[500].timestamp - +records[100].timestamp) / 1000,
  );
  assert.ok(
    Math.abs(row.distanceM - (records[500].distance - records[100].distance)) <
      0.005,
  );
  assert.equal(
    await buildDownloadFile(activity, { coordinates: false, power: false }),
    saved,
  );
  for (const coordinates of [true, false]) {
    for (const power of [true, false]) {
      const file = decodeFit(
        new Uint8Array(
          await buildDownloadFile(activity, { coordinates, power }),
        ),
      );
      assert.deepEqual(file.errors, []);
      assert.equal(file.messages.recordMesgs.length, 401);
      assert.deepEqual(
        file.messages.recordMesgs.at(-1).timestamp,
        records[500].timestamp,
      );
    }
  }
}

await checkTrimDownload();
