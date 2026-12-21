export function semicirclesToDeg(semicircles: number): number {
  return semicircles * (180 / 2 ** 31);
}

export function degToSemicircles(deg: number): number {
  const raw = Math.round(deg / (180 / 2 ** 31));
  // FIT reserves 0x7fffffff. Use −180° for the last half-open interval at +180°.
  return raw === 0x7fffffff || raw === 2 ** 31 ? -(2 ** 31) : raw;
}
