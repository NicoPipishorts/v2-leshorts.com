// Builds the site that Vercel serves: every page pre-rendered by scripts/prerender.mjs (redesign/index.html as the
// shell, site.js for the content), the files in redesign/ and public/ (CVs, favicon, OG image, robots), and a
// sitemap.xml listing every page. No bundler: the pages are plain HTML/CSS/JS. At build time it fills in the
// Turnstile site key (VITE_TURNSTILE_SITE_KEY, as for the former React site) and adds Vercel Web Analytics.
// Run: node scripts/build-site.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadSite, renderPage, routes, SITE } from "./prerender.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "dist");

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, "public"), OUT, { recursive: true });
fs.cpSync(path.join(ROOT, "redesign"), OUT, { recursive: true });
// build inputs for the CV and share images (scripts/build-cv, build-og, build-cards), not part of the site
for (const f of ["brand.js", "topo.js", "style.css", "img"]) fs.rmSync(path.join(OUT, f), { recursive: true, force: true });

// One file per URL (cleanUrls: about.html is /about, portfolio/kaast.html is /portfolio/kaast).
const site = loadSite(), urls = routes(site);
for (const url of urls) {
	const file = path.join(OUT, url === "/" ? "index.html" : `${url}.html`);
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(file, renderPage(url, site));
}
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join("\n")}
</urlset>
`);

const siteKey = process.env.VITE_TURNSTILE_SITE_KEY || process.env.TURNSTILE_SITE_KEY || "";
if (!siteKey) console.warn("[build-site] no VITE_TURNSTILE_SITE_KEY: the contact form falls back to Cloudflare's test key");
const analytics = '<script defer src="/_vercel/insights/script.js"></script>';

for (const file of fs.readdirSync(OUT, { recursive: true }).filter((f) => f.endsWith(".html"))) {
	const p = path.join(OUT, file);
	let html = fs.readFileSync(p, "utf8");
	if (siteKey) html = html.replaceAll("__TURNSTILE_SITE_KEY__", siteKey);
	html = html.replace("</head>", `${analytics}\n</head>`);
	fs.writeFileSync(p, html);
}
console.log("[build-site] wrote", path.relative(ROOT, OUT), `(${urls.length} pages)`);
