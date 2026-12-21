# FTP estimation

Functional threshold power (FTP) sets the reference for intensity, training load and power zones.
The app uses your [manual FTP](history-storage.md) when you set it. Otherwise it estimates FTP from the current ride.

## Power curve

The curve gives the best average power for each duration in `CURVE_DURATIONS_SEC`.
ReFit evaluates each duration independently and rounds the result to whole watts.
For example, the sequence 300, 0, 300 W has a best two-second average of 150 W and a three-second average of 200 W.

ReFit uses the same [power samples](power-estimation.md#power-samples) for the curve, average power and Normalized Power (NP).
Only a continuous segment can supply an effort. A pause cannot turn two ten-minute efforts into a twenty-minute effort.

## Method

The function `estimateFtp(curve)` needs positive, finite power over 20 minutes.
It selects the largest available candidate and rounds it to whole watts.
It returns `null` if it lacks the required effort or the result rounds to zero.

| Candidate | Formula | Method |
| --- | --- | --- |
| 95% of the best 20 minutes | 0.95 · P₂₀ | `twenty-min` |
| Critical power from the 5- and 20-minute efforts | (1200 · P₂₀ − 300 · P₅) / 900 | `critical-power` |
| Best hour | P₆₀ | `best-hour` |

The result can differ from your actual FTP in either direction.
An easy ride can give a low estimate. Errors in measured or estimated watts can also change the result.
For example, a low P₅ increases the critical power candidate when P₂₀ stays constant.
The formula therefore gives no guaranteed lower bound.

## How the app uses FTP

- **Intensity Factor (IF)** equals NP / FTP.
- **Training Stress Score (TSS)** equals timer seconds · NP² / (36 · FTP²). ReFit rounds the result once. An hour at FTP gives 100 TSS.
- **Power zones** use inclusive upper limits at 55, 75, 90, 105, 120 and 150% of FTP. Z7 contains higher values.

The app sums the [timer durations](web-app.md#data-flow) for the ride. It needs both NP and FTP to show TSS or IF.
A low FTP increases both results. A high FTP decreases them.
The [workout planner](workout-planner.md) calculates planned TSS from step targets.

Zone time uses the power at the start of each interval between records. It excludes intervals longer than 10 seconds and intervals without power.
The final record has no following interval. Fractions use the sum of all eligible intervals.
