// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { useDebouncedCallback } from "./solution";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test("runs once after the delay with the last call's arguments", () => {
  const callback = vi.fn();
  const { result } = renderHook(() => useDebouncedCallback(callback, 300));

  result.current("a", 1);
  result.current("b", 2);
  vi.advanceTimersByTime(299);
  expect(callback).not.toHaveBeenCalled();

  vi.advanceTimersByTime(1);
  expect(callback).toHaveBeenCalledTimes(1);
  expect(callback).toHaveBeenCalledWith("b", 2);
});

test("each call during the wait restarts the timer", () => {
  const callback = vi.fn();
  const { result } = renderHook(() => useDebouncedCallback(callback, 300));

  result.current("r");
  vi.advanceTimersByTime(200);
  result.current("re");
  vi.advanceTimersByTime(200);
  expect(callback).not.toHaveBeenCalled();

  vi.advanceTimersByTime(100);
  expect(callback).toHaveBeenCalledTimes(1);
  expect(callback).toHaveBeenCalledWith("re");
});

test("separate bursts each produce one call", () => {
  const callback = vi.fn();
  const { result } = renderHook(() => useDebouncedCallback(callback, 100));

  result.current("first");
  vi.advanceTimersByTime(100);
  result.current("second");
  vi.advanceTimersByTime(100);

  expect(callback.mock.calls).toEqual([["first"], ["second"]]);
});

test("returns the same function across re-renders", () => {
  const { result, rerender } = renderHook(
    ({ callback }) => useDebouncedCallback(callback, 300),
    { initialProps: { callback: vi.fn() } },
  );
  const first = result.current;

  rerender({ callback: vi.fn() });

  expect(result.current).toBe(first);
});

test("a pending call runs the newest callback without restarting the wait", () => {
  const oldCallback = vi.fn();
  const newCallback = vi.fn();
  const { result, rerender } = renderHook(
    ({ callback }) => useDebouncedCallback(callback, 300),
    { initialProps: { callback: oldCallback } },
  );

  result.current("query");
  vi.advanceTimersByTime(200);
  rerender({ callback: newCallback });
  vi.advanceTimersByTime(100);

  expect(oldCallback).not.toHaveBeenCalled();
  expect(newCallback).toHaveBeenCalledTimes(1);
  expect(newCallback).toHaveBeenCalledWith("query");
});

test("unmounting cancels the pending call", () => {
  const callback = vi.fn();
  const { result, unmount } = renderHook(() => useDebouncedCallback(callback, 300));

  result.current("query");
  unmount();
  vi.advanceTimersByTime(300);

  expect(callback).not.toHaveBeenCalled();
});

function Typeahead({ search }: { search: (query: string) => void }) {
  const debouncedSearch = useDebouncedCallback(search, 300);
  return <input aria-label="Search" onChange={event => debouncedSearch(event.target.value)} />;
}

test("a typeahead searches once for the final text after fast typing", () => {
  const search = vi.fn();
  render(<Typeahead search={search} />);
  const input = screen.getByLabelText("Search");

  for (const value of ["r", "re", "rea", "reac", "react"]) {
    fireEvent.change(input, { target: { value } });
    vi.advanceTimersByTime(50);
  }
  expect(search).not.toHaveBeenCalled();

  vi.advanceTimersByTime(250);
  expect(search).toHaveBeenCalledTimes(1);
  expect(search).toHaveBeenCalledWith("react");
});
