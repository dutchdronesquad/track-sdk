import path from "node:path";
import { expect, it } from "vitest";
import {
  createFlightTiming,
  advanceFpvProgress,
  normalizeFpvSettings,
} from "@trackdraw/schema/geometry/flight-timing";

it("keeps the measured duration at fractional speeds", () => {
  const { speedMps } = normalizeFpvSettings({ speedMps: 7.25 });
  expect(speedMps).toBe(7.25);
  const lap = createFlightTiming(29);
  expect(lap.playbackLength / speedMps).toBe(4);
  expect(lap.sample(0.25)).toEqual({ fraction: 0.25, lift: 1 });
  expect(advanceFpvProgress(0, 1, lap.playbackLength, speedMps, false)).toBe(
    0.25
  );
});

it("accelerates once and reaches the endpoint without stretching the path", () => {
  const flight = createFlightTiming(31.5, 10);
  expect(flight.playbackLength).toBe(35);
  expect(flight.sample(0)).toEqual({ fraction: 0, lift: 0 });
  expect(flight.sample(0.1)).toEqual({ fraction: 0.875 / 31.5, lift: 0.5 });
  expect(flight.sample(0.2)).toEqual({ fraction: 3.5 / 31.5, lift: 1 });
  expect(flight.sample(1)).toEqual({ fraction: 1, lift: 1 });
  expect(createFlightTiming(10, 2).playbackLength).toBeCloseTo(10.9);
});
it("rejects invalid flight distances", () => {
  expect(() => createFlightTiming(0)).toThrow(RangeError);
  expect(() => createFlightTiming(1, -1)).toThrow(RangeError);
});

const studio = process.env.TRACKDRAW_STUDIO;
if (studio)
  it("matches Studio progress at the same speed, including fractional speeds", async () => {
    const settings = await import(
      /* @vite-ignore */ path.resolve(studio, "src/lib/track/fpv-settings.ts")
    );
    for (const speed of [1, 7, 7.25, 40]) {
      for (const closed of [true, false]) {
        for (const elapsed of [0, 1 / 60, 1, 5, 120]) {
          expect(advanceFpvProgress(0.92, elapsed, 31.5, speed, closed)).toBe(
            settings.advanceFpvProgress(0.92, elapsed, 31.5, speed, closed)
          );
        }
      }
    }
  });
