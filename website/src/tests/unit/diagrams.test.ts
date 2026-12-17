// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { CONTENT_ROOT, getAllDocs } from "@/lib/content";

const dir = path.join(CONTENT_ROOT, "diagrams");

it("has a light and a dark SVG for every diagram source and every diagram used in the notes", () => {
  const sources = fs.readdirSync(dir).filter((f) => /\.(json|md)$/.test(f)).map((f) => path.parse(f).name);
  const used = getAllDocs().flatMap((d) => [...d.body.matchAll(/\/content\/diagrams\/([\w-]+)-(?:light|dark)\.svg/g)].map((m) => m[1]));
  expect(new Set(used)).toEqual(new Set(sources));
  for (const name of sources) {
    for (const theme of ["light", "dark"]) expect(fs.existsSync(path.join(dir, `${name}-${theme}.svg`)), `${name}-${theme}`).toBe(true);
  }
});

it.each(["light", "dark"])("links every section, and nothing else, from the %s mind map", (theme) => {
  const svg = fs.readFileSync(path.join(dir, `mind-map-${theme}.svg`), "utf8");
  const links = [...svg.matchAll(/<a href="\/([^"]+)"/g)].map((m) => m[1]);
  expect(links.sort()).toEqual(getAllDocs().map((d) => d.slug).sort());
});
