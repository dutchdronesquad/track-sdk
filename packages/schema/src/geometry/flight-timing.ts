export type FpvSettings = {
  /** Vertical perspective field of view, in degrees. */
  fov: number;
  /** Upward rotation around camera-local right, after route alignment. */
  uptilt: number;
  speedMps: number;
  bankingEnabled: boolean;
};

export const DEFAULT_FPV_SETTINGS: FpvSettings = {
  fov: 72,
  uptilt: 0,
  speedMps: 7,
  bankingEnabled: true,
};

export const FPV_LIMITS = {
  fov: { min: 40, max: 120, step: 1 },
  uptilt: { min: 0, max: 60, step: 1 },
  speedMps: { min: 1, max: 40, step: 1 },
} as const;

export function normalizeFpvSettings(
  value?: Partial<FpvSettings> | null
): FpvSettings {
  const number = (key: "fov" | "uptilt" | "speedMps") => {
    const candidate = value?.[key];
    const { min, max } = FPV_LIMITS[key];
    return typeof candidate === "number" && Number.isFinite(candidate)
      ? Math.min(max, Math.max(min, candidate))
      : DEFAULT_FPV_SETTINGS[key];
  };
  return {
    fov: number("fov"),
    uptilt: number("uptilt"),
    speedMps: number("speedMps"),
    bankingEnabled:
      typeof value?.bankingEnabled === "boolean"
        ? value.bankingEnabled
        : DEFAULT_FPV_SETTINGS.bankingEnabled,
  };
}

/** Arc-length fraction; open routes finish at their endpoint, closed routes wrap. */
export function advanceFpvProgress(
  progress: number,
  delta: number,
  length: number,
  speedMps: number,
  closed: boolean
) {
  if (!Number.isFinite(length) || length < 1e-6) return 0;
  if (
    !Number.isFinite(delta) ||
    delta <= 0 ||
    !Number.isFinite(speedMps) ||
    speedMps <= 0
  )
    return progress;
  const next = progress + (delta * speedMps) / length;
  return closed ? ((next % 1) + 1) % 1 : Math.min(1, Math.max(0, next));
}

/** Map playback time to path distance for a flight starting from a pad.
 * Length includes the approach. The acceleration adds time, not track distance.
 */
export function createFlightTiming(length: number, approach = 0) {
  if (
    !Number.isFinite(length) ||
    length <= 0 ||
    !Number.isFinite(approach) ||
    approach < 0
  )
    throw new RangeError(
      "Expected a positive flight length and non-negative approach."
    );
  const ramp = Math.min(3.5, approach * 0.45);
  const playbackLength = length + ramp;
  function sample(progress: number) {
    if (!ramp) return { fraction: progress, lift: 1 };
    const elapsed = progress * playbackLength;
    const distance =
      elapsed < 2 * ramp ? (elapsed * elapsed) / (4 * ramp) : elapsed - ramp;
    const t = Math.max(0, Math.min(1, elapsed / (2 * ramp)));
    return { fraction: distance / length, lift: t * t * (3 - 2 * t) };
  }
  return { playbackLength, sample };
}
