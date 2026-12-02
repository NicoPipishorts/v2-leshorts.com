// Renders every page of the site to full HTML: redesign/index.html is the shell, and site.js (with projects.js and
// project-data.js, loaded as the browser loads them, into a sandbox) gives each page its sections and meta. Crawlers
// and link previews get the whole page with its own title, description, canonical, OG/Twitter tags and JSON-LD;
// in the browser, site.js and trace.js take over from there.
// Used by scripts/build-site.mjs (dist/) and scripts/dev.mjs (per request).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "redesign");
export const SITE = "https://www.nicolaspisar.com";

// Read fresh each call, so the dev server shows edits without a restart.
export function loadSite() {
	const ctx = vm.createContext({});
	ctx.window = ctx;
	for (const f of ["projects.js", "project-data.js", "site.js"]) vm.runInContext(fs.readFileSync(path.join(SRC, f), "utf8"), ctx, { filename: f });
	// site.js's top-level consts aren't properties of the sandbox, so ask for them by name
	return vm.runInContext("({ PROJECTS, FAQ, projectUrl, pageList, pageHTML, pageMeta, chrome })", ctx);
}

// Every URL of the site.
export const routes = (site = loadSite()) => ["/", "/portfolio", "/services", "/about", "/contact", ...site.PROJECTS.map((p) => site.projectUrl(p.slug))];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const strip = (s) => s.replace(/&nbsp;/g, " ").replace(/<[^>]+>/g, "");

// The home page: who, what and where, plus its FAQ.
const homeLd = (faq) => ({
	"@context": "https://schema.org",
	"@graph": [
		{
			"@type": "Person", "@id": `${SITE}/#nicolas`, name: "Nicolas Pisar", jobTitle: "Développeur web et mobile freelance",
			url: `${SITE}/`, image: `${SITE}/og-image.png`, email: "mailto:me@nicolaspisar.com", worksFor: { "@id": `${SITE}/#leshorts` },
			knowsLanguage: ["fr", "en"],
			knowsAbout: ["Développement web", "Applications mobiles", "React", "TypeScript", "React Native", "Node.js", "PostgreSQL", "CRM sur mesure", "Logiciels SaaS"],
			sameAs: ["https://www.linkedin.com/in/nicolaspisar/", "https://github.com/NicoPipishorts"],
		},
		{
			"@type": "ProfessionalService", "@id": `${SITE}/#leshorts`, name: "leshorts.com · Nicolas Pisar", url: `${SITE}/`, image: `${SITE}/og-image.png`,
			description: "Conception, développement et maintenance de sites internet, d'applications mobiles, de CRM et de logiciels SaaS sur mesure.",
			email: "me@nicolaspisar.com", founder: { "@id": `${SITE}/#nicolas` }, foundingDate: "2010",
			address: { "@type": "PostalAddress", addressLocality: "La Bâtie-Montgascon", postalCode: "38110", addressRegion: "Isère", addressCountry: "FR" },
			areaServed: [
				{ "@type": "AdministrativeArea", name: "Isère" }, { "@type": "City", name: "Lyon" }, { "@type": "City", name: "Grenoble" },
				{ "@type": "City", name: "Chambéry" }, { "@type": "AdministrativeArea", name: "Auvergne-Rhône-Alpes" }, { "@type": "Country", name: "France" },
			],
			hasOfferCatalog: {
				"@type": "OfferCatalog", name: "Services de développement",
				itemListElement: ["Création de site internet sur mesure", "Back office et CRM sur mesure", "Application mobile iOS et Android", "Développement de logiciel SaaS", "Hébergement et maintenance de sites"]
					.map((name) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name } })),
			},
		},
		{ "@type": "WebSite", "@id": `${SITE}/#site`, url: `${SITE}/`, name: "Nicolas Pisar", inLanguage: "fr-FR", publisher: { "@id": `${SITE}/#leshorts` } },
		{ "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: strip(q), acceptedAnswer: { "@type": "Answer", text: strip(a) } })) },
	],
});

// The full page for one URL, or null for an unknown one.
export function renderPage(url, site = loadSite()) {
	if (!site.pageList(url)) return null;
	const m = site.pageMeta(url);
	let extra = "";
	if (url === "/") extra = ld(homeLd(site.FAQ));
	if (m.project) {
		const { p, d } = m.project;
		extra = ld({
			"@context": "https://schema.org", "@type": "CreativeWork", name: p.name, headline: m.title, description: m.desc, url: m.url, image: m.image,
			inLanguage: "fr", genre: p.kind, keywords: d.stack.join(", "), ...(d.link && { sameAs: d.link }),
			author: { "@type": "Person", "@id": `${SITE}/#nicolas`, name: "Nicolas Pisar", url: `${SITE}/` },
		});
	}
	const meta = `<title>${esc(m.title)}</title>
<meta name="description" content="${esc(m.desc)}" />
<link rel="canonical" href="${m.url}" />
<meta property="og:type" content="${m.type}" />
<meta property="og:site_name" content="Nicolas Pisar · leshorts.com" />
<meta property="og:locale" content="fr_FR" />
<meta property="og:url" content="${m.url}" />
<meta property="og:title" content="${esc(m.title)}" />
<meta property="og:description" content="${esc(m.og)}" />
<meta property="og:image" content="${m.image}" />${m.size ? `\n<meta property="og:image:width" content="${m.size[0]}" />\n<meta property="og:image:height" content="${m.size[1]}" />` : ""}
<meta property="og:image:alt" content="${esc(m.alt)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(m.title)}" />
<meta name="twitter:description" content="${esc(m.og)}" />
<meta name="twitter:image" content="${m.image}" />${extra ? `\n${extra}` : ""}`;

	const shell = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
	const slots = ["<title>Nicolas Pisar</title>", '<main id="app"></main>'];
	if (!slots.every((s) => shell.includes(s))) throw new Error("redesign/index.html lost its <title> or #app placeholder");
	return shell
		.replace(slots[0], () => meta)
		.replace(slots[1], () => `${site.chrome()}\n<main id="app" data-path="${url}">${site.pageHTML(url)}</main>`);
}
