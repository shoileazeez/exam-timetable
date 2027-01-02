import { useEffect, useState } from "react";

/**
 * Subscribes to a CSS media query. The first render always uses `initial`
 * (true on the server) so server HTML and the first client render agree; the
 * real value is applied after mount.
 */
export function useMediaQuery(query, { initial = true } = {}) {
  const [matches, setMatches] = useState(initial);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    if (typeof mql.addEventListener === "function") mql.addEventListener("change", update);
    else if (typeof mql.addListener === "function") mql.addListener(update);
    return () => {
      if (typeof mql.removeEventListener === "function") mql.removeEventListener("change", update);
      else if (typeof mql.removeListener === "function") mql.removeListener(update);
    };
  }, [query]);

  return matches;
}

export default useMediaQuery;