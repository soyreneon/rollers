export type DieSides = 4 | 6 | 8 | 10 | 12;
export type Vector3 = readonly [number, number, number];
export type DiceTone = "face" | "faceDark" | "faceLight";

export type NumberedFace = {
  value: number;
  normal: Vector3;
  labelUp: Vector3;
  vertices: readonly Vector3[];
  labelSegments: readonly (readonly [Vector3, Vector3])[];
  tone: DiceTone;
};

const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2;
const DIE_RADIUS = 1.55;

function subtract(a: Vector3, b: Vector3): Vector3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function add(a: Vector3, b: Vector3): Vector3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scale(vector: Vector3, amount: number): Vector3 {
  return [vector[0] * amount, vector[1] * amount, vector[2] * amount];
}

function dot(a: Vector3, b: Vector3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Vector3, b: Vector3): Vector3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function length(vector: Vector3): number {
  return Math.sqrt(dot(vector, vector));
}

function normalize(vector: Vector3): Vector3 {
  return scale(vector, 1 / length(vector));
}

function normalizeVertices(vertices: readonly Vector3[]): Vector3[] {
  const radius = Math.max(...vertices.map(length));
  return vertices.map((vertex) => scale(vertex, DIE_RADIUS / radius));
}

const DIGIT_SEGMENTS: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abdeg",
  "3": "abcdg",
  "4": "bcfg",
  "5": "acdfg",
  "6": "acdefg",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
};

function makeLabelSegments(
  value: number,
  center: Vector3,
  horizontal: Vector3,
  vertical: Vector3,
  inradius: number,
): (readonly [Vector3, Vector3])[] {
  const digits = String(value);
  const characterWidth = inradius * (digits.length === 1 ? 0.56 : 0.4);
  const characterHeight = inradius * 0.88;
  const gap = inradius * 0.04;
  const totalWidth = characterWidth * digits.length + gap * (digits.length - 1);
  const startX = -totalWidth / 2;
  const top = characterHeight / 2;
  const middle = 0;
  const bottom = -characterHeight / 2;
  const left = characterWidth * 0.1;
  const right = characterWidth * 0.9;
  const centerX = characterWidth / 2;
  const segments: Record<string, readonly [number, number, number, number]> = {
    a: [left, top, right, top],
    b: [right, top, right, middle],
    c: [right, middle, right, bottom],
    d: [left, bottom, right, bottom],
    e: [left, middle, left, bottom],
    f: [left, top, left, middle],
    g: [left, middle, right, middle],
  };
  const result: (readonly [Vector3, Vector3])[] = [];

  const point = (x: number, y: number): Vector3 =>
    add(center, add(scale(horizontal, x), scale(vertical, y)));

  digits.split("").forEach((digit, index) => {
    const offsetX = startX + index * (characterWidth + gap);
    const activeSegments = DIGIT_SEGMENTS[digit];
    const segmentBounds = activeSegments.split("").flatMap((segment) => {
      const [x1, , x2] = segments[segment];
      return [x1, x2];
    });
    const glyphCenter =
      (Math.min(...segmentBounds) + Math.max(...segmentBounds)) / 2;
    const glyphOffset = centerX - glyphCenter;

    for (const segment of activeSegments) {
      const [x1, y1, x2, y2] = segments[segment];
      result.push([
        point(offsetX + x1 - centerX + glyphOffset, y1),
        point(offsetX + x2 - centerX + glyphOffset, y2),
      ]);
    }
  });

  return result;
}

function createFaces(vertices: readonly Vector3[]): NumberedFace[] {
  const faceIndices = new Map<string, number[]>();
  const tolerance = 1e-5;

  for (let first = 0; first < vertices.length - 2; first += 1) {
    for (let second = first + 1; second < vertices.length - 1; second += 1) {
      for (let third = second + 1; third < vertices.length; third += 1) {
        const crossProduct = cross(
          subtract(vertices[second], vertices[first]),
          subtract(vertices[third], vertices[first]),
        );
        if (length(crossProduct) < tolerance) continue;

        let normal = normalize(crossProduct);
        let distance = dot(normal, vertices[first]);
        const signedDistances = vertices.map(
          (vertex) => dot(normal, vertex) - distance,
        );

        if (signedDistances.some((value) => value > tolerance)) {
          if (signedDistances.some((value) => value < -tolerance)) continue;
          normal = scale(normal, -1);
          distance *= -1;
        }

        const indices = vertices
          .map((vertex, index) =>
            Math.abs(dot(normal, vertex) - distance) < tolerance ? index : -1,
          )
          .filter((index) => index >= 0);
        if (indices.length < 3) continue;

        const key = indices.join(",");
        if (faceIndices.has(key)) continue;
        faceIndices.set(key, indices);
      }
    }
  }

  return Array.from(faceIndices.values()).map((indices, index) => {
    const faceCenter = scale(
      indices.reduce<Vector3>(
        (sum, vertexIndex) => add(sum, vertices[vertexIndex]),
        [0, 0, 0],
      ),
      1 / indices.length,
    );
    const normal = normalize(
      cross(
        subtract(vertices[indices[1]], vertices[indices[0]]),
        subtract(vertices[indices[2]], vertices[indices[0]]),
      ),
    );
    const outwardNormal =
      dot(normal, faceCenter) < 0 ? scale(normal, -1) : normal;
    const horizontal = normalize(subtract(vertices[indices[0]], faceCenter));
    const vertical = normalize(cross(outwardNormal, horizontal));
    const orderedVertices = [...indices].sort((a, b) => {
      const aOffset = subtract(vertices[a], faceCenter);
      const bOffset = subtract(vertices[b], faceCenter);
      const aAngle = Math.atan2(
        dot(aOffset, vertical),
        dot(aOffset, horizontal),
      );
      const bAngle = Math.atan2(
        dot(bOffset, vertical),
        dot(bOffset, horizontal),
      );
      return aAngle - bAngle;
    });
    const inradius = Math.min(
      ...orderedVertices.map((vertexIndex, edgeIndex) => {
        const start = vertices[vertexIndex];
        const end =
          vertices[orderedVertices[(edgeIndex + 1) % orderedVertices.length]];
        return (
          length(cross(subtract(end, start), subtract(faceCenter, start))) /
          length(subtract(end, start))
        );
      }),
    );
    const value = index + 1;
    const tones: DiceTone[] = ["face", "faceDark", "faceLight"];

    return {
      value,
      normal: outwardNormal,
      labelUp: vertical,
      vertices: orderedVertices.map((vertexIndex) => vertices[vertexIndex]),
      labelSegments: makeLabelSegments(
        value,
        faceCenter,
        horizontal,
        vertical,
        inradius,
      ),
      tone: tones[index % tones.length],
    };
  });
}

function createTetrahedronVertices(): Vector3[] {
  return normalizeVertices([
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ]);
}

function createOctahedronVertices(): Vector3[] {
  return normalizeVertices([
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ]);
}

function createDodecahedronVertices(): Vector3[] {
  const reciprocal = 1 / GOLDEN_RATIO;
  const vertices: Vector3[] = [];

  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) vertices.push([x, y, z]);
    }
  }
  for (const first of [-1, 1]) {
    for (const second of [-1, 1]) {
      vertices.push([0, first * reciprocal, second * GOLDEN_RATIO]);
      vertices.push([first * reciprocal, second * GOLDEN_RATIO, 0]);
      vertices.push([first * GOLDEN_RATIO, 0, second * reciprocal]);
    }
  }

  return normalizeVertices(vertices);
}

function createTrapezohedronVertices(): Vector3[] {
  const ringCount = 5;
  const height = 0.5;
  const vertices: Vector3[] = [];
  for (let index = 0; index < ringCount; index += 1) {
    const angle = (index / ringCount) * Math.PI * 2;
    vertices.push([Math.cos(angle), Math.sin(angle), height]);
  }
  for (let index = 0; index < ringCount; index += 1) {
    const angle = ((index + 0.5) / ringCount) * Math.PI * 2;
    vertices.push([Math.cos(angle), Math.sin(angle), -height]);
  }

  const primalFaces: number[][] = [
    Array.from({ length: ringCount }, (_, index) => index),
    Array.from(
      { length: ringCount },
      (_, index) => ringCount + ringCount - 1 - index,
    ),
  ];
  for (let index = 0; index < ringCount; index += 1) {
    const next = (index + 1) % ringCount;
    const previous = (index + ringCount - 1) % ringCount;
    primalFaces.push([index, next, ringCount + index]);
    primalFaces.push([index, ringCount + index, ringCount + previous]);
  }

  const dualVertices = primalFaces.map((face) => {
    const first = vertices[face[0]];
    let normal = normalize(
      cross(
        subtract(vertices[face[1]], first),
        subtract(vertices[face[2]], first),
      ),
    );
    if (dot(normal, first) < 0) normal = scale(normal, -1);
    return scale(normal, 1 / dot(normal, first));
  });

  return normalizeVertices(dualVertices);
}

export const POLYHEDRON_FACES: Readonly<
  Record<Exclude<DieSides, 6>, readonly NumberedFace[]>
> = {
  4: createFaces(createTetrahedronVertices()),
  8: createFaces(createOctahedronVertices()),
  10: createFaces(createTrapezohedronVertices()),
  12: createFaces(createDodecahedronVertices()),
};
