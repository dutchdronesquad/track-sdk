// @vitest-environment happy-dom
import {
  createController,
  type Controller,
  type ViewerEvent,
} from "../../packages/viewer/src/controller";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { PerspectiveCamera, Vector3 } from "three";
import { expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  CameraButtons,
  CameraPlayback,
  useCameraPlayback,
} from "../../packages/viewer/src/viewer-3d/CameraPlayback";
import type { ViewerFlyThrough } from "../../packages/viewer/src/viewer-options";
import type { PolylineShape } from "../../packages/viewer/src/types";

const camera = new PerspectiveCamera(46, 1.5, 0.1, 500);
let frame: (state: unknown, delta: number) => void;
vi.mock("@react-three/fiber", () => ({
  useFrame: (fn: typeof frame) => {
    frame = fn;
  },
  useThree: (select: (state: { camera: PerspectiveCamera }) => unknown) =>
    select({ camera }),
}));
const shapes: PolylineShape[] = [
  { id: "empty", kind: "polyline", x: 0, y: 0, rotation: 0, points: [] },
  {
    id: "lap",
    kind: "polyline",
    x: 0,
    y: 0,
    rotation: 0,
    points: [
      { x: 0, y: 0, z: 1 },
      { x: 10, y: 0, z: 1 },
    ],
  },
];
function Viewer({
  controller,
  options,
  active = true,
  revision = "0",
}: {
  controller?: Controller;
  options?: ViewerFlyThrough;
  active?: boolean;
  revision?: string;
}) {
  const playback = useCameraPlayback(
    shapes,
    options,
    false,
    revision,
    controller,
    active
  );
  return (
    <>
      <CameraPlayback
        playback={playback}
        active={active}
        controls={{ current: null }}
        offset={[23, 0, 21]}
        center={[23, 21]}
        extent={{ width: 46, height: 42 }}
      />
      <CameraButtons
        playback={playback}
        showCameraControls={!controller}
        showFlightControls={!!options && options.showControls !== false}
      />
    </>
  );
}
let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement("div");
  root = createRoot(container);
  camera.position.set(1, 18, 40);
  camera.lookAt(23, 0, 21);
});
afterEach(() => act(() => root.unmount()));
function click(label: string) {
  const button = Array.from(container.querySelectorAll("button")).find(
    (b) => b.textContent === label
  )!;
  act(() => button.click());
}
function tick(n = 2) {
  act(() => {
    for (let i = 0; i < n; i++) frame({ camera }, 0.1);
  });
}
it("preserves the shifted flight pose on pause and across hidden frames, then restores orbit", () => {
  const original = camera.clone();
  act(() => root.render(<Viewer options={{}} />));
  click("Fly through");
  tick();
  expect(camera.position.x).toBeGreaterThan(23);
  expect(camera.position.z).toBeCloseTo(21);
  expect(camera.fov).toBe(72);
  click("Pause");
  const paused = camera.clone();
  tick(8);
  expect(camera.position).toEqual(paused.position);
  expect(camera.quaternion.toArray()).toEqual(paused.quaternion.toArray());
  click("Resume");
  act(() => root.render(<Viewer options={{}} active={false} />));
  tick(7);
  expect(camera.position).toEqual(paused.position);
  act(() => root.render(<Viewer options={{}} />));
  tick();
  expect(camera.position.x).toBeGreaterThan(paused.position.x);
  click("Stop");
  tick();
  expect(camera.position).toEqual(original.position);
  expect(camera.quaternion.toArray()).toEqual(original.quaternion.toArray());
  expect(camera.fov).toBe(original.fov);
  expect(camera.near).toBe(original.near);
});
it("ends open routes even with loop enabled and exits top view on reset", () => {
  const original = camera.position.clone();
  const options = {
    autoplay: true,
    loop: true,
    showControls: false,
    speedMps: 40,
  };
  act(() => root.render(<Viewer options={options} />));
  tick();
  expect(container.childElementCount).toBe(0);
  tick(4);
  expect(camera.position).toEqual(original);
  click("Top view");
  tick();
  expect(camera.getWorldDirection(new Vector3()).y).toBeCloseTo(-1);
  act(() => root.render(<Viewer options={options} revision="1" />));
  expect(camera.position).toEqual(original);
});
it("keeps the orbit usable when the requested Race Line cannot fly", () => {
  for (const raceLineId of ["missing", "empty"]) {
    act(() => root.render(<Viewer options={{ autoplay: true, raceLineId }} />));
    tick();
    expect(container.textContent).not.toContain("Fly through");
    expect(container.textContent).toContain("Rotate");
    expect(camera.fov).toBe(46);
  }
});
it("pauses at a chosen flight position, updates the time and resumes from there", () => {
  act(() => root.render(<Viewer options={{ autoplay: true, speedMps: 1 }} />));
  tick();
  const slider =
    container.querySelector<HTMLInputElement>("input[type=range]")!;
  expect(slider.getAttribute("aria-label")).toBe("Flight position");
  act(() => {
    slider.value = "0.5";
    slider.dispatchEvent(new Event("input", { bubbles: true }));
  });
  tick(6);
  expect(slider.valueAsNumber).toBe(0.5);
  expect(slider.getAttribute("aria-valuetext")).toBe("0:05");
  expect(camera.position.x).toBeCloseTo(23 + 5 - 0.28);
  click("Resume");
  tick(3);
  expect(slider.valueAsNumber).toBeGreaterThan(0.5);
  click("Stop");
  expect(container.querySelector("input")).toBeNull();
});

it("drives the camera and paused flight without a toolbar and reports natural completion", async () => {
  const controller = createController(vi.fn());
  controller.update({ view: "3d", available3D: true });
  const { api } = controller;
  const events: ViewerEvent[] = [];
  for (const name of [
    "flightstart",
    "flightpause",
    "flightresume",
    "flightend",
    "flightstop",
  ] as const)
    api.on(name, () => events.push(name));
  expect(api.flight.play()).toBe(false);
  await act(async () =>
    root.render(
      <Viewer
        controller={controller}
        options={{ showControls: false, speedMps: 1 }}
      />
    )
  );
  expect(container.childElementCount).toBe(0);
  expect(api.getState()).toMatchObject({
    durationSeconds: 10,
    cameraReady: true,
    flightAvailable: true,
  });
  for (const [command, mode] of [
    [api.camera.startRotation, "rotate"],
    [api.camera.stopRotation, "orbit"],
    [() => api.camera.setView("top"), "top"],
    [api.flight.play, "flight"],
    [api.flight.pause, "paused"],
  ] as const) {
    await act(async () => {
      expect(command()).toBe(true);
    });
    tick();
    expect(api.getState().cameraMode).toBe(mode);
  }
  expect(api.flight.seek(NaN)).toBe(false);
  expect(api.flight.seek(-1)).toBe(false);
  await act(async () => {
    api.flight.seek(0.95);
  });
  tick(4);
  expect(api.getState().progress).toBeCloseTo(0.95);
  await act(async () => {
    api.flight.resume();
  });
  tick(8);
  await Promise.resolve();
  expect(events).toEqual([
    "flightstart",
    "flightpause",
    "flightresume",
    "flightend",
  ]);
  expect(api.getState()).toMatchObject({ cameraMode: "orbit", progress: 0 });
  await act(async () => {
    api.flight.seek(0.4);
  });
  tick();
  expect(api.getState().progress).toBe(0.4);
  await act(async () => {
    api.flight.stop();
  });
  expect(events.at(-1)).toBe("flightstop");
  await act(async () =>
    root.render(
      <Viewer controller={controller} options={{ raceLineId: "missing" }} />
    )
  );
  expect(api.flight.play()).toBe(false);
  act(() => {
    expect(api.camera.startRotation()).toBe(true);
  });
});
it("shares state between native buttons and host controls, suspending commands in 2D", async () => {
  const controller = createController(vi.fn());
  controller.update({ view: "3d", available3D: true });
  const { api } = controller;
  await act(async () =>
    root.render(<Viewer controller={controller} options={{}} />)
  );
  click("Fly through");
  tick();
  expect(api.getState().cameraMode).toBe("flight");
  await act(async () => {
    api.flight.pause();
  });
  expect(container.textContent).toContain("Resume");
  click("Resume");
  expect(api.getState().cameraMode).toBe("flight");
  await act(async () =>
    root.render(<Viewer controller={controller} options={{}} active={false} />)
  );
  expect(api.camera.reset()).toBe(false);
  expect(api.flight.stop()).toBe(false);
});
