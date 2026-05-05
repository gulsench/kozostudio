/**
 * One-shot bundle for Hostinger: single index.html (inlined CSS + JS) + copied static assets.
 * Usage: npm run build:hostinger
 * Optional: run after editing index.html meta/canonical for your exact host (www vs apex).
 */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "hostinger-upload");
function readUtf8(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function copyFile(rel) {
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) return;
  fs.copyFileSync(src, path.join(OUT, rel));
}

function copyDir(rel) {
  const src = path.join(ROOT, rel);
  const dest = path.join(OUT, rel);
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dest, ent.name);
    if (ent.isDirectory()) {
      copyDir(path.join(rel, ent.name));
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

let html = readUtf8("index.html");

const cssLoader = readUtf8("loader-counter-preloader.css");
const cssFaq = readUtf8("faq.css");
html = html.replace(
  /<link rel="stylesheet" href="loader-counter-preloader.css" \/>\s*\r?\n\s*<link rel="stylesheet" href="faq.css" \/>/,
  `<style id="inlined-loader-faq-css">\n/* loader-counter-preloader.css */\n${cssLoader}\n/* faq.css */\n${cssFaq}\n</style>`
);

const jsFiles = [
  "loader-counter-preloader.js",
  "background-ripple.js",
  "work-showcase.js",
  "faq.js",
  "interactions.js",
  "click-spark.js",
  "hero-background-hls.js",
];

for (const name of jsFiles) {
  const code = readUtf8(name);
  const esc = name.replace(/\./g, "\\.");
  html = html.replace(
    new RegExp(`<script src="${esc}"><\\/script>`, "g"),
    `<script>\n${code}\n</script>`
  );
}

/* Keep ./ links and fetch() relative to the live URL (www vs apex). SEO meta tags already use absolute kozoagency.com in source index. */

const banner = `<!--
  Hostinger bundle (npm run build:hostinger)
  File Manager: upload the entire "hostinger-upload" folder into public_html (merge/replace).
  Ensure projects/ and assets/ are uploaded next to index.html. www vs apex: do not hard-code the other host in meta tags.
-->
`;

if (!html.includes("<!DOCTYPE html>")) {
  throw new Error("Unexpected index.html");
}
html = html.replace("<!DOCTYPE html>", "<!DOCTYPE html>\n" + banner);

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "index.html"), html, "utf8");

copyFile("kozo-logo.svg");
copyFile("robots.txt");
copyFile("sitemap.xml");
copyFile("404.html");
copyFile(".htaccess");
copyDir("projects");
copyDir("assets");

fs.writeFileSync(
  path.join(OUT, "HOSTINGER-UPLOAD.txt"),
  [
    "Hostinger — how to deploy this bundle",
    "",
    "1) hPanel → Files → File Manager → public_html",
    "2) Upload everything in this folder (index.html, kozo-logo.svg, projects/, assets/, robots.txt, sitemap.xml, 404.html, .htaccess).",
    "3) Keep SSL on and match your domain (apex vs www) with the URLs in index.html / sitemap / robots.",
    "4) Re-run: npm run build:hostinger after content changes.",
    "   If the site is slow: upload the repo root files (separate .js/.css) instead of this single-file bundle.",
    "",
    "Website Builder \"Custom HTML\" is for snippets; a full site belongs in public_html as above.",
    "",
  ].join("\n"),
  "utf8"
);

console.log("Wrote:", path.join(OUT, "index.html"));
console.log("Also copied: projects/, assets/, kozo-logo.svg, robots.txt, sitemap.xml, 404.html, .htaccess");
