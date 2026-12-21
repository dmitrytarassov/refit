export const HELP_EN = {
  title: "How the numbers are made",
  intro:
    "Everything on the dashboard is computed locally in your browser from the raw .fit records — nothing is sent anywhere. Below are the exact models and formulas: how the GPS track is cleaned, how power is estimated, and how the summary metrics are derived.",
  trackCleaning: (
    <>
      <h3>GPS track cleaning</h3>
      <p>
        ReFit skips GPS fixes with invalid coordinates or timestamps. An
        azimuthal equidistant projection preserves spherical distances from the
        first valid fix, including across the antimeridian and poles. Each
        filter checks the fixes that the previous filter accepted. ReFit removes
        only the coordinates of rejected fixes.
      </p>
      <pre className="help-formula">{`GPS points → speed gate → Hampel → Kalman + RTS → verdicts`}</pre>

      <h4>1. Speed gate — physical plausibility</h4>
      <p>
        The gate checks the distance D from the <em>last accepted</em> fix. It
        uses the elapsed time Δt and speed v to calculate the limit.
      </p>
      <pre className="help-formula">{`reject if D > max(k · v · Δt, D_min)`}</pre>
      <p>
        The gate uses k = 2 and a minimum distance of 10 m to allow for GPS
        noise at stops. It ignores negative and nonfinite speeds. The gate uses
        enhanced speed, regular speed, the last accepted speed or 10 m/s, in
        that order. It limits speed to 30 m/s.
      </p>
      <p>
        If the gate rejects the second and third fixes, it tries again from the
        second fix. The retry counts the first fix as a rejection. The gate
        keeps the retry only if it rejects fewer fixes overall.
      </p>

      <h4>2. Hampel filter — robust statistics</h4>
      <p>
        No trust in device speed: the track judges itself. For each point the
        implied speed (distance to last accepted / Δt) is compared to the
        rolling median over a ±5-point window, in robust sigmas:
      </p>
      <pre className="help-formula">{`σ = 1.4826 · MAD          (median absolute deviation, σ ≥ 1 m/s)
reject if v_implied − median > 6σ`}</pre>
      <p>
        The test is one-sided — only &laquo;too fast&raquo; is an outlier;
        riding slower than the median is normal. MAD-based sigma tolerates up to
        50% garbage inside the window.
      </p>

      <h4>3. Kalman filter + RTS smoothing — motion model</h4>
      <p>
        State [x, y, vx, vy], constant-velocity model with white acceleration
        noise (σ_a = 1 m/s²), GPS position noise σ_gps = 6 m. A measurement is
        rejected when its Mahalanobis distance from the prediction exceeds the
        gate:
      </p>
      <pre className="help-formula">{`reject if d² > 13.82          (χ² for 2 DoF ≈ 99.9%)`}</pre>
      <p>
        The gate widens as Δt increases. The filter starts a new segment at the
        fifth consecutive fix beyond the gate or after a gap longer than 60 s.
        It applies a backward Rauch–Tung–Striebel pass to each segment. The CLI
        writes the smoothed coordinates with <code>--smooth</code>.
      </p>
    </>
  ),
  powerModel: (
    <>
      <h3>Power estimation</h3>
      <p>
        Pedal power is the sum of resistive forces times speed, corrected for
        drivetrain efficiency:
      </p>
      <pre className="help-formula">{`P = (F_gravity + F_rolling + F_aero + F_inertia) · v / η

F_gravity = m · g · sin(θ)          θ = atan(grade / 100)
F_rolling = Crr · m · g · cos(θ)
F_aero    = ½ · ρ · CdA · v²
F_inertia = m · a
η         = 0.975                   (chain + bearings)`}</pre>
      <p>
        The model limits estimates to 0–2000 W. It assigns zero when cadence is
        zero or speed falls below 0.5 m/s. Without a valid speed, it leaves
        power empty. Air density uses the recorded temperature and altitude.
        ReFit interpolates missing values within each continuous segment.
      </p>
      <p>
        ReFit starts a new segment at missing or non-increasing timestamps and
        gaps longer than 10 seconds. The Hampel filter replaces outliers with
        the median speed over ±5 records. Its threshold is 5σ, with σ =
        max(1.4826 · MAD, 0.5 m/s). A three-point median removes isolated dips
        and spikes. ReFit calculates acceleration from neighboring filtered
        speeds and limits it to ±3 m/s².
      </p>
      <p>
        The model prefers the recorded grade. Otherwise it divides elevation
        change by distance over ±5 records with at least 5 m of travel. Without
        either source it uses 0%. The default masses are 82 kg for the rider, 8
        kg for the bike and 2 kg for gear. The model counts each bottle as full
        for the entire ride (1 L ≈ 1 kg).
      </p>

      <h4>CdA — riding position</h4>
      <table className="help-table">
        <thead>
          <tr>
            <th>Position</th>
            <th>CdA, m²</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>tops</td>
            <td>0.40</td>
          </tr>
          <tr>
            <td>hoods</td>
            <td>0.32</td>
          </tr>
          <tr>
            <td>drops</td>
            <td>0.28</td>
          </tr>
          <tr>
            <td>aero</td>
            <td>0.23</td>
          </tr>
        </tbody>
      </table>
      <p>
        In auto mode the position is picked per record: above 33 km/h — drops,
        below — hoods (&laquo;at speed you hide from the wind&raquo;). The two
        values are blended over a 4 km/h band around the threshold (0.32 at 31
        km/h, 0.30 at 33, 0.28 at 35), so crossing it does not step the power up
        and down.
      </p>

      <h4>Crr — rolling resistance</h4>
      <p>
        The coefficient is a base value for the surface times tire and pressure
        multipliers:
      </p>
      <pre className="help-formula">{`Crr = base(surface) · k(tires) · k(pressure)`}</pre>
      <table className="help-table">
        <thead>
          <tr>
            <th>Surface (base)</th>
            <th>Crr</th>
            <th>Tires (×)</th>
            <th>k</th>
            <th>Pressure (×)</th>
            <th>k</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>good asphalt</td>
            <td>0.0045</td>
            <td>road</td>
            <td>1.0</td>
            <td>high</td>
            <td>0.9</td>
          </tr>
          <tr>
            <td>rough asphalt</td>
            <td>0.006</td>
            <td>endurance</td>
            <td>1.1</td>
            <td>medium</td>
            <td>1.0</td>
          </tr>
          <tr>
            <td>gravel</td>
            <td>0.010</td>
            <td>gravel</td>
            <td>1.25</td>
            <td>low</td>
            <td>1.2</td>
          </tr>
          <tr>
            <td></td>
            <td></td>
            <td>mtb</td>
            <td>1.5</td>
            <td></td>
            <td></td>
          </tr>
        </tbody>
      </table>
      <p className="help-note">
        Accuracy: wind is the main unavoidable error source (we know ground
        speed, aero depends on air speed), and drafting in a group cuts the aero
        term by 30–40% invisibly to the model. On a solo ride in calm weather
        expect ±10–15% — the level of Strava&rsquo;s estimated power.
      </p>
    </>
  ),
  metrics: (
    <>
      <h3>Summary metrics</h3>

      <h4>Average and Normalized Power</h4>
      <p>
        ReFit uses meter readings, including zero, and fills missing watts with
        estimates. Average power, NP and the curve use one value per second.
        Each sample counts once. For intervals up to 10 seconds, ReFit holds the
        earlier reading until the next sample. Longer gaps and missing power
        interrupt the effort.
      </p>
      <p>
        NP uses all complete 30-second rolling averages. Each point on the curve
        shows the best continuous average for that duration.
      </p>
      <pre className="help-formula">{`NP = ⁴√( mean( P̄₃₀ₛ⁴ ) )`}</pre>
      <h4>FTP</h4>
      <p>
        Manual FTP in Settings takes precedence. Otherwise ReFit needs positive
        average power for 20 continuous minutes. It selects the largest
        available result from the best 5-, 20- and 60-minute averages. The
        estimate can be higher or lower than your actual FTP.
      </p>
      <pre className="help-formula">{`FTP estimate = max(0.95 · P₂₀, (1200 · P₂₀ − 300 · P₅) / 900, P₆₀)`}</pre>
      <h4>Intensity Factor and TSS</h4>
      <pre className="help-formula">{`IF = NP / FTP
TSS = timer seconds · IF² / 36`}</pre>
      <p>
        ReFit sums timer time across sessions and rounds TSS once. If timer
        totals are missing, ReFit uses timer events. Without events, it uses
        elapsed time or excludes gaps over 10 seconds from the record span. An
        hour at FTP gives 100 TSS.
      </p>
      <p>
        The planner sums seconds × target² / 36 across steps. Targets use
        fractions of FTP. For a linear ramp from a to b, the mean squared target
        is (a² + ab + b²) / 3. Free riding adds no planned load.
      </p>
      <h4>Power zones</h4>
      <p>
        The upper limits for Z1 through Z6 are 55, 75, 90, 105, 120 and 150% of
        FTP. Z7 includes higher values. ReFit assigns each interval to the power
        at its start. It excludes intervals longer than 10 seconds and intervals
        without power.
      </p>

      <h4>Data Quality score</h4>
      <pre className="help-formula">{`score (%) = round(100 · accepted GPS points / usable GPS points)`}</pre>
      <p>
        A usable point has valid coordinates and a valid timestamp. ReFit rounds
        the score to the nearest percent. It hides the score if the ride has no
        usable points. The badge shows &laquo;Cleaned&raquo; for decode errors
        or a rejection rate of at least 2%. Otherwise it shows
        &laquo;Good&raquo;.
      </p>
      <p>
        Charts show at most 2000 points and keep both endpoints. ReFit uses all
        records for calculations.
      </p>
    </>
  ),
};
