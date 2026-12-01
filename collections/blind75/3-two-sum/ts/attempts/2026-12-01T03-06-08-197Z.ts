export function twoSum(nums: number[], target: number): number[] {
  const visited: Record<number, number> = {}
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i]
    if (visited[complement] != null) {
      return [visited[complement], i]
    }
    visited[nums[i]] = i
  }
  return [-1, -1]
}
