// ==========================================
// IMPLEMENTATION 1
// ==========================================
interface Point { readonly x: number; readonly y: number; } interface Rectangle { readonly x: number; readonly y: number; readonly width: number; readonly height: number; }
function unionArea(rectA: Rectangle, rectB: Rectangle): number {
  const areaA = rectA.width * rectA.height;
  const areaB = rectB.width * rectB.height;

  const xOverlap = Math.max(0, Math.min(rectA.x + rectA.width, rectB.x + rectB.width) - Math.max(rectA.x, rectB.x));
  const yOverlap = Math.max(0, Math.min(rectA.y + rectA.height, rectB.y + rectB.height) - Math.max(rectA.y, rectB.y));
  const overlapArea = xOverlap * yOverlap;

  return areaA + areaB - overlapArea;
}

// ==========================================
// IMPLEMENTATION 2
// ==========================================
interface Point { readonly x: number; readonly y: number; } interface Rectangle { readonly x: number; readonly y: number; readonly width: number; readonly height: number; }
function unionArea(rectA: Rectangle, rectB: Rectangle): number {
  const areaA = rectA.width * rectA.height;
  const areaB = rectB.width * rectB.height;

  if (
    rectA.x + rectA.width <= rectB.x ||
    rectB.x + rectB.width <= rectA.x ||
    rectA.y + rectA.height <= rectB.y ||
    rectB.y + rectB.height <= rectA.y
  ) {
    return areaA + areaB;
  }

  const x1 = Math.max(rectA.x, rectB.x);
  const y1 = Math.max(rectA.y, rectB.y);
  const x2 = Math.min(rectA.x + rectA.width, rectB.x + rectB.width);
  const y2 = Math.min(rectA.y + rectA.height, rectB.y + rectB.height);

  const overlapArea = (x2 - x1) * (y2 - y1);
  return areaA + areaB - overlapArea;
}

// ==========================================
// IMPLEMENTATION 3
// ==========================================
interface Point { readonly x: number; readonly y: number; } interface Rectangle { readonly x: number; readonly y: number; readonly width: number; readonly height: number; }
function unionArea(rectA: Rectangle, rectB: Rectangle): number {
  const norm = (r: Rectangle) => {
    const w = Math.abs(r.width);
    const h = Math.abs(r.height);
    const x = r.width >= 0 ? r.x : r.x + r.width;
    const y = r.height >= 0 ? r.y : r.y + r.height;
    return { x, y, w, h };
  };

  const r1 = norm(rectA);
  const r2 = norm(rectB);

  const area1 = r1.w * r1.h;
  const area2 = r2.w * r2.h;

  const overlapW = Math.max(0, Math.min(r1.x + r1.w, r2.x + r2.w) - Math.max(r1.x, r2.x));
  const overlapH = Math.max(0, Math.min(r1.y + r1.h, r2.y + r2.h) - Math.max(r1.y, r2.y));

  return area1 + area2 - (overlapW * overlapH);
}

// ==========================================
// IMPLEMENTATION 4
// ==========================================
interface Point { readonly x: number; readonly y: number; } interface Rectangle { readonly x: number; readonly y: number; readonly width: number; readonly height: number; }
function unionArea(rectA: Rectangle, rectB: Rectangle): number {
  const aX1 = rectA.x, aY1 = rectA.y, aX2 = rectA.x + rectA.width, aY2 = rectA.y + rectA.height;
  const bX1 = rectB.x, bY1 = rectB.y, bX2 = rectB.x + rectB.width, bY2 = rectB.y + rectB.height;

  const totalArea = (rectA.width * rectA.height) + (rectB.width * rectB.height);

  const overlapWidth = Math.max(0, Math.min(aX2, bX2) - Math.max(aX1, bX1));
  const overlapHeight = Math.max(0, Math.min(aY2, bY2) - Math.max(aY1, bY1));

  return totalArea - (overlapWidth * overlapHeight);
}

// ==========================================
// IMPLEMENTATION 5
// ==========================================
interface Point { readonly x: number; readonly y: number; } interface Rectangle { readonly x: number; readonly y: number; readonly width: number; readonly height: number; }
function unionArea(rectA: Rectangle, rectB: Rectangle): number {
  const getArea = (r: Rectangle) => r.width * r.height;

  const ix = Math.max(rectA.x, rectB.x);
  const iy = Math.max(rectA.y, rectB.y);
  const iw = Math.min(rectA.x + rectA.width, rectB.x + rectB.width) - ix;
  const ih = Math.min(rectA.y + rectA.height, rectB.y + rectB.height) - iy;

  const intersectArea = (iw > 0 && ih > 0) ? iw * ih : 0;

  return getArea(rectA) + getArea(rectB) - intersectArea;
}

// ==========================================
// IMPLEMENTATION 6
// ==========================================
interface Point { readonly x: number; readonly y: number; } interface Rectangle { readonly x: number; readonly y: number; readonly width: number; readonly height: number; }
function unionArea(rectA: Rectangle, rectB: Rectangle): number {
  const overlap = (min1: number, max1: number, min2: number, max2: number): number => {
    const dist = Math.min(max1, max2) - Math.max(min1, min2);
    return dist > 0 ? dist : 0;
  };

  const overlapX = overlap(rectA.x, rectA.x + rectA.width, rectB.x, rectB.x + rectB.width);
  const overlapY = overlap(rectA.y, rectA.y + rectA.height, rectB.y, rectB.y + rectB.height);

  return (rectA.width * rectA.height) + (rectB.width * rectB.height) - (overlapX * overlapY);
}

// ==========================================
// IMPLEMENTATION 7
// ==========================================
interface Point { readonly x: number; readonly y: number; } interface Rectangle { readonly x: number; readonly y: number; readonly width: number; readonly height: number; }
function unionArea(rectA: Rectangle, rectB: Rectangle): number {
  const area = (w: number, h: number) => Math.max(0, w) * Math.max(0, h);
  
  const left = Math.max(rectA.x, rectB.x);
  const right = Math.min(rectA.x + rectA.width, rectB.x + rectB.width);
  const top = Math.max(rectA.y, rectB.y);
  const bottom = Math.min(rectA.y + rectA.height, rectB.y + rectB.height);

  const overlapArea = (right > left && bottom > top) ? (right - left) * (bottom - top) : 0;
  return area(rectA.width, rectA.height) + area(rectB.width, rectB.height) - overlapArea;
}