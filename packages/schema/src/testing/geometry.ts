import type { PolylineShape } from "../shape-types.js";

type Vector = [number, number, number];

export interface GeometryFixture {
  line: PolylineShape;
  pointCount: number;
  samples: { index: number; x: number; y: number }[];
  totalLength2D: number;
  length: number;
  playbackLength: number;
  poses: {
    progress: number;
    position: Vector;
    lookTarget: Vector;
    up: Vector;
    bankAngle: number;
  }[];
  placement: {
    field: { width: number; height: number; ceilingHeight: number };
    offset: Vector;
    tooLarge: boolean;
  };
}

// Use a seamless lap for closed lines. Each pose starts with zero previous bank.
export const poseSettings = {
  speedMps: 7,
  uptilt: 15,
  bankingEnabled: true,
  fov: 72,
};
export const geometryFixtures: GeometryFixture[] = [
  {
    line: {
      id: "Canal climb",
      kind: "polyline",
      x: 0,
      y: 0,
      rotation: 0,
      smooth: true,
      closed: false,
      points: [
        { x: 4, y: 6, z: 1 },
        { x: 9, y: 9, z: 2 },
        { x: 16, y: 5, z: 4 },
        { x: 25, y: 10, z: 1.5 },
      ],
    },
    pointCount: 53,
    samples: [
      { index: 0, x: 4, y: 6 },
      { index: 7, x: 5.90396321, y: 7.43858398 },
      { index: 24, x: 11.5924286, y: 7.66972031 },
      { index: 52, x: 25, y: 10 },
    ],
    totalLength2D: 24.18883978,
    length: 25.23126927,
    playbackLength: 25.23126927,
    poses: [
      {
        progress: 0,
        position: [3.77031409, 2.00522926, 5.84624707],
        lookTarget: [4.59774714, 1.92212002, 6.40162748],
        up: [0.0664834, 0.99653024, 0.05007433],
        bankAngle: -0.00531247,
      },
      {
        progress: 0.375,
        position: [11.6487155, 3.96834709, 7.63145322],
        lookTarget: [12.39348368, 3.98928374, 6.96445845],
        up: [-0.07871618, 0.99528598, -0.05665315],
        bankAngle: 0.00144893,
      },
      {
        progress: 0.825,
        position: [21.2658539, 3.82084692, 7.45830615],
        lookTarget: [22.00505355, 3.40491879, 7.98801142],
        up: [0.34786164, 0.90926813, 0.22852518],
        bankAngle: -0.00051386,
      },
      {
        progress: 1,
        position: [24.7647753, 2.61792546, 9.86414908],
        lookTarget: [25.31216592, 1.84552701, 10.18627351],
        up: [0.65901587, 0.63508426, 0.40294674],
        bankAngle: 0,
      },
    ],
    placement: {
      field: { width: 46, height: 42, ceilingHeight: 11 },
      offset: [8.5, 0, 13.48625358],
      tooLarge: false,
    },
  },
  {
    line: {
      id: "Hangar lap",
      kind: "polyline",
      x: 0,
      y: 0,
      rotation: 0,
      smooth: true,
      closed: true,
      points: [
        { x: 50, y: 20, z: 1 },
        { x: 63, y: 18, z: 3 },
        { x: 72, y: 27, z: 5 },
        { x: 64, y: 39, z: 2 },
        { x: 51, y: 34, z: 1 },
      ],
    },
    pointCount: 87,
    samples: [
      { index: 0, x: 50, y: 20 },
      { index: 7, x: 54.2371303, y: 17.87749886 },
      { index: 24, x: 67.51218003, y: 20.60836172 },
      { index: 86, x: 50, y: 20 },
    ],
    totalLength2D: 54.23146188,
    length: 71.78246682,
    playbackLength: 71.78246682,
    poses: [
      {
        progress: 0,
        position: [49.80639426, 2.01964172, 20.19998798],
        lookTarget: [50.57921412, 2.15888601, 19.58082686],
        up: [-0.09451072, 0.99000513, 0.1046784],
        bankAngle: -0.05593402,
      },
      {
        progress: 0.375,
        position: [71.92536453, 6.06272076, 26.43131692],
        lookTarget: [71.90054215, 6.02037718, 27.43011163],
        up: [-0.01397235, 0.99901966, 0.04200588],
        bankAngle: -0.04772622,
      },
      {
        progress: 0.825,
        position: [50.11539343, 1.98089143, 32.43961431],
        lookTarget: [49.80324116, 1.99502154, 31.48968732],
        up: [-0.00560094, 0.99984464, 0.01671314],
        bankAngle: -0.01818852,
      },
      {
        progress: 1,
        position: [49.80639426, 2.01964172, 20.19998798],
        lookTarget: [50.57921412, 2.15888601, 19.58082686],
        up: [-0.09451072, 0.99000513, 0.1046784],
        bankAngle: -0.05593402,
      },
    ],
    placement: {
      field: { width: 46, height: 42, ceilingHeight: 11 },
      offset: [-37.38930579, 0, -7.3232288],
      tooLarge: false,
    },
  },
  {
    line: {
      id: "Long crossing",
      kind: "polyline",
      x: 0,
      y: 0,
      rotation: 0,
      smooth: true,
      closed: false,
      points: [
        { x: 1, y: 8, z: 2 },
        { x: 26, y: 8, z: 2 },
        { x: 55, y: 8, z: 2 },
      ],
    },
    pointCount: 36,
    samples: [
      { index: 0, x: 1, y: 8 },
      { index: 7, x: 10.6365294, y: 8 },
      { index: 24, x: 37.121572, y: 8 },
      { index: 35, x: 55, y: 8 },
    ],
    totalLength2D: 54,
    length: 54,
    playbackLength: 54,
    poses: [
      {
        progress: 0,
        position: [0.72, 3.05, 8],
        lookTarget: [1.71994765, 3.03976806, 8],
        up: [0.01023194, 0.99994765, 0],
        bankAngle: 0,
      },
      {
        progress: 0.375,
        position: [20.96999265, 3.05, 8],
        lookTarget: [21.96994029, 3.03976677, 8],
        up: [0.01023323, 0.99994764, 0],
        bankAngle: 0,
      },
      {
        progress: 0.825,
        position: [45.26999944, 3.05, 8],
        lookTarget: [46.26994708, 3.03976738, 8],
        up: [0.01023262, 0.99994765, 0],
        bankAngle: 0,
      },
      {
        progress: 1,
        position: [54.72, 3.05, 8],
        lookTarget: [55.40005036, 2.31683459, 8],
        up: [0.73316541, 0.68005036, 0],
        bankAngle: 0,
      },
    ],
    placement: {
      field: { width: 46, height: 42, ceilingHeight: 11 },
      offset: [-5, 0, 13],
      tooLarge: true,
    },
  },
];
