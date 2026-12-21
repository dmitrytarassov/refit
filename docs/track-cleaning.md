# GPS track cleaning

## The problem

GPS receivers can report incorrect positions after a cold start or a loss of satellite contact.
See the [reference ride](#results-on-the-reference-file) for the effect on recorded distances.

## Pipeline

Orchestration — `packages/refit-core/src/pipeline/clean-track.ts`. Three filters, from cheap to smart; each sees only the points that survived the previous ones, and each can be disabled independently (`PipelineConfig`, field = `false`):

```
GPS points → speed gate → Hampel → Kalman + RTS → verdicts
```

The pipeline skips fixes with an invalid timestamp or coordinates outside the FIT geographic range.
The first valid fix sets the origin of a local azimuthal equidistant projection (`packages/refit-core/src/geo/create-projection.ts`).
The projection preserves spherical distances from the origin with an Earth radius of 6,371,000 m.
Distances between other points are approximations.
The projection handles tracks across the antimeridian and the poles.
The inverse projection returns longitudes in [−180°, 180°).
The encoder uses −180° if rounding near +180° would produce the reserved FIT value or exceed the signed range.

The result is a `Verdict` per GPS point: `accepted` (plus smoothed coordinates, if Kalman is enabled) or `rejected` with the filter's name, plus a report with rejection counts per stage.

The Data Quality card shows `round(100 × accepted / withGps)`.
The denominator includes only fixes with valid coordinates and timestamps.
The card omits the score if there are no such fixes.

## Stage 1: speed gate (`packages/refit-core/src/filters/speed-gate.ts`)

The classic physical-reachability filter. A point is rejected if it is farther from the **last accepted** point than the device-reported speed allows:

```
distance > max(k · v · Δt, minimum)
```

Three deliberate decisions:

- Comparison against the last *accepted* point, not the previous one: the threshold grows with accumulated Δt, so a run of consecutive outliers can't "drag" each other through.
- Speed is capped from above (`maxPlausibleSpeedMps`): if a GPS glitch corrupted the speed too, an inflated threshold won't let the outlier through.
- A floor on the threshold in meters — so that at stops (v ≈ 0) honest GPS noise isn't rejected.

The gate uses the enhanced speed, then the regular speed, then the last accepted speed, then the configured fallback.
It ignores negative and nonfinite speeds.

An isolated first fix can cause the gate to reject the rest of the ride.
If the gate rejects the second and third fixes, it tries again once with the second fix as the projection origin.
The retry counts the first fix as a rejection.
The pipeline uses the retry only if it rejects fewer fixes in total.

| Parameter | Default | Meaning |
| --- | --- | --- |
| `toleranceFactor` | 2 | multiplier on v·Δt (GPS noise, speed quantization) |
| `minThresholdM` | 10 | threshold floor, m |
| `fallbackSpeedMps` | 10 | speed to use if the device didn't record it |
| `maxPlausibleSpeedMps` | 30 | ceiling of trust in the device speed, m/s |

## Stage 2: Hampel filter (`packages/refit-core/src/filters/hampel.ts`)

Robust statistics with no trust in the device speed: the track judges itself. For each point, an "implied speed" is computed (distance to the last accepted point / Δt) and compared against the rolling median of implied speeds in a window. Deviation is measured in robust sigmas (σ = 1.4826 · MAD — median absolute deviation; tolerates up to 50% garbage in the window).

The filter is one-sided: only "too fast" is rejected — an outlier teleports a point away; riding slower than the median is fine.

| Parameter | Default | Meaning |
| --- | --- | --- |
| `windowHalf` | 5 | statistics half-window |
| `nSigmas` | 6 | threshold in robust sigmas |
| `minSigmaMps` | 1 | sigma floor — protection against MAD ≈ 0 on uniform stretches |

## Stage 3: Kalman filter + RTS (`packages/refit-core/src/filters/kalman-rts.ts`)

Model-based filtering. State `[x, y, vx, vy]`, constant-velocity model with white acceleration noise; measurements are GPS position only.

- **Rejection**: a measurement with a Mahalanobis distance from the prediction greater than `gateChi2` (χ² for 2 degrees of freedom; 13.82 ≈ 99.9%) doesn't update the state. Prediction uncertainty grows with Δt, so the "gate" widens on its own until the honest track comes back inside it.
- **Reinitialization**. The filter starts a new segment when the number of consecutive fixes beyond the gate reaches `maxConsecutiveRejects`. It accepts that fix. A gap longer than `gapResetS` also starts a new segment.
- **Smoothing**: for each completed segment — a Rauch–Tung–Striebel backward pass (`kalman-smooth.ts`). Processing is offline, so every estimate uses the whole track, not just the past. Smoothed coordinates go into the verdict and are applied with the `--smooth` flag.

| Parameter | Default | Meaning |
| --- | --- | --- |
| `accelSigmaMps2` | 1.0 | acceleration noise; higher — more trust in measurements |
| `gpsSigmaM` | 6 | GPS position noise, m |
| `gateChi2` | 13.82 | χ² rejection threshold (2 DoF, 99.9%) |
| `maxConsecutiveRejects` | 5 | consecutive rejections before reinitialization |
| `gapResetS` | 60 | gap, s, after which a new segment starts |
| `initVelocitySigmaMps` | 15 | initial velocity uncertainty |

Matrix algebra is homegrown (`packages/refit-core/src/mat/`): multiplication, transposition, Gauss–Jordan inversion with pivoting; the matrices are small (up to 4×4), no external dependency needed.

## Results on the reference file

The comparison uses consecutive fixes from the Magene C406 ride.
It divides the spherical distance by the current speed times elapsed time.
The table includes intervals with a current speed of at least 2 m/s.
This cutoff only applies to the comparison.

| Metric | Before | After | After `--smooth` |
| --- | --- | --- | --- |
| Jumps "> 2× expected distance" | 187 | 2 | 0 |
| Worst distance/expected ratio | 47.0 | 2.1 | 1.48 |

The filters reject 382 of 3670 fixes. The speed gate rejects 265, Hampel rejects 117, and Kalman rejects none.
ReFit keeps all 5548 records and removes coordinates from rejected fixes.

## Why not other algorithms

- **Douglas–Peucker** is track simplification (thinning), not cleaning; it would actually keep an outlier as a "significant" point.
- **Moving average over coordinates** smears an outlier onto its neighbors instead of removing it.
- Hampel and Kalman here *are* the standard "serious" tools for this problem (that's how the cleaners in navigation devices and Strava work).
