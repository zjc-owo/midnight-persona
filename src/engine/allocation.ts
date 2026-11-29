export type Triple = [number, number, number];
export type BucketIndex = 0 | 1 | 2;

export const INITIAL_ALLOCATION: Triple = [20, 20, 20];

export function allocationSum(values: Triple): number {
  return values[0] + values[1] + values[2];
}

export function allocationRemaining(values: Triple, total = 100): number {
  return Math.max(0, total - allocationSum(values));
}

/**
 * Updates one bucket in a 3-bucket 100-point budget:
 * - Lowering a bucket releases points cleanly into the unallocated pool (never surprises other buckets).
 * - Raising a bucket consumes from the unallocated pool first (never surprises other buckets).
 * - If raising beyond `current + remaining`, smoothly borrows the overflow from the
 *   LEAST-recently-touched other bucket first, protecting the bucket the user just tuned.
 */
export function updateAllocationBudget(
  prev: Triple,
  idx: BucketIndex,
  targetRaw: number,
  touchOrder: BucketIndex[],
  total = 100,
): { values: Triple; touchOrder: BucketIndex[] } {
  const next: Triple = [...prev] as Triple;
  const target = Math.max(0, Math.min(total, Math.round(targetRaw)));
  const current = prev[idx];
  const delta = target - current;

  const nextOrder: BucketIndex[] = [
    ...touchOrder.filter((i) => i !== idx),
    idx,
  ];

  if (delta === 0) {
    return { values: next, touchOrder: nextOrder };
  }

  if (delta < 0) {
    // Dragging down: release freed points to the unallocated pool; leave other buckets untouched
    next[idx] = target;
    return { values: next, touchOrder: nextOrder };
  }

  // Dragging up: first consume from unallocated remaining pool
  const remaining = Math.max(0, total - allocationSum(prev));
  let overflow = delta - remaining;

  if (overflow <= 0) {
    next[idx] = target;
    return { values: next, touchOrder: nextOrder };
  }

  // Need to borrow `overflow` from other buckets, starting with least-recently-touched
  const otherBuckets = ([0, 1, 2] as BucketIndex[]).filter((i) => i !== idx);
  otherBuckets.sort((a, b) => {
    const posA = touchOrder.indexOf(a);
    const posB = touchOrder.indexOf(b);
    return posA - posB; // untouched (-1) or oldest first
  });

  for (const donor of otherBuckets) {
    if (overflow <= 0) break;
    const take = Math.min(next[donor], overflow);
    next[donor] -= take;
    overflow -= take;
  }

  next[idx] = current + (delta - overflow);
  return { values: next, touchOrder: nextOrder };
}

export function fillRemainingIntoBucket(
  prev: Triple,
  idx: BucketIndex,
  touchOrder: BucketIndex[],
  total = 100,
): { values: Triple; touchOrder: BucketIndex[] } {
  const rem = allocationRemaining(prev, total);
  if (rem <= 0) return { values: prev, touchOrder };
  const next: Triple = [...prev] as Triple;
  next[idx] += rem;
  return {
    values: next,
    touchOrder: [...touchOrder.filter((i) => i !== idx), idx],
  };
}
