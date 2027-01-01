import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

const EDGE = 12;

/** The item card beside a drawer. Long cards slide up just enough to stay on screen. */
export function InspectorFlyout({ anchorTop, label, children }: { anchorTop: number; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [top, setTop] = useState(anchorTop);
  useLayoutEffect(() => {
    const height = ref.current?.offsetHeight ?? 0;
    setTop(Math.max(EDGE, Math.min(anchorTop, window.innerHeight - height - EDGE)));
  }, [anchorTop, children]);
  return (
    <div ref={ref} className="hb-inspector-flyout" style={{ top: `${top}px` }} role="region" aria-label={label}>
      {children}
    </div>
  );
}
