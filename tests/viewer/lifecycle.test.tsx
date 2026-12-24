// @vitest-environment happy-dom
import { useLayoutEffect } from "react";
import { act } from "react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createTrackDrawViewer } from "../../packages/viewer/src/mount";
import {
  mountTrack,
  type MountedTrack,
} from "../../packages/viewer/src/mount-track";
import { snapshotFixture } from "../helpers/snapshot";

const state = vi.hoisted(() => ({ fail: false }));
vi.mock("../../packages/viewer/src/capabilities/useWebglSupport", () => ({
  useWebglSupport: (forced: boolean) => (forced ? "unsupported" : "supported"),
}));
vi.mock("../../packages/viewer/src/viewer-2d/TrackViewer2D", () => ({
  default: () => <div data-view="2d" />,
}));
vi.mock("../../packages/viewer/src/viewer-3d/TrackViewer3D", () => ({
  default: function MockViewer({
    active,
    controller,
    environment,
    presentation,
    showRaceLineCurtain,
    resetRevision,
  }: {
    active: boolean;
    controller: import("../../packages/viewer/src/controller").Controller;
    environment: string;
    presentation?: boolean;
    showRaceLineCurtain?: boolean;
    resetRevision?: string;
  }) {
    useLayoutEffect(() => {
      controller.update({ cameraReady: active });
      if (active) return controller.bind(() => {});
    }, [active, controller]);
    if (state.fail) throw new Error("WebGL initialization failed");
    return (
      <div
        data-view="3d"
        data-scene={environment}
        data-active={String(active)}
        data-curtain={String(showRaceLineCurtain)}
        data-presentation={String(presentation)}
        data-reset={resetRevision}
      />
    );
  },
}));

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  state.fail = false;
});
afterEach(() => {
  document.body.innerHTML = "";
});

async function mount(initialView: "2d" | "3d" = "2d", forced = false) {
  const container = document.createElement("div");
  document.body.append(container);
  let handle!: ReturnType<typeof createTrackDrawViewer>;
  await act(async () => {
    handle = createTrackDrawViewer(container, {
      design: snapshotFixture().design,
      initialView,
      forceWebglUnsupported: forced,
    });
  });
  return { container, handle };
}

describe("standalone mount lifecycle", () => {
  it("keeps 2D-only instances free of a 3D mount, pauses hidden 3D, and tears down", async () => {
    const { container, handle } = await mount();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 850));
    });
    expect(container.querySelector('[data-view="3d"]')).toBeNull();
    await act(async () => {
      (container.querySelectorAll("button")[1] as HTMLButtonElement).click();
    });
    expect(
      container.querySelector('[data-view="3d"]')?.getAttribute("data-active")
    ).toBe("true");
    await act(async () => {
      (container.querySelectorAll("button")[0] as HTMLButtonElement).click();
    });
    expect(
      container.querySelector('[data-view="3d"]')?.getAttribute("data-active")
    ).toBe("false");
    await act(async () => handle.destroy());
    expect(container.innerHTML).toBe("");
  });
  it("keeps initial 3D requests in 2D when unsupported", async () => {
    const { container, handle } = await mount("3d", true);
    expect(container.querySelector('[data-view="3d"]')).toBeNull();
    expect(
      container.querySelector<HTMLElement>('[data-view="2d"]')?.parentElement
        ?.style.visibility
    ).toBe("visible");
    await act(async () => handle.destroy());
  });
  it("recovers renderer failure into 2D", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    state.fail = true;
    const { container, handle } = await mount("3d");
    expect(
      container.querySelector<HTMLElement>('[data-view="2d"]')?.parentElement
        ?.style.visibility
    ).toBe("visible");
    expect(container.querySelector('[data-view="3d"]')).toBeNull();
    await act(async () => handle.destroy());
  });
  it("isolates view and theme between instances", async () => {
    const a = await mount();
    const b = await mount();
    await act(async () => {
      (a.container.querySelectorAll("button")[1] as HTMLButtonElement).click();
      b.handle.update({ design: snapshotFixture().design, theme: "dark" });
    });
    expect(a.container.querySelector('[data-view="3d"]')).not.toBeNull();
    expect(b.container.querySelector('[data-view="3d"]')).toBeNull();
    expect(a.container.firstElementChild?.getAttribute("data-theme")).toBe(
      "light"
    );
    expect(b.container.firstElementChild?.getAttribute("data-theme")).toBe(
      "dark"
    );
    await act(async () => {
      a.handle.destroy();
      b.handle.destroy();
    });
  });
});

describe("host controls", () => {
  it("updates modes without remounting and reports unsupported fallback", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const onViewStateChange = vi.fn();
    const options = {
      design: snapshotFixture().design,
      showViewControls: false,
      onViewStateChange,
    };
    let handle!: ReturnType<typeof createTrackDrawViewer>;
    await act(async () => {
      handle = createTrackDrawViewer(container, { ...options, view: "2d" });
    });
    const canvas = container.querySelector('[data-view="2d"]');
    expect(container.querySelector("button")).toBeNull();
    expect(onViewStateChange).toHaveBeenLastCalledWith({
      view: "2d",
      available3D: true,
    });
    await act(async () => handle.update({ ...options, view: "3d" }));
    expect(
      container.querySelector('[data-view="3d"]')?.getAttribute("data-curtain")
    ).toBe("true");
    expect(onViewStateChange).toHaveBeenLastCalledWith({
      view: "3d",
      available3D: true,
    });
    expect(container.querySelector('[data-view="2d"]')).toBe(canvas);
    await act(async () =>
      handle.update({ ...options, view: "3d", forceWebglUnsupported: true })
    );
    expect(onViewStateChange).toHaveBeenLastCalledWith({
      view: "2d",
      available3D: false,
    });
    expect(container.querySelector('[data-view="3d"]')).toBeNull();
    await act(async () => handle.destroy());
  });
  it("reports renderer failure to external controls", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    state.fail = true;
    const container = document.createElement("div");
    document.body.append(container);
    const onViewStateChange = vi.fn();
    let handle!: ReturnType<typeof createTrackDrawViewer>;
    await act(async () => {
      handle = createTrackDrawViewer(container, {
        design: snapshotFixture().design,
        view: "3d",
        showViewControls: false,
        onViewStateChange,
      });
    });
    expect(onViewStateChange).toHaveBeenLastCalledWith({
      view: "2d",
      available3D: false,
    });
    await act(async () => handle.destroy());
  });
  it("keeps the default toolbar outside the canvas and honors controlled requests", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const onViewChange = vi.fn();
    let handle!: ReturnType<typeof createTrackDrawViewer>;
    await act(async () => {
      handle = createTrackDrawViewer(container, {
        design: snapshotFixture().design,
        view: "2d",
        onViewChange,
      });
    });
    expect(container.querySelector("[data-viewer-canvas] button")).toBeNull();
    await act(async () =>
      (container.querySelectorAll("button")[1] as HTMLButtonElement).click()
    );
    expect(onViewChange).toHaveBeenCalledWith("3d");
    expect(
      container.querySelector('button[aria-pressed="true"]')?.textContent
    ).toBe("2D");
    await act(async () => handle.destroy());
  });
});

describe("transparent presentation", () => {
  it("defaults to frameless 3D with overlay and host reset, and keeps update options", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    let handle!: ReturnType<typeof createTrackDrawViewer>;
    await act(async () => {
      handle = createTrackDrawViewer(container, {
        design: snapshotFixture().design,
        presentation: "transparent",
      });
    });
    expect(container.querySelector("[data-viewer-reset]")).not.toBeNull();
    expect(
      container.querySelector<HTMLElement>(".trackdraw-viewer")?.style
        .background
    ).toBe("transparent");
    const scene = () => container.querySelector('[data-view="3d"]');
    expect(scene()?.getAttribute("data-active")).toBe("true");
    expect(scene()?.getAttribute("data-presentation")).toBe("true");
    expect(scene()?.getAttribute("data-curtain")).toBe("false");
    const revision = scene()?.getAttribute("data-reset");
    await act(async () => handle.resetOverview());
    expect(scene()?.getAttribute("data-reset")).not.toBe(revision);
    const next = scene()?.getAttribute("data-reset");
    await act(async () =>
      (container.querySelector("button") as HTMLButtonElement).click()
    );
    expect(scene()?.getAttribute("data-reset")).not.toBe(next);
    await act(async () =>
      handle.update({
        design: snapshotFixture().design,
        presentation: "transparent",
        showResetControl: false,
        showRaceLineCurtain: true,
      })
    );
    expect(scene()?.getAttribute("data-curtain")).toBe("true");
    expect(container.querySelector("button")).toBeNull();
    await act(async () => handle.resetOverview());
    expect(scene()?.getAttribute("data-presentation")).toBe("true");
    await act(async () => handle.destroy());
  });
  it("explains transparent 3D fallback without a blank scene", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    let handle!: ReturnType<typeof createTrackDrawViewer>;
    await act(async () => {
      handle = createTrackDrawViewer(container, {
        design: snapshotFixture().design,
        presentation: "transparent",
        forceWebglUnsupported: true,
      });
    });
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Showing the 2D track"
    );
    expect(container.querySelector('[data-view="3d"]')).toBeNull();
    expect(container.querySelector('[data-view="2d"]')).not.toBeNull();
    await act(async () => handle.destroy());
  });
});

describe("scene selection", () => {
  it("keeps visitor choices across updates until the host overrides them", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const onSceneChange = vi.fn();
    let viewer!: MountedTrack;
    await act(async () => {
      viewer = await mountTrack(container, {
        source: snapshotFixture(),
        initialView: "3d",
        showViewControls: false,
        showScenePicker: true,
        onSceneChange,
      });
    });
    const picker = container.querySelector<HTMLSelectElement>(
      'select[aria-label="3D scene"]'
    )!;
    const scene = () =>
      container.querySelector("[data-scene]")?.getAttribute("data-scene");
    expect(picker.value).toBe("auto");
    expect(scene()).toBe("grid");
    await act(async () => {
      picker.value = "alkmaar";
      picker.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(onSceneChange).toHaveBeenCalledWith("alkmaar");
    await act(async () => viewer.update({ theme: "dark" }));
    expect(scene()).toBe("alkmaar");
    await act(async () => viewer.update({ scene3D: "auto" }));
    expect(scene()).toBe("alkmaar");
    expect(onSceneChange).toHaveBeenCalledTimes(1);
    await act(async () => viewer.update({ presentation: "transparent" }));
    expect(container.querySelector("select")).toBeNull();
    await act(async () => viewer.destroy());
  });
  it("uses the saved venue in auto and disables the picker in 2D", async () => {
    const { container, handle } = await mount("3d");
    expect(container.querySelector("select")).toBeNull();
    const design = snapshotFixture().design;
    design.field.venue = "alkmaar";
    await act(async () =>
      handle.update({ design, showScenePicker: true, scene3D: "hall" })
    );
    expect(container.querySelector('[data-scene="hall"]')).not.toBeNull();
    await act(async () => handle.update({ design, showScenePicker: true }));
    expect(container.querySelector('[data-scene="alkmaar"]')).not.toBeNull();
    expect(container.querySelector("select")?.value).toBe("auto");
    await act(async () => {
      container.querySelector("button")!.click();
    });
    expect(container.querySelector("select")?.disabled).toBe(true);
    await act(async () => handle.destroy());
  });
});

it("keeps the existing toolbar for scene-only embeds and lets hosts hide all controls", async () => {
  const { container, handle } = await mount("3d");
  const design = snapshotFixture().design;
  const viewer = container.querySelector(".trackdraw-viewer")!;
  await act(async () => handle.update({ design, showScenePicker: true }));

  expect(viewer.querySelector("select")).not.toBeNull();
  await act(async () =>
    handle.update({ design, controls: ["view", "camera", "flight"] })
  );
  expect(viewer.querySelector("[data-viewer-toolbar]")).not.toBeNull();
  expect(viewer.querySelector("select")).toBeNull();
  await act(async () =>
    handle.update({
      design,
      showViewControls: false,
      controls: false,
      flight: { autoplay: true },
    })
  );

  expect(viewer.querySelector("[data-viewer-toolbar]")).toBeNull();
  await act(async () => handle.destroy());
});

it("keeps subscribers across setSource and isolates viewers, fallback and teardown", async () => {
  let first!: MountedTrack, second!: MountedTrack;
  const source = snapshotFixture();
  await act(async () => {
    first = await mountTrack(document.createElement("div"), {
      source,
      initialView: "3d",
    });
    second = await mountTrack(document.createElement("div"), {
      source,
      forceWebglUnsupported: true,
    });
  });
  const change = vi.fn(),
    scene = vi.fn();
  const unsubscribe = first.on("statechange", change);
  first.on("statechange", scene);
  expect(Object.isFrozen(first.getState())).toBe(true);
  expect(second.getState()).toMatchObject({ view: "2d", available3D: false });
  expect(second.flight.play()).toBe(false);
  await act(async () => {
    await first.setSource(source);
  });
  await act(async () => first.update({ scene3D: "hall" }));
  expect(scene).toHaveBeenCalledWith(first.getState());
  expect(second.getState().scene).toBe("auto");
  unsubscribe();
  change.mockClear();
  await act(async () => first.update({ view: "2d" }));
  expect(change).not.toHaveBeenCalled();
  expect(first.getState().view).toBe("2d");
  await act(async () => {
    first.destroy();
    second.destroy();
  });
  expect(first.camera.fit()).toBe(false);
  expect(scene).toHaveBeenCalled();
});

it("keeps visitor settings across repeated config and source updates, including in 2D", async () => {
  const source = snapshotFixture();
  const options = {
    view: "3d",
    scene: "auto",
    controls: false,
    layers: { raceLine: true },
  } as const;
  let viewer!: MountedTrack;
  await act(async () => {
    viewer = await mountTrack(document.createElement("div"), {
      source,
      ...options,
    });
  });
  await act(async () => {
    expect(viewer.setScene("alkmaar")).toBe(true);
    expect(viewer.setView("2d")).toBe(true);
    expect(viewer.setLayers({ raceLine: false, grid: true })).toBe(true);
    viewer.update({
      ...options,
      layers: { ...options.layers, curtain: false },
    });
  });
  expect(viewer.getState()).toMatchObject({
    view: "2d",
    scene: "alkmaar",
    layers: { raceLine: false, grid: true, curtain: false },
  });
  expect(Object.isFrozen(viewer.getState().layers)).toBe(true);
  const error = vi.fn();
  viewer.on("error", error);
  await expect(viewer.setSource(new Blob(["bad"]))).rejects.toThrow();
  expect(error).toHaveBeenCalledWith(
    expect.objectContaining({ code: "asset-failed" })
  );
  const large = snapshotFixture();
  large.design.shapes.push({ ...large.design.shapes[0], id: "far", x: 90 });
  await act(async () => {
    await viewer.setSource(large);
  });
  expect(viewer.getState()).toMatchObject({
    scene: "alkmaar",
    sceneFit: "too-large",
    view: "2d",
    layers: { raceLine: false },
  });
  await act(async () => {
    viewer.setScene("hall");
  });
  expect(viewer.getState().sceneFit).toBe("fits");
  await act(async () => viewer.destroy());
  expect(viewer.setScene("grid")).toBe(false);
});

it("requests controlled views without taking ownership and supports released options", async () => {
  const onViewChange = vi.fn();
  const options = {
    design: snapshotFixture().design,
    view: "2d" as const,
    onViewChange,
    showViewControls: false,
    scene3D: "hall" as const,
    showRaceLineCurtain: false,
    showGrid3D: true,
    showObstacleNumbers: true,
  };
  let viewer!: ReturnType<typeof createTrackDrawViewer>;
  await act(async () => {
    viewer = createTrackDrawViewer(document.createElement("div"), options);
  });
  await act(async () => {
    viewer.setView("3d");
  });
  expect(onViewChange).toHaveBeenCalledWith("3d");
  expect(viewer.getState()).toMatchObject({
    view: "2d",
    scene: "hall",
    layers: { curtain: false, grid: true, obstacleNumbers: true },
  });
  await act(async () => viewer.update({ ...options, view: "3d" }));
  expect(viewer.getState().view).toBe("3d");
  await act(async () => viewer.destroy());
});

it("warns once per legacy name in development and gives canonical options priority", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubEnv("NODE_ENV", "development");
  try {
    const options = {
      design: snapshotFixture().design,
      view: "3d" as const,
      initialView: "2d" as const,
      scene: "daylight" as const,
      scene3D: "hall" as const,
      background: "framed" as const,
      presentation: "transparent" as const,
      controls: false as const,
      showViewControls: true,
      showResetControl: true,
      showScenePicker: true,
      layers: { obstacleNumbers: false, grid: false, curtain: true },
      showGrid3D: true,
      showRaceLineCurtain: false,
      showObstacleNumbers: true,
    };
    const container = document.createElement("div");
    let viewer!: ReturnType<typeof createTrackDrawViewer>;
    await act(async () => {
      viewer = createTrackDrawViewer(container, options);
    });
    await act(async () => viewer.update({ ...options }));
    expect(viewer.getState()).toMatchObject({
      view: "3d",
      scene: "daylight",
      layers: options.layers,
    });
    expect(container.querySelector("button,select")).toBeNull();
    expect(
      warn.mock.calls.filter(([text]) =>
        String(text).startsWith("TrackDraw: use")
      )
    ).toHaveLength(9);
    await act(async () => viewer.destroy());
  } finally {
    vi.unstubAllEnvs();
    warn.mockRestore();
  }
});
