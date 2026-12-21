import {
  decodeFit,
  encodeFit,
  RECORD_MESG_NUM,
  SESSION_MESG_NUM,
} from "refit-core/fit";

import assert from "node:assert/strict";

import { buildRideRow } from "../../src/db/build-ride-row";
import { summarizeRides } from "../../src/db/list-rides";
import { buildDownloadFile } from "../../src/fit/build-download-file";
import { decodeActivity } from "../../src/fit/decode-activity";
import { POWER_DEFAULTS } from "../../src/fit/power-defaults";

async function checkMetrics(): Promise<void> {
  const at = (t: number): Date => new Date(Date.UTC(2025, 0, 1) + t * 1000);
  const records = Array.from({ length: 1200 }, (_, i) => ({
    mesgNum: RECORD_MESG_NUM,
    mesg: {
      timestamp: at(i),
      speed: i === 100 ? 40 : 10,
      distance: 10 * i,
      power: 250,
    },
  }));
  const sessions = [0, 600].map((t) => ({
    mesgNum: SESSION_MESG_NUM,
    mesg: {
      startTime: at(t),
      timestamp: at(t + 600),
      totalDistance: 6000,
      totalElapsedTime: 600,
      totalTimerTime: 540,
    },
  }));
  const bytes = new Uint8Array(encodeFit([...records, ...sessions])).buffer;
  const activity = await decodeActivity(bytes, "meter.fit", POWER_DEFAULTS);
  const row = buildRideRow(activity);
  assert.equal(row.avgPower, 250);
  assert.equal(row.normalizedPower, 250);
  assert.equal(row.ftpWatts, 250);
  assert.equal(row.tss, 30);
  assert.equal(row.durationSec, 1200);
  assert.equal(row.timerSec, 1080);
  assert.equal(row.distanceM, 12000);
  assert.equal(activity.speeds[100], 10);
  assert.notEqual(activity.powers[100], 250);
  const download = await buildDownloadFile(activity, {
    coordinates: false,
    power: true,
  });
  const exported = decodeFit(new Uint8Array(download));
  assert.equal(exported.messages.sessionMesgs[0].avgPower, activity.powers[0]);
  assert.equal(activity.records[0].power, 250);
  const legacy = {
    ...row,
    id: 8,
    createdAt: 123,
    title: "Sprint",
    timerSec: undefined,
    avgPower: 120,
    normalizedPower: 160,
    tss: 50,
  };
  const [unreadable, refreshed, cached] = await summarizeRides([
    { ...legacy, id: 7, file: new ArrayBuffer(0) },
    legacy,
    { ...row, id: 9, file: new ArrayBuffer(0) },
  ]);
  assert.equal(unreadable.id, 7);
  assert.equal(unreadable.normalizedPower, undefined);
  assert.equal(refreshed.avgPower, 250);
  assert.equal(refreshed.normalizedPower, 250);
  assert.equal(refreshed.tss, 30);
  assert.equal(refreshed.timerSec, 1080);
  assert.equal(refreshed.createdAt, 123);
  assert.equal(refreshed.title, "Sprint");
  assert.equal(refreshed.id, 8);
  assert.equal("file" in refreshed, false);
  assert.equal(legacy.avgPower, 120);
  assert.equal(cached.avgPower, 250);

  const short = new Uint8Array(encodeFit(records.slice(0, 30))).buffer;
  const noSession = buildRideRow(
    await decodeActivity(short, "records.fit", POWER_DEFAULTS),
  );
  assert.equal(noSession.distanceM, 290);
  assert.equal(noSession.timerSec, 29);
  assert.equal(noSession.ftpWatts, undefined);
}
await checkMetrics();
