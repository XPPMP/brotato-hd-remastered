/**
 * Zero-allocation uniform grid spatial hash for 2400x1600 arena (default cellSize = 96).
 * Uses flat typed-array linked lists so insert(), clear(), queryRadius(), and findNearest()
 * perform zero heap allocations during fixed-timestep simulation loops.
 */
export class SpatialHash {
  readonly cellSize: number;
  readonly invCellSize: number;
  readonly width: number;
  readonly height: number;
  readonly cols: number;
  readonly rows: number;
  readonly numCells: number;
  readonly maxItems: number;

  private readonly head: Int32Array;
  private readonly next: Int32Array;
  private readonly itemIndices: Int32Array;
  private readonly xs: Float32Array;
  private readonly ys: Float32Array;
  private readonly radii: Float32Array;
  private count = 0;
  private maxRadiusInserted = 0;

  /** Pre-allocated scratch buffer callers can pass directly to queryRadius(). */
  readonly scratch: Int32Array;

  constructor(width = 2400, height = 1600, cellSize = 96, maxItems = 1600) {
    this.width = width;
    this.height = height;
    this.cellSize = cellSize;
    this.invCellSize = 1 / cellSize;
    this.cols = Math.max(1, Math.ceil(width / cellSize));
    this.rows = Math.max(1, Math.ceil(height / cellSize));
    this.numCells = this.cols * this.rows;
    this.maxItems = maxItems;

    this.head = new Int32Array(this.numCells);
    this.head.fill(-1);
    this.next = new Int32Array(maxItems);
    this.itemIndices = new Int32Array(maxItems);
    this.xs = new Float32Array(maxItems);
    this.ys = new Float32Array(maxItems);
    this.radii = new Float32Array(maxItems);
    this.scratch = new Int32Array(maxItems);
  }

  clear(): void {
    this.head.fill(-1);
    this.count = 0;
    this.maxRadiusInserted = 0;
  }

  insert(itemIndex: number, x: number, y: number, radius = 0): void {
    const n = this.count;
    if (n >= this.maxItems) return;

    let cx = (x * this.invCellSize) | 0;
    let cy = (y * this.invCellSize) | 0;
    if (cx < 0) cx = 0;
    else if (cx >= this.cols) cx = this.cols - 1;
    if (cy < 0) cy = 0;
    else if (cy >= this.rows) cy = this.rows - 1;

    const cell = cy * this.cols + cx;
    this.itemIndices[n] = itemIndex;
    this.xs[n] = x;
    this.ys[n] = y;
    this.radii[n] = radius;
    this.next[n] = this.head[cell];
    this.head[cell] = n;
    this.count = n + 1;
    if (radius > this.maxRadiusInserted) this.maxRadiusInserted = radius;
  }

  /**
   * Populates `out` with item indices whose circle intersects (x, y, radius).
   * Returns the number of matching items written.
   */
  queryRadius(
    x: number,
    y: number,
    radius: number,
    out: Int32Array = this.scratch
  ): number {
    const pad = radius + this.maxRadiusInserted;
    let minCx = ((x - pad) * this.invCellSize) | 0;
    let maxCx = ((x + pad) * this.invCellSize) | 0;
    let minCy = ((y - pad) * this.invCellSize) | 0;
    let maxCy = ((y + pad) * this.invCellSize) | 0;

    if (minCx < 0) minCx = 0;
    if (maxCx >= this.cols) maxCx = this.cols - 1;
    if (minCy < 0) minCy = 0;
    if (maxCy >= this.rows) maxCy = this.rows - 1;

    let found = 0;
    const maxOut = out.length;

    for (let cy = minCy; cy <= maxCy; cy++) {
      const rowOffset = cy * this.cols;
      for (let cx = minCx; cx <= maxCx; cx++) {
        let node = this.head[rowOffset + cx];
        while (node !== -1) {
          const dx = this.xs[node] - x;
          const dy = this.ys[node] - y;
          const rSum = radius + this.radii[node];
          if (dx * dx + dy * dy <= rSum * rSum) {
            if (found < maxOut) {
              out[found++] = this.itemIndices[node];
            } else {
              return found;
            }
          }
          node = this.next[node];
        }
      }
    }

    return found;
  }

  /**
   * Returns the itemIndex of the closest entity within `maxRange` (center-to-edge),
   * or -1 if none found.
   */
  findNearest(
    x: number,
    y: number,
    maxRange: number,
    excludeItemIndex = -1,
    ignoreTrees = false,
    treeFlags?: Uint8Array
  ): number {
    const pad = maxRange + this.maxRadiusInserted;
    let minCx = ((x - pad) * this.invCellSize) | 0;
    let maxCx = ((x + pad) * this.invCellSize) | 0;
    let minCy = ((y - pad) * this.invCellSize) | 0;
    let maxCy = ((y + pad) * this.invCellSize) | 0;

    if (minCx < 0) minCx = 0;
    if (maxCx >= this.cols) maxCx = this.cols - 1;
    if (minCy < 0) minCy = 0;
    if (maxCy >= this.rows) maxCy = this.rows - 1;

    let bestItem = -1;
    let bestDistSq = Infinity;

    for (let cy = minCy; cy <= maxCy; cy++) {
      const rowOffset = cy * this.cols;
      for (let cx = minCx; cx <= maxCx; cx++) {
        let node = this.head[rowOffset + cx];
        while (node !== -1) {
          const idx = this.itemIndices[node];
          if (idx !== excludeItemIndex && (!ignoreTrees || !treeFlags || treeFlags[idx] === 0)) {
            const dx = this.xs[node] - x;
            const dy = this.ys[node] - y;
            const distSq = dx * dx + dy * dy;
            const allowed = maxRange + this.radii[node];
            if (distSq <= allowed * allowed && distSq < bestDistSq) {
              bestDistSq = distSq;
              bestItem = idx;
            }
          }
          node = this.next[node];
        }
      }
    }

    return bestItem;
  }
}
