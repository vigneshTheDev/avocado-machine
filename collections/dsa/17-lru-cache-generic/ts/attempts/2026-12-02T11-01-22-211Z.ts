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

  pushRight(node: Entry<K, V>) {
    const prev = this.right.prev!;
    prev.next = node;
    this.right.prev = node;
    node.prev = prev;
    node.next = this.right;
  }

  popLeft(): Entry<K, V> | undefined {
    const curr = this.left.next!;
    // An empty list points directly to the right sentinel, which is a Link.
    if (!this.isEntry(curr)) return;

    this.remove(curr);
    return curr;
  }

  private isEntry(node: Link): node is Entry<K, V> {
    // Only Entry<K, V> nodes can be inserted into this list.
    return node instanceof Entry;
  }

  remove(node: Entry<K, V>): void {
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
