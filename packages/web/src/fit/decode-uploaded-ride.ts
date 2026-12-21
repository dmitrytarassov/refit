import { decodeActivity } from "./decode-activity";

import type { Activity } from "../types/activity";
import type { RideSettings } from "../types/ride-settings";

export async function decodeUploadedRide(
  upload: ArrayBuffer,
  fileName: string,
  settings: RideSettings,
  savedFile?: ArrayBuffer,
): Promise<Activity> {
  const activity = await decodeActivity(
    savedFile ?? upload,
    fileName,
    settings,
  );
  const { messages } = activity.fit;
  if (
    savedFile &&
    new Uint8Array(savedFile)[1] === 0x02 &&
    messages.activityMesgs?.[0]?.numSessions === 0 &&
    !messages.sessionMesgs?.length
  ) {
    const original = await decodeActivity(upload, fileName, settings);
    if (original.fit.messages.sessionMesgs?.length) {
      return original;
    }
  }
  return activity;
}
