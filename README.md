# ReFit

ReFit takes a `.fit` cycling activity from a bike computer, cleans GPS outliers from the track, optionally smooths it, enriches it with physics-based estimated power, and writes a valid `.fit` back — one that Strava and Garmin Connect understand. It ships as a web app and a CLI on top of the same computation core, which is also published to npm as [`refit-core`](https://www.npmjs.com/package/refit-core).

Runtime and package manager: [bun](https://bun.sh). No backend anywhere: the web app runs the whole pipeline in the browser.

## Web app

```bash
bun install
bun run dev
```

Drop a `.fit` file onto the upload zone and get a dashboard: power / heart rate / cadence / elevation charts, a full-width route map (Leaflet + OSM), power curve, Coggan power zones, estimated FTP, TSS, and a data-quality report of the cleaning pipeline. **Download enhanced** lets you pick what gets written (cleaned coordinates, estimated power) and saves `<name>.enhanced.fit`; if the ride has power from a real power meter, the original values are kept unless you explicitly opt in.

Use the scissors in the ride header to trim the start or end. The dialog shows the original and selected durations. Its legend switches grade, power and speed on the same chart. Saving updates the dashboard and the ride in History. Every download uses this trim, including downloads with both enhancements off.


- **History** — every processed ride is saved locally to IndexedDB (file + precomputed metrics); no accounts, no server.
- **Ride settings** — riding position (CdA) and rolling-resistance parameters (surface / tires / pressure) are editable per ride under the file card; metrics recompute and persist on the fly. The last used values become defaults for the next ride (also editable on the **Settings** page).
- **Help** — the same formulas as below, rendered in-app.
- **Workout planner** (preview) — assemble a structured workout from zone / ramp / free-ride / repeat blocks, or paste a trainer-app text export, see it as zone-colored steps over time with FTP / weight inputs and the planned TSS, undo / redo, save it locally and download it as a `.zwo` for Zwift / MyWhoosh ([docs/workout-planner.md](docs/workout-planner.md)).

Details: [docs/web-app.md](docs/web-app.md), [docs/history-storage.md](docs/history-storage.md), [docs/theme.md](docs/theme.md).

## CLI

```bash
bun run cli <file.fit> [flags]
```

Runs from the repository (the CLI is not on npm yet). Writes `<name>.out.fit` next to the input and prints a cleaning/power report.

| Flag | Values | Default | Effect |
| --- | --- | --- | --- |
| `--smooth` | — | off | replace accepted coordinates with smoothed ones (Kalman/RTS) |
| `--power` | — | off | estimate power and write it into the file |
| `--bike-mass` | kg | 8 | bike mass |
| `--rider-mass` | kg | 82 | rider mass |
| `--gear-mass` | kg | 2 | gear mass — everything the rider carries (helmet, shoes, phone, bike computer…) |
| `--bottles` | ml,ml,… | none | bottle volumes, counted full for the whole ride (1 L ≈ 1 kg) |
| `--cda` | `auto` \| `tops` \| `hoods` \| `drops` \| `aero` | `auto` | riding position; `auto`: `hoods` below 33 km/h, `drops` above, blended over 4 km/h |
| `--surface` | `good-asphalt` \| `rough-asphalt` \| `gravel` | `good-asphalt` | surface (Crr base) |
| `--tires` | `road` \| `endurance` \| `gravel` \| `mtb` | `road` | tire type (Crr multiplier) |
| `--pressure` | `high` \| `medium` \| `low` | `high` | pressure (Crr multiplier) |

Details: [docs/cli.md](docs/cli.md).

## Use as a library

```bash
bun add refit-core   # or: npm install refit-core
```

```ts
import { cleanTrack, estimatePower } from "refit-core";
import { applyEnhancements } from "refit-core/fit";
import { readFit, writeFit } from "refit-core/node";

const { ordered, messages } = readFit("ride.fit");
const records = messages.recordMesgs ?? [];
const { verdicts } = cleanTrack(records);
const powers = estimatePower(records, {
  mass: { bikeKg: 8, riderKg: 82 },
  cda: "auto",
  crr: { surface: "good-asphalt", tires: "road", pressure: "high" },
});
applyEnhancements(ordered, {
  verdicts,
  smooth: true,
  powers,
  powerStats: null,
});
writeFit("ride.out.fit", ordered);
```

ESM, typed, no UI: `refit-core` is the pure pipeline and metrics, `refit-core/fit` adds the Garmin SDK for decode/encode, `refit-core/node` adds `node:fs` helpers. In the browser use `decodeFit(new Uint8Array(await file.arrayBuffer()))` from `refit-core/fit`. Details: [docs/library.md](docs/library.md).

## The formulas

ReFit uses recorded watts when available, including zero. The model supplies missing values.
The graphs keep recorded and estimated watts separate.
If you select power export, ReFit writes estimates where available and updates each affected lap and session from its own records.

### GPS track cleaning

ReFit skips fixes with invalid coordinates or timestamps. Each filter checks the fixes that the previous filter accepted.
An azimuthal equidistant projection preserves spherical distances from the first valid fix, including across the antimeridian and poles.
ReFit removes only the coordinates of rejected fixes.

```
GPS points → speed gate → Hampel → Kalman + RTS → verdicts
```

**1. Speed gate** — physical plausibility against the last *accepted* point:

```
reject if  D > max(k · v · Δt, D_min)        k = 2, D_min = 10 m
```

The gate ignores negative and nonfinite speeds. It uses enhanced speed, regular speed, the last accepted speed or 10 m/s, in that order.
It limits speed to 30 m/s. If it rejects the second and third fixes, it tries again from the second fix.
The retry includes the first fix in its rejection count. The gate uses the retry only if it rejects fewer fixes overall.

**2. Hampel filter** — robust statistics, no trust in device speed. Implied speed (distance to last accepted / Δt) vs the rolling median over a ±5-point window:

```
σ = 1.4826 · MAD                             (σ ≥ 1 m/s)
reject if  v_implied − median > 6σ           (one-sided: only "too fast")
```

**3. Kalman filter + RTS** — state `[x, y, vx, vy]`, constant-velocity model with acceleration noise σ_a = 1 m/s², GPS noise σ_gps = 6 m. Gating by Mahalanobis distance:

```
reject if  d² > 13.82                        (χ², 2 DoF ≈ 99.9%)
```

The filter starts a new segment at the fifth consecutive fix beyond the gate or after a gap longer than 60 s.
It applies a backward Rauch–Tung–Striebel pass to each segment. The CLI writes the smoothed coordinates with `--smooth`.

Details: [docs/track-cleaning.md](docs/track-cleaning.md).

### Power model

```
P = (F_gravity + F_rolling + F_aero + F_inertia) · v / η

F_gravity = m · g · sin(θ)          θ = atan(grade / 100)
F_rolling = Crr · m · g · cos(θ)
F_aero    = ½ · ρ · CdA · v²
F_inertia = m · a
η         = 0.975                   (chain + bearings)
```

ReFit limits estimated power to 0–2000 W. It assigns zero at zero cadence or below 0.5 m/s.
The barometric formula uses temperature and altitude for air density. The model interpolates missing values within each continuous segment.

- ReFit starts a new segment at a missing or non-increasing timestamp or a gap longer than 10 seconds.
- A two-sided Hampel filter replaces speed outliers with the median over ±5 records. Its threshold is 5σ, with σ = max(1.4826 · MAD, 0.5 m/s).
- A three-point median removes isolated dips and spikes. The model limits acceleration from neighboring filtered speeds to ±3 m/s².
- The model prefers device grade. Otherwise it divides elevation change by distance over ±5 records with at least 5 m of travel.
- The model uses a flat grade when both sources lack data.

CdA by position: tops 0.40, hoods 0.32, drops 0.28, aero 0.23 m². Rolling resistance:

```
Crr = base(surface) · k(tires) · k(pressure)
base: good asphalt 0.0045 · rough asphalt 0.006 · gravel 0.010
tires: road 1.0 · endurance 1.1 · gravel 1.25 · mtb 1.5
pressure: high 0.9 · medium 1.0 · low 1.2
```

Expected accuracy on a solo ride in calm weather: ±10–15% (wind and drafting are invisible to the model). Details: [docs/power-estimation.md](docs/power-estimation.md).

### Metrics

```
NP  = ⁴√( mean( P̄₃₀ₛ⁴ ) )            30-s rolling average → 4th power → mean → 4th root

FTP estimate = max( 0.95 · P₂₀,
           (1200 · P₂₀ − 300 · P₅) / 900,    Critical Power (Monod, 5/20-min points)
           P₆₀ )

TSS = t · (NP / FTP)² / 36            t — timer time, seconds
```

ReFit calculates average power, NP and the power curve at one-second intervals. For gaps up to 10 seconds, the previous power continues until the next sample.
Longer gaps and missing watts interrupt the effort. NP requires a complete 30-second window. Each curve point uses the best average for its own duration.

The app needs positive power over 20 continuous minutes to estimate FTP. The estimate can err in either direction.
Manual FTP in Settings takes precedence for zones, Intensity Factor (NP / FTP) and TSS.
The app sums timer time and distance across sessions. If timer totals are missing, ReFit checks timer events.
Without events or totals, it uses elapsed time or excludes gaps over 10 seconds from the record span.
Zone time excludes gaps longer than 10 seconds.
The upper zone limits are 55, 75, 90, 105, 120 and 150% of FTP.

The [planner](docs/workout-planner.md) sums seconds × target² / 36 across steps, with targets as fractions of FTP.
For a linear ramp it uses (a² + ab + b²) / 3 for the mean squared target. Free riding adds no planned load.

The Data Quality card shows `round(100 × accepted GPS points / usable GPS points)`.
Usable points have valid coordinates and timestamps. ReFit omits the score if the ride has no usable points.

Details: [docs/ftp-estimation.md](docs/ftp-estimation.md).

## Project layout

A bun workspaces monorepo:

```
packages/refit-core/  — all computation (FIT I/O, geo, filters, pipeline, power); npm package `refit-core`
packages/refit-cli/   — argument parsing and orchestration on top of refit-core (private for now)
packages/web/         — Vite + React web app on top of refit-core
docs/                 — documentation, start with docs/architecture.md
```

### Example files

The empty dashboard offers two sample rides (opened without saving to History):

- **Demo ride — Magene C406** (`packages/web/public/examples/`) — the author's own real outdoor recording, shipped with the app for demo purposes.
- **Garmin example** — `WithGearChangeData.fit` from Garmin's [fit-javascript-sdk](https://github.com/garmin/fit-javascript-sdk/tree/main/test/data) (© Garmin International, Inc., [FIT Protocol License](https://github.com/garmin/fit-javascript-sdk/blob/main/LICENSE.txt)). It is **not** redistributed in this repository — the app fetches it from Garmin's GitHub at click time.

Dependency direction is one-way: `refit-cli` and `web` depend on `refit-core` through its package entries; `refit-core` depends on nothing in the repository.

## Development

```bash
bun install
bun run dev        # web app with HMR (reads refit-core from source, no build needed)
bun test           # refit-core test suite
bun run typecheck  # tsc -b over all packages
bun run lint       # eslint
bun run build      # builds every package: refit-core dist/ + the web app
bun run cli ride.fit --power
```

Releasing `refit-core` to npm: [docs/publishing.md](docs/publishing.md).

## License

[MIT](LICENSE). FIT decoding and encoding use [`@garmin/fitsdk`](https://www.npmjs.com/package/@garmin/fitsdk) under Garmin's proprietary [FIT Protocol License](https://github.com/garmin/fit-javascript-sdk/blob/main/LICENSE.txt); neither this repository nor the `refit-core` package redistributes Garmin code — the SDK is an npm dependency every consumer installs from Garmin's own package (details in [docs/library.md](docs/library.md#licensing)). The Garmin sample referenced by the example button is © Garmin under the same license — it is fetched from Garmin's repository at runtime, not distributed here.
