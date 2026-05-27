// ==========================================
// IMPLEMENTATION 1
// ==========================================
interface Point {
  readonly x: number;
  readonly y: number;
}
interface Rectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
function intersects(rectA: Rectangle, rectB: Rectangle): boolean {
  return (
    rectA.x < rectB.x + rectB.width &&
    rectA.x + rectA.width > rectB.x &&
    rectA.y < rectB.y + rectB.height &&
    rectA.y + rectA.height > rectB.y
  );
}

// ==========================================
// IMPLEMENTATION 2
// ==========================================
interface Point {
  readonly x: number;
  readonly y: number;
}
interface Rectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
function intersects(rectA: Rectangle, rectB: Rectangle): boolean {
  if (rectA.x + rectA.width <= rectB.x || rectB.x + rectB.width <= rectA.x) {
    return false;
  }
  if (rectA.y + rectA.height <= rectB.y || rectB.y + rectB.height <= rectA.y) {
    return false;
  }
  return true;
}

// ==========================================
// IMPLEMENTATION 3
// ==========================================
interface Point {
  readonly x: number;
  readonly y: number;
}
interface Rectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
function intersects(rectA: Rectangle, rectB: Rectangle): boolean {
  const centerAX = rectA.x + rectA.width / 2;
  const centerAY = rectA.y + rectA.height / 2;
  const centerBX = rectB.x + rectB.width / 2;
  const centerBY = rectB.y + rectB.height / 2;

  const distX = Math.abs(centerAX - centerBX);
  const distY = Math.abs(centerAY - centerBY);

  const minDistX = (rectA.width + rectB.width) / 2;
  const minDistY = (rectA.height + rectB.height) / 2;

  return distX < minDistX && distY < minDistY;
}

// ==========================================
// IMPLEMENTATION 4
// ==========================================
interface Point {
  readonly x: number;
  readonly y: number;
}
interface Rectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
function intersects(rectA: Rectangle, rectB: Rectangle): boolean {
  const x1 = Math.max(rectA.x, rectB.x);
  const x2 = Math.min(rectA.x + rectA.width, rectB.x + rectB.width);
  const y1 = Math.max(rectA.y, rectB.y);
  const y2 = Math.min(rectA.y + rectA.height, rectB.y + rectB.height);

  return x1 < x2 && y1 < y2;
}