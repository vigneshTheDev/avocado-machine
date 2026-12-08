export class LFU<T> {
  private length = 0;
  private lookup = new Map<string, ListNode<T>>();
  private freqMap = new Map<number, DoublyLinkedList<T>>();
  private minFreq = 1;
  constructor(private capacity: number) {}

  get size() {
    return this.length;
  }

  get(key: string): T | null {
    const node = this.lookup.get(key);
    if (!node) return null;

    const list = this.freqMap.get(node.freq)!;
    list.remove(node);

    if (list.length === 0 && node.freq === this.minFreq) {
      this.freqMap.delete(node.freq);
      this.minFreq++;
    }

    node.freq++;
    const newList = this.freqMap.get(node.freq) || new DoublyLinkedList<T>();
    this.freqMap.set(node.freq, newList);
    newList.pushRight(node);
    return node.value;
  }

  put(key: string, value: T) {
    if (this.capacity === 0) return;

    const node = this.lookup.get(key);
    if (node) {
      node.value = value;

      const list = this.freqMap.get(node.freq)!;
      list.remove(node);

      if (list.length === 0 && node.freq === this.minFreq) {
        this.freqMap.delete(node.freq);
        this.minFreq++;
      }

      node.freq++;
      const newList = this.freqMap.get(node.freq) || new DoublyLinkedList();
      this.freqMap.set(node.freq, newList);
      newList.pushRight(node);

      return;
    }

    const newNode = new ListNode(key, value);
    this.evict();

    const list = this.freqMap.get(1) || new DoublyLinkedList();
    this.freqMap.set(1, list);
    list.pushRight(newNode);

    this.lookup.set(key, newNode);

    this.minFreq = 1;
    this.length++;
  }

  private evict() {
    if (this.length < this.capacity) return;

    const list = this.freqMap.get(this.minFreq);
    if (!list) return;

    const node = list.popLeft();
    if (!node) return;

    this.lookup.delete(node.key);
    this.length--;
    if (list.length === 0 && this.length) {
      this.freqMap.delete(this.minFreq);
      while (!this.freqMap.get(this.minFreq)) this.minFreq++;
    }
  }
}

class ListNode<T> {
  prev?: ListNode<T>;
  next?: ListNode<T>;
  freq = 1;
  constructor(
    public key: string,
    public value: T,
  ) {}
}

class DoublyLinkedList<T> {
  private left = new ListNode("", 0 as T);
  private right = new ListNode("", 0 as T);
  private size = 0;

  constructor() {
    this.left.next = this.right;
    this.right.prev = this.left;
  }

  get length() {
    return this.size;
  }

  pushRight(node: ListNode<T>): void {
    const prev = this.right.prev!;
    prev.next = node;
    node.prev = prev;
    node.next = this.right;
    this.right.prev = node;
    this.size++;
  }

  popLeft(): ListNode<T> | undefined {
    if (this.left.next === this.right) return;

    const curr = this.left.next!;
    this.remove(curr);
    return curr;
  }

  remove(node: ListNode<T>): void {
    const next = node.next!;
    const prev = node.prev!;
    next.prev = prev;
    prev.next = next;

    node.next = undefined;
    node.prev = undefined;

    this.size--;
  }
}
