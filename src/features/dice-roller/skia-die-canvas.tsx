import { Canvas, Circle, Group, Path, Skia } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { useAppTheme } from "@/theme/use-app-theme";

import { styles } from "./skia-die-canvas.styles";

const CANVAS_SIZE = 280;
const CAMERA_DISTANCE = 5;
const DIE_RADIUS = 62;
const PIP_RADIUS = 0.14;
const PIP_SEGMENTS = 16;
// Under perspective, a face is visible only if normal.z > 1 / CAMERA_DISTANCE.
const VISIBILITY_THRESHOLD = 1 / CAMERA_DISTANCE;

type Vector3 = readonly [number, number, number];
type Tone = "face" | "faceDark" | "faceLight";
type PathBuilder = ReturnType<typeof Skia.PathBuilder.Make>;

type FaceDefinition = {
  value: number;
  normal: Vector3;
  horizontal: Vector3;
  vertical: Vector3;
  tone: Tone;
};

const FACE_DEFINITIONS: readonly FaceDefinition[] = [
  {
    value: 1,
    normal: [0, 0, 1],
    horizontal: [1, 0, 0],
    vertical: [0, 1, 0],
    tone: "face",
  },
  {
    value: 6,
    normal: [0, 0, -1],
    horizontal: [-1, 0, 0],
    vertical: [0, 1, 0],
    tone: "faceDark",
  },
  {
    value: 3,
    normal: [1, 0, 0],
    horizontal: [0, 0, -1],
    vertical: [0, 1, 0],
    tone: "faceLight",
  },
  {
    value: 4,
    normal: [-1, 0, 0],
    horizontal: [0, 0, 1],
    vertical: [0, 1, 0],
    tone: "faceDark",
  },
  {
    value: 2,
    normal: [0, 1, 0],
    horizontal: [1, 0, 0],
    vertical: [0, 0, -1],
    tone: "faceLight",
  },
  {
    value: 5,
    normal: [0, -1, 0],
    horizontal: [1, 0, 0],
    vertical: [0, 0, 1],
    tone: "face",
  },
];

const PIP_POSITIONS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[0, 0]],
  2: [
    [-0.5, -0.5],
    [0.5, 0.5],
  ],
  3: [
    [-0.5, -0.5],
    [0, 0],
    [0.5, 0.5],
  ],
  4: [
    [-0.5, -0.5],
    [0.5, -0.5],
    [-0.5, 0.5],
    [0.5, 0.5],
  ],
  5: [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0, 0],
    [-0.5, 0.5],
    [0.5, 0.5],
  ],
  6: [
    [-0.5, -0.5],
    [0, -0.5],
    [0.5, -0.5],
    [-0.5, 0.5],
    [0, 0.5],
    [0.5, 0.5],
  ],
};

function localPoint(def: FaceDefinition, h: number, v: number): Vector3 {
  return [
    def.normal[0] + def.horizontal[0] * h + def.vertical[0] * v,
    def.normal[1] + def.horizontal[1] * h + def.vertical[1] * v,
    def.normal[2] + def.horizontal[2] * h + def.vertical[2] * v,
  ];
}

// Static geometry: computed once at module level, never per frame.
const FACE_GEOMETRY = FACE_DEFINITIONS.map((def) => ({
  normal: def.normal,
  corners: (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const
  ).map(([h, v]) => localPoint(def, h, v)),
  pips: PIP_POSITIONS[def.value].map(([ph, pv]) =>
    Array.from({ length: PIP_SEGMENTS }, (_, i) => {
      const angle = (i / PIP_SEGMENTS) * Math.PI * 2;
      return localPoint(
        def,
        ph + Math.cos(angle) * PIP_RADIUS,
        pv + Math.sin(angle) * PIP_RADIUS,
      );
    }),
  ),
}));

type View = {
  cosX: number;
  sinX: number;
  cosY: number;
  sinY: number;
  radius: number;
  center: number;
};

function createView(
  rotationX: number,
  rotationY: number,
  scale: number,
  size: number,
): View {
  "worklet";
  return {
    cosX: Math.cos(rotationX),
    sinX: Math.sin(rotationX),
    cosY: Math.cos(rotationY),
    sinY: Math.sin(rotationY),
    radius: ((DIE_RADIUS * size) / CANVAS_SIZE) * scale,
    center: size / 2,
  };
}

function rotatedZ(view: View, p: Vector3): number {
  "worklet";
  const z = p[1] * view.sinX + p[2] * view.cosX;
  return -p[0] * view.sinY + z * view.cosY;
}

function isFaceVisible(view: View, normal: Vector3): boolean {
  "worklet";
  return rotatedZ(view, normal) > VISIBILITY_THRESHOLD;
}

function project(view: View, p: Vector3): readonly [number, number] {
  "worklet";
  const y = p[1] * view.cosX - p[2] * view.sinX;
  const z = p[1] * view.sinX + p[2] * view.cosX;
  const x = p[0] * view.cosY + z * view.sinY;
  const zr = -p[0] * view.sinY + z * view.cosY;
  const perspective = CAMERA_DISTANCE / (CAMERA_DISTANCE - zr);
  const k = perspective * view.radius;
  return [view.center + x * k, view.center - y * k];
}

function addPolygon(
  builder: PathBuilder,
  view: View,
  points: readonly Vector3[],
) {
  "worklet";
  const first = project(view, points[0]);
  builder.moveTo(first[0], first[1]);
  for (let i = 1; i < points.length; i += 1) {
    const p = project(view, points[i]);
    builder.lineTo(p[0], p[1]);
  }
  builder.close();
}

type SkiaDieCanvasProps = {
  rotationX: SharedValue<number>;
  rotationY: SharedValue<number>;
  scale: SharedValue<number>;
  size: number;
  accessibilityLabel: string;
};

function DieFace({
  index,
  color,
  ink,
  rotationX,
  rotationY,
  scale,
  size,
}: {
  index: number;
  color: string;
  ink: string;
  rotationX: SharedValue<number>;
  rotationY: SharedValue<number>;
  scale: SharedValue<number>;
  size: number;
}) {
  const facePath = useDerivedValue(() => {
    const builder = Skia.PathBuilder.Make();
    const view = createView(
      rotationX.value,
      rotationY.value,
      scale.value,
      size,
    );
    const geometry = FACE_GEOMETRY[index];
    if (isFaceVisible(view, geometry.normal)) {
      addPolygon(builder, view, geometry.corners);
    }
    return builder.build();
  });

  const pipsPath = useDerivedValue(() => {
    const builder = Skia.PathBuilder.Make();
    const view = createView(
      rotationX.value,
      rotationY.value,
      scale.value,
      size,
    );
    const geometry = FACE_GEOMETRY[index];
    if (isFaceVisible(view, geometry.normal)) {
      for (const pip of geometry.pips) addPolygon(builder, view, pip);
    }
    return builder.build();
  });

  return (
    <>
      <Path path={facePath} color={color} />
      <Path path={pipsPath} color={ink} />
    </>
  );
}

export default function SkiaDieCanvas({
  rotationX,
  rotationY,
  scale,
  size,
  accessibilityLabel,
}: SkiaDieCanvasProps) {
  const theme = useAppTheme();
  const colors = useMemo(
    () => FACE_DEFINITIONS.map((def) => theme.colors.dice[def.tone]),
    [theme],
  );

  // Closed outline of every visible face: proper joins, and nothing is
  // drawn for faces hidden from the camera.
  const edgesPath = useDerivedValue(() => {
    const builder = Skia.PathBuilder.Make();
    const view = createView(
      rotationX.value,
      rotationY.value,
      scale.value,
      size,
    );
    for (const geometry of FACE_GEOMETRY) {
      if (isFaceVisible(view, geometry.normal)) {
        addPolygon(builder, view, geometry.corners);
      }
    }
    return builder.build();
  });

  return (
    <Canvas
      accessible
      accessibilityLabel={accessibilityLabel}
      style={{ ...styles.canvas, width: size, height: size }}
    >
      <Group opacity={0.42}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={(112 * size) / CANVAS_SIZE}
          color={theme.colors.dice.glow}
        />
      </Group>
      {FACE_DEFINITIONS.map((def, index) => (
        <DieFace
          key={def.value}
          index={index}
          color={colors[index]}
          ink={theme.colors.dice.ink}
          rotationX={rotationX}
          rotationY={rotationY}
          scale={scale}
          size={size}
        />
      ))}
      <Path
        path={edgesPath}
        color={theme.colors.dice.accent}
        strokeJoin="round"
        strokeCap="round"
        strokeWidth={(7.2 * size) / CANVAS_SIZE}
        style="stroke"
      />
    </Canvas>
  );
}
