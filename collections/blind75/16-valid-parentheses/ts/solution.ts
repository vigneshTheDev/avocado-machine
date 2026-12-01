export function isValid(s: string): boolean {
  const openToClose: Record<string, string> = {
    "[": "]",
    "(": ")",
    "{": "}",
  };
  const stack = [];

  for (let c of s) {
    if (c in openToClose) {
      stack.push(c);
      continue;
    }

    if (stack.length === 0) return false;

    const tos = stack.pop()!;
    if (openToClose[tos] !== c) return false;
  }
  return stack.length === 0;
}
