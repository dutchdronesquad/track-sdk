// @vitest-environment happy-dom
import {
  createController,
  type Controller,
  type ViewerEvent,
} from "../../packages/viewer/src/controller";
import { ViewerToolbar } from "../../packages/viewer/src/components/ViewerToolbar";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { PerspectiveCamera, Vector3 } from "three";
import { expect, it, vi, beforeEach, afterEach } from "vitest";
import {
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
  route = shapes,
  controller = local,
  options,
  active = true,
  rotate = false,
  buttons = controller === local,
  revision = "0",
}: {
  rotate?: boolean;
  buttons?: boolean;
  controller?: Controller;
  route?: PolylineShape[];
  options?: ViewerFlyThrough;
  active?: boolean;
  revision?: string;
}) {
  const playback = useCameraPlayback(
    route,
    options,
    rotate,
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
      {buttons && (
        <ViewerToolbar
          container={container}
          api={controller.api}
          view={false}
          camera={controller === local}
          flight={!!options}
          reset={false}
          fullscreen={false}
        />
      )}
    </>
  );
}
let local: Controller;
let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  local = createController(vi.fn());
  local.update({ view: "3d", available3D: true });
  container = document.createElement("div");
  root = createRoot(container);
  camera.position.set(1, 18, 40);
  camera.lookAt(23, 0, 21);
});
afterEach(() => act(() => root.unmount()));
async function click(label: string) {
  const button = Array.from(container.querySelectorAll("button")).find(
    (b) => b.textContent === label || b.getAttribute("aria-label") === label
  )!;
  await act(async () => button.click());
}
function tick(n = 2) {
  act(() => {
    for (let i = 0; i < n; i++) frame({ camera }, 0.1);
  });
}
it("preserves the shifted flight pose on pause and across hidden frames, then restores orbit", async () => {
  const original = camera.clone();
  await act(async () => root.render(<Viewer options={{}} />));
  await click("Fly");
  tick();
  expect(camera.position.x).toBeGreaterThan(23);
  expect(camera.position.z).toBeCloseTo(21);
  expect(camera.fov).toBe(72);
  await click("Pause");
  const paused = camera.clone();
  tick(8);
  expect(camera.position).toEqual(paused.position);
  expect(camera.quaternion.toArray()).toEqual(paused.quaternion.toArray());
  await click("Resume");
  act(() => root.render(<Viewer options={{}} active={false} />));
  tick(7);
  expect(camera.position).toEqual(paused.position);
  await act(async () => root.render(<Viewer options={{}} />));
  tick();
  expect(camera.position).toEqual(paused.position);
  await click("Resume");
  tick();
  expect(camera.position.x).toBeGreaterThan(paused.position.x);
  await click("Stop flight");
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

    speed: 40,
  };
  act(() => root.render(<Viewer buttons={false} options={options} />));
  tick();
  expect(container.childElementCount).toBe(0);
  tick(4);
  expect(camera.position).toEqual(original);
  act(() => {
    local.api.camera.top();
  });
  tick();
  expect(camera.getWorldDirection(new Vector3()).y).toBeCloseTo(-1);
  act(() => root.render(<Viewer options={options} revision="1" />));
  expect(camera.position).toEqual(original);
});
it("keeps the orbit usable when the requested Race Line cannot fly", () => {
  for (const raceLineId of ["missing", "empty"]) {
    act(() => root.render(<Viewer options={{ autoplay: true, raceLineId }} />));
    tick();
    expect(container.textContent).not.toContain("Fly");
    expect(container.textContent).toContain("Rotate");
    expect(camera.fov).toBe(46);
  }
});
it("pauses at a chosen flight position, updates the time and resumes from there", async () => {
  act(() => root.render(<Viewer options={{ autoplay: true, speed: 1 }} />));
  tick();
  const slider =
    container.querySelector<HTMLInputElement>("input[type=range]")!;
  expect(slider.getAttribute("aria-label")).toBe("Flight position");
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value"
    )!.set!.call(slider, "5");
    slider.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => tick(6));
  expect(slider.valueAsNumber).toBe(5);
  expect(slider.getAttribute("aria-valuetext")).toBe("0:05 / 0:10");
  expect(camera.position.x).toBeCloseTo(23 + 5 - 0.28);
  await click("Resume");
  // Advance beyond the 100 ms public progress reporting interval.
  let timestamp = performance.now();
  const now = vi
    .spyOn(performance, "now")
    .mockImplementation(() => (timestamp += 100));
  try {
    await act(async () => tick(3));
  } finally {
    now.mockRestore();
  }
  expect(slider.valueAsNumber).toBeGreaterThan(5);
  await click("Stop flight");
  expect(container.querySelector("input")).toBeNull();
});

it("drives the camera and paused flight without a toolbar and reports natural completion", async () => {
  const controller = createController(vi.fn());
  controller.update({ view: "3d", available3D: true });
  const { api } = controller;
  const events: ViewerEvent[] = [];
  for (const name of ["flightend"] as const)
    api.on(name, () => events.push(name));
  expect(api.flight.play()).toBe(false);
  await act(async () =>
    root.render(
      <Viewer controller={controller} buttons={false} options={{ speed: 1 }} />
    )
  );
  expect(container.childElementCount).toBe(0);
  expect(api.getState()).toMatchObject({
    durationSeconds: 10,
    cameraReady: true,
    flightAvailable: true,
  });
  for (const [command, mode] of [
    [api.camera.rotate, "rotate"],
    [() => api.camera.rotate(false), "orbit"],
    [() => api.camera.top(), "top"],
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
    api.flight.seek(9.5);
  });
  tick(4);
  expect(api.getState().timeSeconds).toBeCloseTo(9.5);
  await act(async () => {
    api.flight.play();
  });
  tick(8);
  await Promise.resolve();
  expect(events).toEqual(["flightend"]);
  expect(api.getState()).toMatchObject({ cameraMode: "orbit", timeSeconds: 0 });
  await act(async () => {
    api.flight.seek(4);
  });
  tick();
  expect(api.getState().timeSeconds).toBe(4);
  await act(async () => {
    api.flight.stop();
  });
  expect(events).toEqual(["flightend"]);
  await act(async () =>
    root.render(
      <Viewer controller={controller} options={{ raceLineId: "missing" }} />
    )
  );
  expect(api.flight.play()).toBe(false);
  act(() => {
    expect(api.camera.rotate()).toBe(true);
  });
});
it("shares state between native buttons and host controls, suspending commands in 2D", async () => {
  const controller = createController(vi.fn());
  controller.update({ view: "3d", available3D: true });
  const { api } = controller;
  await act(async () =>
    root.render(<Viewer buttons controller={controller} options={{}} />)
  );
  await click("Fly");
  tick();
  expect(api.getState().cameraMode).toBe("flight");
  await act(async () => {
    api.flight.pause();
  });
  expect(container.querySelector('[aria-label="Resume"]')).not.toBeNull();
  await click("Resume");
  expect(api.getState().cameraMode).toBe("flight");
  await act(async () =>
    root.render(
      <Viewer buttons controller={controller} options={{}} active={false} />
    )
  );
  expect(api.camera.fit()).toBe(false);
  expect(api.flight.stop()).toBe(false);
});

it("changes speed without moving the pilot and stays paused after a view switch", async () => {
  const controller = createController(vi.fn());
  controller.update({ view: "3d", available3D: true });
  const { api } = controller;
  const options = { speed: 1 };
  const render = (active = true) =>
    act(async () =>
      root.render(<Viewer {...{ options, controller, active }} />)
    );
  await render();
  expect(api.flight.seek(10.01)).toBe(false);
  await act(async () => {
    api.flight.seek(5);
  });
  tick();
  const pose = camera.position.clone();
  expect(api.flight.setSpeed(0)).toBe(false);
  await act(async () => {
    expect(api.flight.setSpeed(2.5)).toBe(true);
  });
  tick();
  expect(api.getState()).toMatchObject({
    timeSeconds: 2,
    durationSeconds: 4,
    speedMps: 2.5,
  });
  expect(camera.position).toEqual(pose);
  await act(async () => {
    api.flight.play();
  });
  tick();
  await render(false);
  const hidden = api.getState();
  await render();
  tick();
  expect(api.getState()).toMatchObject({
    cameraMode: "paused",
    timeSeconds: hidden.timeSeconds,
  });
});

it("respects reduced motion for automatic actions but accepts explicit commands", async () => {
  const media = vi
    .spyOn(window, "matchMedia")
    .mockReturnValue({ matches: true } as MediaQueryList);
  try {
    const controller = createController(vi.fn());
    controller.update({ view: "3d", available3D: true });
    const { api } = controller;
    for (const autoplay of [true, false]) {
      await act(async () =>
        root.render(
          <Viewer controller={controller} rotate options={{ autoplay }} />
        )
      );
      expect(api.getState().cameraMode).toBe("orbit");
    }
    await act(async () => {
      expect(api.camera.rotate()).toBe(true);
    });
    expect(api.getState().cameraMode).toBe("rotate");
    await act(async () => {
      expect(api.flight.play()).toBe(true);
    });
    expect(api.getState().cameraMode).toBe("flight");
  } finally {
    media.mockRestore();
  }
});

it("wraps a closed lap without ending it or treating stop as completion", async () => {
  const controller = createController(vi.fn());
  controller.update({ view: "3d", available3D: true });
  const end = vi.fn();
  controller.api.on("flightend", end);
  const closed: PolylineShape = {
    ...shapes[1],
    closed: true,
    points: [...shapes[1].points, { x: 10, y: 10, z: 1 }],
  };
  await act(async () =>
    root.render(
      <Viewer
        controller={controller}
        route={[closed]}
        options={{ loop: true, speed: 40, autoplay: true }}
      />
    )
  );
  tick(30);
  await Promise.resolve();
  expect(controller.api.getState().cameraMode).toBe("flight");
  await act(async () => {
    controller.api.flight.stop();
  });
  expect(end).not.toHaveBeenCalled();
});
