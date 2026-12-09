import { useEffect, useLayoutEffect, useMemo, useRef } from "react";

export function useDebouncedCallback<A extends unknown[]>(
  callback: (...args: A) => void,
  delayMs: number,
): (...args: A) => void {
  const cbRef = useRef(callback);

  const debouncedCb = useMemo(() => {
    return debounce((...args: A) => cbRef.current.apply(null, args), delayMs);
  }, [delayMs]);

  useLayoutEffect(() => {
    cbRef.current = callback;
  });

  useEffect(() => {
    return () => debouncedCb.cancel();
  }, []);

  return debouncedCb.run;
}

function debounce<A extends unknown[]>(
  callback: (...args: A) => void,
  delayMs: number,
) {
  let timeoutId: number | null = null;
  return {
    run: (...args: A) => {
      if (timeoutId != null) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        callback.apply(null, args);
      }, delayMs);
    },
    cancel: () => {
      if (timeoutId != null) clearTimeout(timeoutId);
    },
  };
}
