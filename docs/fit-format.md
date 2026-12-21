# The FIT format and how we work with it

## What FIT is

FIT (Flexible and Interoperable Data Transfer) is Garmin's binary format for fitness data. A file is laid out as follows:

- **Header**, 12–14 bytes: size, protocol version, data length, `.FIT` signature, header CRC.
- **Messages** of two kinds: *definition messages* (describe field structure: type, size, byte order) and *data messages* (the actual data, referencing a definition by local message type).
- **CRC-16** of the file in the last 2 bytes.

Encoding quirks: coordinates are stored in *semicircles* (`degrees = semicircles × 180 / 2³¹`), timestamps are seconds since 31.12.1989 UTC, and numbers can be little- or big-endian (set in the definition message).

Message types found in our files: `fileId`, `deviceInfo`, `software`, `record` (per-second points: speed, coordinates, heart rate, cadence, temperature, altitude, grade), `session` (workout summary), `activity`.

## Reading and writing

We use the official `@garmin/fitsdk` (JavaScript SDK, includes both `Decoder` and `Encoder`).

**Reading** — `packages/refit-core/src/fit/read-fit.ts`. Checks the signature (`isFIT()`) and CRC (`checkIntegrity()`), then decodes. Key point: besides the grouped messages (`messages.recordMesgs` etc.), we use `mesgListener` to collect **all messages in their original order** (`OrderedMesg[]`) — this is the list that gets written back, so message order in the output file matches the input.

**Writing** — `packages/refit-core/src/fit/write-fit.ts`. `Encoder` accepts messages in exactly the format that `Decoder` produces (camelCase fields, `Date` for time, semicircles for coordinates), builds the definition messages itself, and computes the CRC.

The encoder in SDK 21.208 writes the protocol byte as `0x02`. ReFit corrects it to `0x20` for FIT 2.0 and updates the header CRC.

**Message numbers** — `packages/refit-core/src/fit/mesg-nums.ts`: the `RECORD_MESG_NUM` and `SESSION_MESG_NUM` constants from `Profile.MesgNum`.

## Ride totals

`rideTotals(fit)` sums elapsed time, timer time and distance across sessions. If any session lacks a field, ReFit uses a fallback for that field.

- ReFit uses the last available cumulative distance.
- ReFit uses the activity timer total or calculates timer time from start and stop events.
- If the file lacks both, ReFit uses elapsed time. If records have gaps over 10 seconds, it subtracts those gaps from the record span.
- Without elapsed time, ReFit uses the greater of the record span and the available timer time.

ReFit limits timer time to elapsed time. These calculations leave the FIT data unchanged.

## File modification principles

- GPS cleaning keeps each record: for a rejected GPS point only `positionLat`/`positionLong` are erased, while heart rate, cadence, temperature and the rest stay. Viewers handle records without coordinates just fine.
- During GPS cleaning, fields written by the device (`distance`, `speed`, altitude) are not recomputed.
- `applyEnhancements` writes estimated watts to `record.power`. It keeps the original power where an estimate is unavailable.
- ReFit calculates `avgPower`, `maxPower` and `normalizedPower` from the output records of each affected lap and session. It removes the previous normalized power if the new interval lacks a complete window. See [power estimation](power-estimation.md).
- If a caller supplies only `powerStats` and sets `powers` to `null`, ReFit applies those statistics to each session.

## Trimming a ride

`trimFit(ordered, start, end)` keeps records within an inclusive time interval. The interval must contain at least two distinct record timestamps.
ReFit keeps sensor readings and subtracts the first retained distance. If the selection includes the original session start before the first distance sample, ReFit keeps the distance to that sample.
ReFit uses linear interpolation for cumulative distance at a lap or session boundary between samples.
During trim and power export, the next retained lap or session owns a sample on a shared boundary. The last interval includes its final sample.

ReFit clips timer events and updates lap, session and activity summaries. It also updates the file creation time to the start of the interval.
Some MyWhoosh summaries use the start time as their timestamp. ReFit uses the start time plus the reported elapsed time to recover the end.
If a summary lacks the start time, ReFit subtracts the reported elapsed time from the end time.
For a partial lap or session, it recalculates distance, elapsed time and available sensor statistics. It omits unsupported totals, such as calories, for partial intervals.
ReFit writes only the enhanced speed field when a speed exceeds the range of the legacy 16-bit field.

ReFit keeps reported durations for complete intervals. It uses timer events in chronological order for partial intervals and missing timer durations.
Without events, it uses the original ratio of timer time to elapsed time. It derives missing elapsed time from the timestamps. Without a ratio, it uses elapsed time.

## Known round-trip limitations

- **Unknown messages** (vendor-specific ones not described in the SDK profile) are dropped on rewrite — the decoder runs with `includeUnknownData: false`.
- **Developer fields** (custom fields from third-party sensors) are not carried over yet: the encoder needs `developerDataIdMesg`/`fieldDescriptionMesg` for them. Our Magene files don't have any; for the product this needs finishing.
- The decoder expands component fields (e.g. `enhancedSpeed`), so the output file may differ from the input in size even with identical data.
