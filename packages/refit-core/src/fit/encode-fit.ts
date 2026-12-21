import { CrcCalculator, Encoder } from "@garmin/fitsdk";

import type { OrderedMesg } from "./ordered-mesg.js";

export function encodeFit(ordered: OrderedMesg[]): Uint8Array {
  const encoder = new Encoder();
  for (const { mesgNum, mesg } of ordered) {
    encoder.onMesg(mesgNum, mesg);
  }
  const bytes = encoder.close();
  // SDK 21.208 writes the FIT 2.0 major version in the low nibble.
  if (bytes[1] === 0x02) {
    bytes[1] = 0x20;
    const headerCrcOffset = bytes[0] - 2;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    view.setUint16(
      headerCrcOffset,
      CrcCalculator.calculateCRC(bytes, 0, headerCrcOffset),
      true,
    );
    // The header with its CRC still contributes zero to the file CRC.
  }
  return bytes;
}
