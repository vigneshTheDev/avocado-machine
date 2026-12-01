import type { ListNode } from "../../support";
export function hasCycle(head: ListNode | null): boolean {
  let slow = head;
  let fast = head?.next;

  while (slow && fast) {
    slow = slow.next;
    fast = fast.next?.next;
    if (fast && slow === fast) return true;
  }
  return false;
}
