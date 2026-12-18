import * as React from "react";

const MOBILE_BREAKPOINT = 768;

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined);

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return !!isMobile;
}

const PHONE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;
function subscribePhone(l: () => void) {
  const mql = window.matchMedia(PHONE_QUERY);
  mql.addEventListener("change", l);
  return () => mql.removeEventListener("change", l);
}
/** Phone vs tablet/desktop; undefined until the browser can answer (server render). */
export function useIsPhone(): boolean | undefined {
  return React.useSyncExternalStore<boolean | undefined>(subscribePhone, () => window.matchMedia(PHONE_QUERY).matches, () => undefined);
}
