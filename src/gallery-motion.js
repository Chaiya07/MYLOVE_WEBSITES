const entryRotations = [-24, 26, -22, 28];
const settledRotations = [-2, 2, -1.5, 1.5];

export function getGalleryPhotoPose(index, viewportWidth) {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    !Number.isFinite(viewportWidth) ||
    viewportWidth <= 0
  ) {
    throw new RangeError("A valid photo index and viewport width are required.");
  }

  const cycleIndex = index % entryRotations.length;
  const direction = index % 2 === 0 ? -1 : 1;
  return {
    entryX: direction * viewportWidth / 2,
    entryRotation: entryRotations[cycleIndex],
    settledRotation: settledRotations[cycleIndex]
  };
}
