"use client";

import { useSyncExternalStore } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

// Keep in step with the "zoom" script in app/layout.tsx, which restores the saved value.
const MIN = 70;
const MAX = 160;
const STEP = 10;
const DEFAULT = 100;

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const getZoom = () => parseInt(document.documentElement.style.getPropertyValue("--zoom")) || DEFAULT;

function setZoom(value: number) {
  const zoom = Math.min(MAX, Math.max(MIN, value));
  document.documentElement.style.setProperty("--zoom", `${zoom}%`);
  try {
    localStorage.setItem("zoom", String(zoom));
  } catch {}
  listeners.forEach((fn) => fn());
}

const button =
  "p-2 text-neutral-500 transition first:rounded-l-[7px] last:rounded-r-[7px] hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent aria-disabled:opacity-40 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100";

export function ZoomControls() {
  const zoom = useSyncExternalStore(subscribe, getZoom, () => DEFAULT);
  return (
    <div
      role="group"
      aria-label="Page zoom"
      className="flex shrink-0 items-center rounded-lg border border-neutral-200 max-[375px]:hidden dark:border-neutral-800"
    >
      <button
        type="button"
        aria-label="Zoom out"
        title="Zoom out"
        aria-disabled={zoom === MIN}
        className={button}
        onClick={() => setZoom(getZoom() - STEP)}
      >
        <ZoomOut className="size-4" />
      </button>
      {/* sr-only, not hidden, on phones so screen readers still hear the change. */}
      <output className="w-11 text-center text-xs text-neutral-600 tabular-nums max-sm:sr-only dark:text-neutral-300">{zoom}%</output>
      <button
        type="button"
        aria-label="Zoom in"
        title="Zoom in"
        aria-disabled={zoom === MAX}
        className={button}
        onClick={() => setZoom(getZoom() + STEP)}
      >
        <ZoomIn className="size-4" />
      </button>
      <button type="button" aria-label="Reset zoom" title="Reset zoom" className={button} onClick={() => setZoom(DEFAULT)}>
        <RotateCcw className="size-4" />
      </button>
    </div>
  );
}
