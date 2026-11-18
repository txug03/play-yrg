import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { FrameArt } from "./frames";

/**
 * Single avatar renderer used everywhere. `frame` is a shop slug (frame_*).
 * Animations pause when off-screen or the tab is hidden; reduced motion shows the static art.
 */
export function AvatarFrame({
  avatar,
  frame,
  className,
  label,
}: {
  avatar: string;
  frame?: string | null | undefined;
  className?: string | undefined;
  label?: string | undefined;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const uid = useId().replace(/:/g, "");
  const [visible, setVisible] = useState(true);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!frame) return;
    const el = ref.current;
    const onVis = () => setHidden(document.hidden);
    onVis();
    document.addEventListener("visibilitychange", onVis);
    let io: IntersectionObserver | undefined;
    if (el && "IntersectionObserver" in window) {
      io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { rootMargin: "40px" });
      io.observe(el);
    }
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      io?.disconnect();
    };
  }, [frame]);

  return (
    <span
      ref={ref}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-paused={!visible || hidden ? "" : undefined}
      className={cn(
        "yrg-frame relative grid h-11 w-11 shrink-0 place-items-center bg-surface text-2xl",
        frame ? "rounded-full" : "rounded-lg",
        className,
        frame && "rounded-full",
      )}
    >
      <span className="leading-none">{avatar}</span>
      {frame && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[14%] h-[128%] w-[128%] overflow-visible" aria-hidden>
          <FrameArt slug={frame} uid={uid} />
        </svg>
      )}
    </span>
  );
}
