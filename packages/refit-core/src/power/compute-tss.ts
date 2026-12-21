/** TSS = sec · NP · IF / (FTP · 3600) · 100, with IF = NP / FTP. */
export function computeTss(
  durationSec: number,
  normalizedPower: number,
  ftp: number,
): number {
  if (
    ftp <= 0 ||
    durationSec <= 0 ||
    normalizedPower < 0 ||
    ![ftp, durationSec, normalizedPower].every(Number.isFinite)
  ) {
    return 0;
  }
  const tss = Math.round(
    (durationSec * normalizedPower ** 2) / (36 * ftp ** 2),
  );
  return Number.isFinite(tss) ? tss : 0;
}
