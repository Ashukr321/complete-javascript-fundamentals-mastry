// Turns the sources in this folder into <name>-light.svg and <name>-dark.svg. Needs Chrome and a
// clone of Archify kept outside this repo (built with v3.3.5, commit 694919b):
//   git clone https://github.com/tt-a1i/archify /tmp/archify
//   node diagrams/build.mjs /tmp/archify
// *.json is a flow in Archify's own "lifecycle" format; mind-map.md is a nested list of links.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const archify = process.argv[2];
if (!archify) throw new Error("Usage: node diagrams/build.mjs <path to an Archify clone>");
const cli = path.resolve(archify, "archify/bin/archify.mjs");
const here = import.meta.dirname;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "diagrams-"));

/** The root sits in the middle, the first branch to its left and the second to its right. */
function mindMap(md) {
  const root = /^# (.+)$/m.exec(md)[1];
  const items = [...md.matchAll(/^( *)- \[(.+?)\]\((.+?)\)$/gm)].map(([, indent, label, href]) => ({ label, href, top: !indent }));
  const starts = items.flatMap((item, i) => (item.top ? [i] : []));
  if (starts.length !== 2) throw new Error("mind-map.md needs exactly two top-level branches");
  const branches = [items.slice(starts[0], starts[1]), items.slice(starts[1])];

  const ROW = 42;
  const H = 34;
  const y = (row) => 20 + row * ROW;
  const middle = y((Math.max(...branches.map((b) => b.length - 1)) - 1) / 2);
  const components = [{ id: "root", type: "database", icon: "none", label: root, pos: [460, middle], size: [120, H] }];
  const connections = [];
  const links = {};
  branches.forEach(([hub, ...topics], b) => {
    const left = b === 0;
    const sides = left ? { fromSide: "left", toSide: "right" } : { fromSide: "right", toSide: "left" };
    const type = left ? "frontend" : "backend";
    const trunk = left ? 240 : 800;
    components.push({ id: `b${b}`, type, icon: "none", label: hub.label, pos: [left ? 260 : 620, middle], size: [160, H] });
    connections.push({ from: "root", to: `b${b}`, ...sides });
    links[`b${b}`] = hub.href;
    topics.forEach((topic, i) => {
      const id = `b${b}-${i}`;
      components.push({ id, type, icon: "none", label: topic.label, pos: [left ? 20 : 820, y(i)], size: [200, H] });
      connections.push({ from: `b${b}`, to: id, ...sides, via: [[trunk, middle + H / 2], [trunk, y(i) + H / 2]] });
      links[id] = topic.href;
    });
  });
  const height = middle * 2 + H;
  const meta = { title: `${root} mind map`, output: "mind-map.html", legend: { mode: "hidden" }, viewBox: [1040, height] };
  return { ir: { schema_version: 1, diagram_type: "architecture", meta, components, connections }, links };
}

/** Drop what a static SVG doesn't need: embedded fonts, unused CSS and the Viewer's button roles. */
function clean(svg, links) {
  const body = svg.slice(svg.indexOf("</style>"));
  const root = svg.slice(0, svg.indexOf("<style>"));
  const used = (selector) =>
    // `:is()` and `:not()` arguments are ignored, so a rule is only dropped when it surely can't match.
    selector.replace(/\([^()]*\)/g, "").replace(/\([^()]*\)/g, "").split(",").some(
      (part) =>
        [...part.matchAll(/\.([\w-]+)/g)].every(([, c]) => new RegExp(`class="[^"]*(?<![\\w-])${c}(?![\\w-])`).test(body)) &&
        [...part.matchAll(/\[([\w-]+)(="[^"]*")?\]/g)].every(([, name, value]) => (root + body).includes(` ${name}${value ?? "="}`)),
    );
  // role="img" would hide the links from screen readers; without a fixed size the map scales to its <object>.
  const linked = links ? root.replace('role="img"', 'role="group"').replace(/ width="\d+" height="\d+"/, "") : root;
  return (linked + svg.slice(root.length))
    .replace(/<style>([\s\S]*?)<\/style>/, (_, css) => {
      const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g);
      const kept = [...rules].filter(([, sel, decl]) => !sel.includes("@font-face") && !decl.trim().startsWith("--") && used(sel)).map(([, sel, decl]) => `${sel.trim()} {${decl}}`);
      if (links) kept.push("a:hover rect, a:focus-visible rect { stroke-width: 3; }", "a:focus { outline: none; }");
      return `<style>\n${[...new Set(kept)].join("\n")}\n</style>`;
    })
    .replace(/<g id="node-([^"]+)"[^>]*>\s*<title>[^<]*<\/title>([\s\S]*?)\n        <\/g>/g, (_, id, inner) => {
      const node = `<g id="node-${id}">${inner}\n        </g>`;
      return links?.[id] ? `<a href="${links[id]}" target="_top">${node}</a>` : node;
    })
    .replace(/[ \t]+$/gm, "");
}

for (const file of fs.readdirSync(here)) {
  const { name, ext } = path.parse(file);
  if (ext !== ".json" && ext !== ".md") continue;
  const source = fs.readFileSync(path.join(here, file), "utf8");
  const { ir, links } = ext === ".md" ? mindMap(source) : { ir: JSON.parse(source) };
  const input = path.join(tmp, `${name}.json`);
  fs.writeFileSync(input, JSON.stringify(ir));
  execFileSync(process.execPath, [cli, "export-svg", ir.diagram_type, input, path.join(tmp, `${name}.svg`), "--theme", "both"], { stdio: "inherit" });
  for (const theme of ["light", "dark"]) {
    const out = `${name}-${theme}.svg`;
    fs.writeFileSync(path.join(here, out), clean(fs.readFileSync(path.join(tmp, out), "utf8"), links));
  }
}
fs.rmSync(tmp, { recursive: true });
