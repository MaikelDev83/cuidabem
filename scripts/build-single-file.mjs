#!/usr/bin/env node
/**
 * Gera o build single-file (HTML único) do CuidaBem a partir de cuidabem-app/.
 *
 * Saída: cuidabem-novo/index.html
 *
 * O que é embutido:
 *  - CSS (Inter + Phosphor), com as fontes woff2 em data: URI
 *  - JS (Tailwind, html2pdf, alarm-native.js)
 *  - imagens referenciadas em ./cuidabem-offline/ (avatar-placeholder.svg)
 *  - o <link rel="manifest"> é removido (não faz sentido em file:///WebView)
 *
 * Uso:
 *   node scripts/build-single-file.mjs
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const appDir = path.join(root, "cuidabem-app");
const sourceHtml = path.join(appDir, "index.html");
const outFile = path.join(root, "cuidabem-novo", "index.html");

const MIME = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

const readText = (absPath) => fs.readFileSync(absPath, "utf8").replace(/^\uFEFF/, "");

const toDataUri = (absPath) => {
  const ext = path.extname(absPath).toLowerCase();
  const mime = MIME[ext];
  if (!mime) throw new Error(`Tipo de arquivo não suportado para data URI: ${absPath}`);
  return `data:${mime};base64,${fs.readFileSync(absPath).toString("base64")}`;
};

const escapeClosingScript = (js) => js.replace(/<\/script/gi, "<\\/script");

let html = readText(sourceHtml);
const stats = { scripts: 0, styles: 0, assets: 0 };

// 1. Remove o manifest (o single-file não é instalável como PWA).
// Remove apenas a tag, preservando a quebra de linha/indentação original.
html = html.replace(/<link\b[^>]*\brel=["']manifest["'][^>]*>/gi, "");

// 2. Embutir folhas de estilo, resolvendo url(...) para data URI.
html = html.replace(/<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["'](\.\/cuidabem-offline\/[^"']+)["'][^>]*>/gi, (tag, href) => {
  const cssPath = path.resolve(appDir, href);
  let css = readText(cssPath);
  const cssDir = path.dirname(cssPath);
  css = css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (m, quote, ref) => {
    if (/^(data:|https?:|#)/i.test(ref)) return m;
    const assetPath = path.resolve(cssDir, ref);
    if (!fs.existsSync(assetPath)) return m;
    stats.assets++;
    return `url("${toDataUri(assetPath)}")`;
  });
  stats.styles++;
  return `<style>${css}</style>`;
});

// 3. Embutir scripts locais.
html = html.replace(/<script\b[^>]*\bsrc=["'](\.\/cuidabem-offline\/[^"']+)["'][^>]*>\s*<\/script>/gi, (tag, src) => {
  const jsPath = path.resolve(appDir, src);
  let js = readText(jsPath);
  // alarm-native.js tem um bloco de instruções no topo; o build histórico o remove.
  if (path.basename(jsPath) === "alarm-native.js") {
    js = js.replace(/\/\*[\s\S]*?\*\//g, "");
  }
  stats.scripts++;
  return `<script>${escapeClosingScript(js)}</script>`;
});

// 4. Embutir imagens referenciadas no HTML/JS restante.
html = html.replace(/\.\/cuidabem-offline\/[A-Za-z0-9._/-]+/g, (ref) => {
  const assetPath = path.resolve(appDir, ref);
  if (!fs.existsSync(assetPath) || !fs.statSync(assetPath).isFile()) return ref;
  stats.assets++;
  return toDataUri(assetPath);
});

// 5. Gravar.
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, html, "utf8");

const bytes = Buffer.byteLength(html, "utf8");
const sha = crypto.createHash("sha256").update(html).digest("hex").slice(0, 16);
console.log(`OK: ${path.relative(root, outFile)}`);
console.log(`  ${bytes} bytes, sha256=${sha}`);
console.log(`  scripts inline: ${stats.scripts}, styles inline: ${stats.styles}, assets em data URI: ${stats.assets}`);
