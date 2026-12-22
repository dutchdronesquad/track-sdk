import type { AppearanceReference } from "./appearance/registry.js";
export type UUID = string;

export type ShapeKind =
  | "gate"
  | "tower"
  | "flag"
  | "tree"
  | "hedge"
  | "gymbench"
  | "vaultingbox"
  | "cone"
  | "label"
  | "polyline"
  | "startfinish"
  | "ladder"
  | "divegate"
  | "barrier"
  | "tunnel";

export interface BaseShape {
  appearance?: AppearanceReference;
  id: UUID;
  kind: ShapeKind;
  name?: string;
  x: number; // meters
  y: number; // meters
  rotation: number; // degrees
  frontOffsetDeg?: number; // optional extra front-facing offset for guides/exports
  locked?: boolean;
  color?: string; // #RRGGBB or CSS color
  meta?: Record<string, unknown>;
}

export interface GateShape extends BaseShape {
  kind: "gate";
  /** Closed practice frame. Absent for existing open, panel and PVC gates. */
  frameProfile?: "rectangle" | "hoop" | "hexagon";
  /** Floor to bottom of the clear opening, for closed frames only. */
  elevation?: number;
  width: number; // m (inner opening)
  height: number; // m (clearance height)
  thick?: number; // m (post thickness)
}

export interface TowerShape extends BaseShape {
  kind: "tower";
  width: number; // m inner opening width
  height: number; // m clearance height for each stacked opening
  levels?: number; // number of stacked openings
  elevation?: number; // m bottom clearance below the first opening
  thick?: number; // m post thickness
}

export interface FlagShape extends BaseShape {
  kind: "flag";
  radius: number; // m footprint
  poleHeight?: number; // m AGL
}

interface MeasuredDimensions extends BaseShape {
  length: number;
  depth: number;
  height: number;
}
export type PlantShape =
  | (MeasuredDimensions & { kind: "tree" })
  | (MeasuredDimensions & { kind: "hedge" });
export type GymShape =
  | (MeasuredDimensions & { kind: "gymbench" })
  | (MeasuredDimensions & { kind: "vaultingbox" });

export interface ConeShape extends BaseShape {
  kind: "cone";
  radius: number; // m
}

export interface LabelShape extends BaseShape {
  kind: "label";
  text: string;
  fontSize?: number; // px on canvas
  project?: boolean; // if true: flat on ground in 3D; if false (default): billboard float
}

export interface StartFinishShape extends BaseShape {
  kind: "startfinish";
  width: number; // m (inner opening)
}

export interface LadderShape extends BaseShape {
  kind: "ladder";
  width: number; // m horizontal span
  height: number; // m total height across all gate openings
  thick?: number; // m frame thickness (default 0.20)
  rungs: number; // count of gate openings
  elevation?: number; // m bottom clearance above ground (default 0)
}

export interface DiveGateShape extends BaseShape {
  kind: "divegate";
  width: number; // m width of flying opening (or square frame side for generic variant)
  height?: number; // m secondary opening/footprint span, depending on variant (defaults to width for square frame)
  thick?: number; // m frame/panel width (default 0.20)
  tilt?: number; // degrees from vertical: 0=vertical wall, 90=flat/horizontal (generic only)
  elevation?: number; // m height of frame center above ground (generic variant, default 3.0)
}

export type BarrierVariant = "hurdle" | "banner" | "fence" | "net";

export interface BarrierShape extends BaseShape {
  kind: "barrier";
  variant: BarrierVariant;
  width: number; // m horizontal span
  height: number; // m height above ground (top of barrier)
}

/**
 * Straight closed tunnel resting on the floor. Width and height describe the
 * clear opening (a round tunnel's diameter, a hexagon's distance across the
 * flats); length is the travel distance between the two opening planes.
 * Rotation follows the gate convention, so the route passes along the local
 * forward axis.
 */
export interface TunnelShape extends BaseShape {
  kind: "tunnel";
  /** Cross-section. Absent means rectangle. */
  profile?: "rectangle" | "round" | "hexagon";
  width: number; // m clear opening width, diameter or across flats
  height: number; // m clear opening height (equals width unless rectangle)
  length: number; // m travel length between the opening planes
  thick?: number; // m wall thickness outside the clear opening (default 0.02)
}

export interface PolylinePoint {
  x: number;
  y: number;
  z?: number; // meters AGL
}

export interface PolylineShape extends BaseShape {
  kind: "polyline";
  /** Sampled approach, separate from the timed lap. */
  leadIn?: PolylinePoint[];
  points: PolylinePoint[];
  closed?: boolean;
  strokeWidth?: number; // m
  showArrows?: boolean;
  arrowSpacing?: number; // m
  smooth?: boolean;
}

export type Shape =
  | GateShape
  | TowerShape
  | FlagShape
  | PlantShape
  | GymShape
  | ConeShape
  | LabelShape
  | PolylineShape
  | StartFinishShape
  | LadderShape
  | DiveGateShape
  | BarrierShape
  | TunnelShape;

export type ShapeDraft<T extends Shape = Shape> = T extends Shape
  ? Omit<T, "id">
  : never;

export interface FieldSpec {
  ceilingHeight?: number;
  venue?: "alkmaar";
  width: number; // m
  height: number; // m
  origin: "tl" | "bl";
  gridStep: number; // m
  ppm: number; // pixels per meter
}

/** The read-only renderer consumes the portable snapshot design. */
export type TrackDesign = import("./snapshot/types.js").ViewerDesign;
