export default class LRU<K, V> {
  private lookup = new Map<K, Entry<K, V>>();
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

    const newNode = new Entry(key, value);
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

class Link {
  next?: Link;
  prev?: Link;
}

class Entry<K, V> extends Link {
  constructor(
    public key: K,
    public value: V,
  ) {
    super();
  }
}

class DoublyLinkedList<K, V> {
  private left = new Link();
  private right = new Link();

  constructor() {
    this.left.next = this.right;
    this.right.prev = this.left;
  }

  pushRight(node: Entry<K, V>): void {
    const prev = this.right.prev!;
    prev.next = node;
    node.next = this.right;

    this.right.prev = node;
    node.prev = prev;
  }

  popLeft(): Entry<K, V> | undefined {
    const curr = this.left.next!;
    if (!this.isEntry(curr)) return;
    this.remove(curr);
    return curr;
  }

  remove(node: Entry<K, V>): void {
    const prev = node.prev;
    const next = node.next;
    if (!prev || !next)
      throw new Error("prev or next is missing in the Entry node");

    prev.next = next;
    next.prev = prev;

    node.next = node.prev = undefined;
  }

  private isEntry(node: Link): node is Entry<K, V> {
    return node instanceof Entry;
  }
}
