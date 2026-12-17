/** A wide diagram scrolls sideways on small screens instead of shrinking its labels. */
function Frame({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="not-prose my-6 overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-800"
    >
      {children}
    </div>
  );
}

const size = "h-auto w-full max-w-none min-w-[60rem]";

/** Shows the SVG that matches the site theme, which can differ from the system one `<picture>` follows. */
export function Diagram({ light, dark, alt }: { light: string; dark: string; alt: string }) {
  return (
    <Frame label="Diagram">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={light} alt={alt} loading="lazy" className={`${size} dark:hidden`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={dark} alt={alt} loading="lazy" className={`${size} hidden dark:block`} />
    </Frame>
  );
}

/** `<object>` rather than `<img>` so the links inside the SVG work. */
export function MindMap() {
  const map = (theme: string, visibility: string) => (
    <object
      type="image/svg+xml"
      data={`/content/diagrams/mind-map-${theme}.svg`}
      aria-label="Mind map of every topic"
      className={`${size} aspect-[1040/704] ${visibility}`}
    >
      <p className="p-4 text-sm">The mind map could not be loaded. The same topics are linked below.</p>
    </object>
  );
  return (
    <Frame label="Mind map">
      {map("light", "dark:hidden")}
      {map("dark", "hidden dark:block")}
    </Frame>
  );
}
