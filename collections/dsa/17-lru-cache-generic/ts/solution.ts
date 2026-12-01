export default class LRU<K, V> {
  private list = new DoublyLinkedList<K, V>();
  private lookup = new Map<K, ListNode<K, V>>();

  constructor(private capacity: number) {
    if (typeof capacity !== "number") throw new Error();
    if (capacity < 0 || capacity % 1 !== 0) throw new Error();
    if (Object.is(capacity, NaN)) throw new Error();
  }

  get length() {
    return this.lookup.size;
  }

  update(key: K, value: V): void {
    const node = this.lookup.get(key);
    if (node) {
      node.value = value;
      this.list.remove(node);
      this.list.addLast(node);
      return;
    }

    const newNode = new ListNode(key, value);
    this.evict();

    if (this.length === this.capacity) return;

    this.lookup.set(key, newNode);
    this.list.addLast(newNode);
  }

  get(key: K): V | undefined {
    const node = this.lookup.get(key);
    if (!node) return;

    this.list.remove(node);
    this.list.addLast(node);

    return node.value;
  }

  evict(): void {
    if (this.length < this.capacity) return;

    const node = this.list.removeFirst();
    if (!node) return;
    this.lookup.delete(node.key!);
  }
}

class ListNode<K, V> {
  next?: ListNode<K, V>;
  prev?: ListNode<K, V>;
  constructor(
    public key?: K,
    public value?: V,
  ) {}
}

class DoublyLinkedList<K, V> {
  private left = new ListNode<K, V>();
  private right = new ListNode<K, V>();

  constructor() {
    this.left.next = this.right;
    this.right.prev = this.left;
  }

  addLast(node: ListNode<K, V>): void {
    const prev = this.right.prev!;

    prev.next = node;
    node.next = this.right;
    node.prev = prev;
    this.right.prev = node;
  }

  removeFirst(): ListNode<K, V> | undefined {
    if (this.left.next === this.right) return;

    const curr = this.left.next!;
    this.remove(curr);
    return curr;
  }

  remove(node: ListNode<K, V>): void {
    const prev = node.prev;
    const next = node.next;

    if (prev) prev.next = next;
    if (next) next.prev = prev;

    node.next = undefined;
    node.prev = undefined;
  }
}
