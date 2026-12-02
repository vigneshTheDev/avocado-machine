export default class LRU<K, V> {
  private lookup = new Map<K, ListNode<K, V>>();
  private list = new DoublyLinkedList<K, V>();

  constructor(private capacity: number) {}

  get length() {
    return this.lookup.size;
  }

  update(key: K, value: V): void {
    const node = this.lookup.get(key);
    if (node) {
      node.value = value;
      this.list.remove(node);
      this.list.pushRight(node);
      return;
    }

    const newNode = new ListNode(key, value);
    this.evict();

    if (this.length >= this.capacity) return;

    this.list.pushRight(newNode);
    this.lookup.set(key, newNode);
  }

  get(key: K): V | undefined {
    const node = this.lookup.get(key);
    if (!node) return;

    this.list.remove(node);
    this.list.pushRight(node);
    return node.value;
  }

  private evict() {
    if (this.length < this.capacity) return;

    const node = this.list.popLeft();
    if (!node) return;

    this.lookup.delete(node.key);
  }
}

class ListNode<K, V> {
  next?: ListNode<K, V>;
  prev?: ListNode<K, V>;
  constructor(
    public key: K,
    public value: V,
  ) {}
}

class DoublyLinkedList<K, V> {
  private left = new ListNode<K, V>("", "");
  private right = new ListNode<K, V>("", "");

  constructor() {
    this.left.next = this.right;
    this.right.prev = this.left;
  }

  pushRight(node: ListNode<K, V>) {
    const prev = this.right.prev!;
    prev.next = node;
    this.right.prev = node;
    node.prev = prev;
    node.next = this.right;
  }

  popLeft(): ListNode<K, V> | undefined {
    if (this.left.next === this.right) return;

    const curr = this.left.next!;
    const next = curr.next!;
    const prev = this.left;

    prev.next = next;
    next.prev = prev;

    curr.next = undefined;
    curr.prev = undefined;
    return curr;
  }

  remove(node: ListNode<K, V>): void {
    const prev = node.prev;
    const next = node.next;
    if (!prev || !next) {
      throw new Error("prev or next missing for node");
    }

    prev.next = next;
    next.prev = prev;

    node.next = undefined;
    node.prev = undefined;
  }
}
