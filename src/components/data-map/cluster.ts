/**
 * Grid clustering for DOM markers — and the dependency it deliberately does not take.
 *
 * `04-map-api.md` recommends `supercluster` (MIT, the standard). It is not taken, for a reason that
 * is specific rather than reflexive: supercluster's value is a hierarchical KD-tree that keeps
 * **hundreds of thousands** of points interactive, and DOM markers cap out in the **hundreds** —
 * that is the whole reason the cap and its dev-warning exist. At 500 points the tree buys nothing
 * measurable, while the package would be a **fifth engine** to contain, externalise, notice and
 * gate, for what is forty lines here.
 *
 * If `<PinMap>` ever grows a WebGL symbol mode, that mode wants native source clustering (`cluster:
 * true` on a geojson source) rather than supercluster anyway — so the dependency would not be the
 * answer then either.
 *
 * ## Why the grid is in PIXELS
 *
 * Two pins 40 px apart at z6 are ~400 km apart and must still merge; the same two at z14 are metres
 * apart and must not. Cluster radius is a screen distance, so the input is projected coordinates and
 * the answer changes with every zoom. Clustering in degrees produces the classic defect where pins
 * merge near the poles and never merge at the equator.
 */

export interface ClusterInput {
  readonly id: string;
  /** Projected position, in CSS pixels. */
  readonly x: number;
  readonly y: number;
}

export interface Cluster<T extends ClusterInput> {
  /** Stable across a re-cluster at the same zoom: derived from the members, not from an index — an
   *  index-based key makes React remount every bubble on every pan. */
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly members: readonly T[];
}

export interface ClusterOptions {
  /** Merge distance in CSS pixels. @default 48 */
  readonly radius?: number;
  /** Above this zoom, nothing clusters — the reader has zoomed in to see individuals. @default 14 */
  readonly maxZoom?: number;
}

/**
 * Bucket points into a grid of `radius`-sized cells, then emit one entry per non-empty cell.
 *
 * A grid rather than true distance-based agglomeration: agglomeration is O(n²) without a spatial
 * index and — more importantly — its output is **order-dependent**, so the same points cluster
 * differently depending on the array order, and a re-render with re-sorted rows visibly reshuffles
 * the map. A grid is deterministic in the points alone.
 *
 * The cost, stated: two points either side of a cell boundary stay separate even when they are one
 * pixel apart. Every grid clusterer has this, it is why bubbles sometimes sit close together, and it
 * is a fair trade for determinism.
 */
export function clusterPoints<T extends ClusterInput>(points: readonly T[], zoom: number, options: ClusterOptions = {}): readonly Cluster<T>[] {
  const radius = options.radius ?? 48;
  const maxZoom = options.maxZoom ?? 14;

  // Zoomed in past the threshold ⇒ every point is its own cluster. Returned through the same shape
  // so the caller has ONE rendering path rather than a branch that drifts.
  if (zoom > maxZoom || radius <= 0) {
    return points.map((point) => ({ id: point.id, x: point.x, y: point.y, members: [point] }));
  }

  const cells = new Map<string, T[]>();
  for (const point of points) {
    const key = `${Math.floor(point.x / radius)}:${Math.floor(point.y / radius)}`;
    const bucket = cells.get(key);
    if (bucket) bucket.push(point);
    else cells.set(key, [point]);
  }

  const clusters: Cluster<T>[] = [];
  for (const members of cells.values()) {
    const first = members[0];
    if (!first) continue;
    if (members.length === 1) {
      // A cell holding one point renders as that POINT, keeping its own id — so a lone pin never
      // turns into a "1" bubble, and its popup identity survives a pan.
      clusters.push({ id: first.id, x: first.x, y: first.y, members });
      continue;
    }
    let sumX = 0;
    let sumY = 0;
    for (const member of members) {
      sumX += member.x;
      sumY += member.y;
    }
    // The id is built from the MEMBERS so it is stable while the same points stay together. An
    // index or a cell key would change on every pan and React would remount every bubble.
    // Sorted so the id is the same set of members in any order — a re-render that re-sorts `rows`
    // must not remount every bubble.
    clusters.push(assemble(members, sumX / members.length, sumY / members.length));
  }
  return deoverlap(clusters, radius);
}

/** One cluster from a member set, at a given centre. The id is built from the MEMBERS so it is stable
 *  while the same points stay together — sorted, so a re-render that re-sorts `rows` does not remount
 *  every bubble. Shared by the grid pass and the de-overlap pass so an id cannot be built two ways. */
function assemble<T extends ClusterInput>(members: readonly T[], x: number, y: number): Cluster<T> {
  const ids = members.map((member) => member.id);
  ids.sort((a, b) => a.localeCompare(b));
  return { id: `cluster:${ids.join("|")}`, x, y, members };
}

/**
 * Merge clusters whose bubbles would OVERLAP — the pass the grid cannot do on its own.
 *
 * The grid guarantees that two points in the same cell merge. It guarantees nothing about the marks:
 * a cluster is drawn at its members' CENTROID, and two adjacent cells can put their centroids a few
 * pixels apart while the bubbles they carry are up to 56 px across. Measured on the showcase's own
 * kitchen sink, that is not a near-miss — several counts were completely hidden behind a neighbour,
 * which is a bubble encoding nothing at all.
 *
 * Placing each cluster at its CELL CENTRE would fix it arithmetically and is worse: the bubble stops
 * sitting on its data and the map reads as a grid. So the centroid stays and overlapping pairs merge,
 * which is also the honest answer — two bubbles a reader cannot separate ARE one group.
 *
 * **Deterministic, and that is a requirement rather than a nicety**: the pixel gate screenshots this
 * page, so the same points must always produce the same bubbles. Hence a stable sort before the sweep
 * and a fixed pass budget rather than "until nothing moves" — a merge moves a centroid, which can
 * create a new overlap, and an unbounded loop over floating-point positions is how that becomes
 * non-terminating.
 */
const DEOVERLAP_PASSES = 4;

function deoverlap<T extends ClusterInput>(clusters: readonly Cluster<T>[], radius: number): readonly Cluster<T>[] {
  // The separation the grid was already aiming for. Using `radius` rather than a bubble diameter keeps
  // this in the caller's own vocabulary — they tuned that number for their marks.
  const minimum = radius;
  let current: readonly Cluster<T>[] = clusters;

  for (let pass = 0; pass < DEOVERLAP_PASSES; pass++) {
    const { merged, anyMerge } = mergePass(current, minimum);
    current = merged;
    // Nothing overlapped, so nothing later will either — the positions are unchanged.
    if (!anyMerge) break;
  }

  return current;
}

/**
 * One de-overlap sweep. Its own function so the loop inside it is not nested inside the pass loop —
 * which `unicorn/no-break-in-nested-loop` objects to, and it is right: the two exits below
 * (`taken`, and `absorb`'s x-sorted early break) belong to different questions and should be readable
 * in separate scopes.
 */
function mergePass<T extends ClusterInput>(clusters: readonly Cluster<T>[], minimum: number): { merged: readonly Cluster<T>[]; anyMerge: boolean } {
  // Stable order, by position then id, so the greedy sweep picks the same pairs on every run — the
  // pixel gate screenshots this page, so identical points must produce identical bubbles.
  // A copy, sorted in place: `toSorted` is past this project's `lib` target, and `[...x].sort()` as one
  // expression trips `unicorn/no-array-sort` — the same shape `assemble` above already uses.
  const sorted = [...clusters];
  sorted.sort((a, b) => a.x - b.x || a.y - b.y || a.id.localeCompare(b.id));
  const merged: Cluster<T>[] = [];
  const taken = new Set<number>();
  let anyMerge = false;

  for (const [i, cluster] of sorted.entries()) {
    if (taken.has(i)) continue;
    const grown = absorb(sorted, i, taken, minimum);
    const same = grown.members.length === cluster.members.length;
    if (!same) anyMerge = true;
    merged.push(same ? cluster : assemble(grown.members, grown.sumX / grown.members.length, grown.sumY / grown.members.length));
  }

  return { merged, anyMerge };
}

/**
 * Everything cluster `i` swallows: itself, plus every later cluster whose centre is within `minimum`
 * of the group's RUNNING centre.
 *
 * Its own function because the sweep is a nested loop and `unicorn/no-break-in-nested-loop` is right
 * about why — the early exit below reads as an optimisation and is load-bearing, and a reader has to
 * be able to see its scope at a glance.
 */
function absorb<T extends ClusterInput>(
  clusters: readonly Cluster<T>[],
  i: number,
  taken: Set<number>,
  minimum: number
): { members: readonly T[]; sumX: number; sumY: number } {
  const start = clusters[i];
  if (!start) return { members: [], sumX: 0, sumY: 0 };
  let members: readonly T[] = start.members;
  let sumX = start.x * start.members.length;
  let sumY = start.y * start.members.length;

  for (let j = i + 1; j < clusters.length; j++) {
    if (taken.has(j)) continue;
    const other = clusters[j];
    if (!other) continue;
    const centreX = sumX / members.length;
    // Sorted by x, so once a candidate is further than `minimum` in x ALONE, so is every one after
    // it — that is what keeps this near-linear on a real distribution rather than O(n²).
    if (other.x - centreX > minimum) break;
    if (Math.hypot(other.x - centreX, other.y - sumY / members.length) >= minimum) continue;
    taken.add(j);
    members = [...members, ...other.members];
    sumX += other.x * other.members.length;
    sumY += other.y * other.members.length;
  }

  return { members, sumX, sumY };
}
