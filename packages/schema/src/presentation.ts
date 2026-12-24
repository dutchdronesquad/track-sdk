import { z } from "zod";

export const viewerScenes = [
  "auto",
  "grid",
  "daylight",
  "hall",
  "alkmaar",
] as const;
export const projectIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,256}$/);
const point = z.tuple([z.number(), z.number(), z.number()]);
const flag = z.boolean().optional();

// Allow only values a CMS can serialize. Credentials, callbacks, URLs and
// runtime state must never pass through an options spread into the viewer.
export const presentationOptionsSchema = z
  .strictObject({
    interaction: z.enum(["page", "full", "none"]).optional(),
    initialView: z.enum(["2d", "3d"]).optional(),
    scene3D: z.enum(viewerScenes).optional(),
    theme: z.enum(["light", "dark", "auto"]).optional(),
    presentation: z.enum(["framed", "transparent"]).optional(),
    unitSystem: z.enum(["metric", "imperial"]).optional(),
    view: z.enum(["2d", "3d"]).optional(),
    scene: z.enum(viewerScenes).optional(),
    background: z.enum(["framed", "transparent"]).optional(),
    camera: z.strictObject({ rotate: flag }).optional(),
    layers: z
      .strictObject({
        raceLine: flag,
        grid: flag,
        curtain: z.union([z.boolean(), z.literal("auto")]).optional(),
        obstacleNumbers: flag,
      })
      .optional(),
    scenes: z.array(z.enum(viewerScenes)).optional(),
    controls: z
      .union([
        z.literal(false),
        z.literal("auto"),
        z.array(z.enum(["flight", "camera", "view", "scene", "fullscreen"])),
      ])
      .optional(),
    showViewControls: flag,

    showResetControl: flag,
    showScenePicker: flag,
    show3DAxes: flag,
    showGrid3D: flag,
    showSafetyNets: flag,
    showRaceLineCurtain: flag,
    showObstacleNumbers: flag,
    camera3D: z
      .strictObject({
        position: point,
        target: point,
        minDistance: z.number().positive().optional(),
      })
      .optional(),
    flight: z
      .strictObject({
        autoplay: flag,
        loop: flag,

        raceLineId: z.string().min(1).max(256).optional(),
        speed: z.number().min(1).max(40).optional(),
        fov: z.number().min(40).max(120).optional(),
        uptilt: z.number().min(0).max(60).optional(),
        bankingEnabled: flag,
      })
      .optional(),
  })
  .refine(
    (value) =>
      (value.background ?? value.presentation) !== "transparent" ||
      !value.flight,
    "Fly-through requires framed presentation"
  );

export const presentationSchema = z.strictObject({
  version: z.literal(1),
  source: z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("project"), projectId: projectIdSchema }),
    z.strictObject({
      type: z.literal("snapshot"),
      snapshotId: z.string().regex(/^sha256:[a-f0-9]{64}$/),
    }),
  ]),
  options: presentationOptionsSchema.default({}),
});
export type Presentation = z.output<typeof presentationSchema>;
export type PresentationOptions = z.output<typeof presentationOptionsSchema>;
export function parsePresentation(input: unknown): Presentation {
  const parsed = presentationSchema.safeParse(input);
  if (!parsed.success)
    throw new Error("Invalid TrackDraw presentation configuration.");
  return parsed.data;
}
