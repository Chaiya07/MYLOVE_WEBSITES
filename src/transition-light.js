export function coverScaleForPoint(x, y, width, height, solidRadius = 0.68) {
  if (
    ![x, y, width, height, solidRadius].every(Number.isFinite) ||
    width <= 0 ||
    height <= 0 ||
    solidRadius <= 0 ||
    solidRadius > 1
  ) {
    throw new RangeError("A valid viewport point and solid radius are required.");
  }

  const farthestCorner = Math.max(
    Math.hypot(x, y),
    Math.hypot(width - x, y),
    Math.hypot(x, height - y),
    Math.hypot(width - x, height - y)
  );

  return (farthestCorner / Math.max(width, height)) / solidRadius + 0.06;
}

export function positionTransitionLight(x, y, width, height) {
  const radius = Math.max(width, height);
  return {
    x: x - radius,
    y: y - radius,
    scale: 0.001,
    opacity: 0,
    coverScale: coverScaleForPoint(x, y, width, height)
  };
}
