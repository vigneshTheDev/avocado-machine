export function twoSum(nums: number[], target: number): number[] {
  let sorted = nums.map((num, i) => [num, i]).toSorted((a, b) => a[0] - b[0]);
  let l = 0;
  let r = nums.length - 1;
  while (l < r) {
    const sum = sorted[l][0] + sorted[r][0];
    if (sum === target)
      return [sorted[l][1], sorted[r][1]].toSorted((a, b) => a - b);
    if (sum > target) {
      r--;
    } else {
      l++;
    }
  }
  return [-1, -1];
}
