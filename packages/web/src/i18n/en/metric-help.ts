export const METRIC_HELP_EN = {
  gpsQuality:
    "ReFit divides accepted GPS points by all points with valid coordinates and timestamps. It rounds the result to the nearest percent.",
  avgPower:
    "Average watts per second, including coasting zeros. ReFit uses meter readings first and estimates missing values.",
  normalizedPower:
    "NP is the fourth root of the mean of the fourth powers of all complete 30-second rolling averages. Gaps over 10 seconds interrupt the window.",
  maxPower:
    "Highest power in the ride. ReFit uses the meter reading when available and the estimate otherwise.",
  ftp: "ReFit needs 20 continuous minutes of positive average power. It takes the highest of 95% of the best 20 minutes, critical power and the best hour.",
  ftpManual:
    "Your FTP in Settings overrides the estimate for zones, TSS and Intensity Factor.",
  tss: "Timer seconds × (NP / FTP)² / 36. ReFit sums timer time across sessions. If timer totals are missing, ReFit checks timer events.",
  intensityFactor:
    "NP divided by manual FTP if you set it, or by the ride estimate.",
  powerCurve:
    "Best average watts for each continuous duration. ReFit holds the previous power between samples up to 10 seconds apart. Longer gaps interrupt the effort.",
  gear: "Everything the rider carries: helmet, shoes, phone, bike computer and so on.",
};
