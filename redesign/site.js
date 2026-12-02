// Content, page builders, page meta and router of the site (« Le tracé »). The same file runs in the browser and,
// at build, in scripts/prerender.mjs, which writes every page with its content and meta. trace.js draws the line
// and supplies mount() after a page shows and leaving() before a page change.
const HEX = "M24.34,70.3c-0.04-4.4,3.03-9.83,6.82-12.06l69.23-40.78c3.79-2.23,10.03-2.29,13.86-0.12l69.94,39.57 c3.83,2.17,6.99,7.54,7.03,11.94l0.7,80.35c0.04,4.4-3.03,9.83-6.82,12.06l-69.23,40.78c-3.79,2.23-10.03,2.29-13.86,0.12 l-69.94-39.57c-3.83-2.17-6.99-7.54-7.03-11.94L24.34,70.3z";
const MARK = "M60.5,73.5c6.51-1.73,47.4-31.21,28.5,0.5c-11.22,18.83-21.87,35-21.87,35s-3.38,3.78-0.38,6c2.99,2.21,4.25,4.75,7.75,1 s22-30.75,36.25-43.5s11.2-3.65,1.94,8.69c-9.43,12.56-15.44,26.06-16.69,33.56s-2.43,16.01,14.75,9 c29.83-12.18,41.1-8.28,47.23-2.87c4.47,3.95,5.81,15.96-11.84,25.85c-12.22,6.85-23.92,3.14-23.92,3.14l4.07-7.39 c0,0,10.58-20.04,14.77-28.35c4.59-9.09,0.94-6.47-8.33,7.39c-5.02,7.5-14.17,21.26-14.17,21.26s-31.82,8.62-11.19,18.32 c0.38,0.18-7.51,10.69-9.58,17.68c-1.59,5.34,3.31,8.32,8.05,4.83c11.11-8.17,3.83-11.53,3.83-11.53l5.55-9.33 c0,0,36.15,2.51,51.82-18.44c15.79-21.1-3.33-34.96-9.38-37.17c-4.86-1.78-12.98-6.73-42.65,2.6c-5.83,1.83-7.98-0.02-2.98-8.85 s9.51-12.79,18.77-25.84c12.56-17.72,1.77-31.89-11.76-22.55c-8.1,5.59-41.21,50-41.21,50s20.44-34.81,24.4-41.24 c3.37-5.48,6.27-18.99-9.4-14.93c-4.5,1.17-8.73,2.18-19.17,8.5c-3.82,2.31-0.38-3.15-0.38-3.15C67.95,54.2,43.58,77.27,60.5,73.5z";
const LOGO = (cls = "") => `<svg class="logo ${cls}" viewBox="0 0 218 218" aria-hidden="true"><path class="hexp" pathLength="1" d="${HEX}" fill="none" stroke="currentColor" stroke-width="6"/><path class="markp" d="${MARK}" fill="currentColor"/></svg>`;

// Theme colours for the line canvas (site.css has the same values).
const THEMES = {
	night: { bg: "#111925", ln: "#dc5c48", fg: "#e9edf2" },
	deep: { bg: "#18222f", ln: "#dc5c48", fg: "#e9edf2" },
	snow: { bg: "#eff1f4", ln: "#dc5c48", fg: "#111925" },
	coral: { bg: "#dc5c48", ln: "#111925", fg: "#111925" },
	dusk: { bg: "#4b3238", ln: "#f0806c", fg: "#f6e6e1" },
};
const COLORS = { "horizon-planning": "#2f7d8c", ab2c: "#8a9a5b", comacademy: "#f2b632", asba: "#d7e83a", "maison-du-print": "#e0457b", fournelles: "#b3263e", soulbm: "#c2412d", arthur: "#1b73be", kaast: "#7c5cff", synqit: "#c6f432", oxid: "#ff7a45", "np-ebenisterie": "#a5784f", careledger: "#4f8cff" };
COLORS.comptoria = "#ff5a2c";

const SITE = "https://www.nicolaspisar.com";
const CV = "/cv/nicolas-pisar-cv-fr.pdf";
const PHRASE = "Celui qui vous écoute <span class=o>est celui qui code.</span>";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

// ── Copy ──
// [icon, title, text, example projects]
const SERVICES = [
	["sites", "Sites", "Des sites qui présentent vraiment une activité&nbsp;: rapides, multilingues si besoin, faciles à mettre à jour sans développeur.", ["asba", "fournelles", "maison-du-print", "arthur"]],
	["back-office-crm", "Back offices & CRM", "Demandes, devis, suivi des clients, statistiques&nbsp;: un outil taillé pour votre métier.", ["ab2c", "asba", "comacademy"]],
	["applications", "Applications", "Web, iOS et Android, avec leur interface d'administration, publiées sur les stores.", ["comacademy", "horizon-planning", "synqit", "soulbm"]],
	["logiciels-saas", "Logiciels SaaS", "Plusieurs entreprises sur la même base, des abonnements, des droits par utilisateur, des données bien séparées.", ["horizon-planning", "kaast", "synqit"]],
	["hebergement-maintenance", "Hébergement & maintenance", "Mise en production, sauvegardes, mises à jour de sécurité, corrections et évolutions. Avec un contrat annuel quand le projet le demande.", [], "Pour mes projets, et pour les sites que vous avez déjà."],
];
const PERKS = [
	["Un seul interlocuteur", "Celui qui vous écoute est celui qui code. Pas de chef de projet entre nous, pas de message perdu."],
	["Du sur-mesure", "Pas de thème acheté et retouché&nbsp;: l'outil suit votre façon de travailler, pas l'inverse."],
	["Vous restez autonome", "Textes, photos, produits, demandes&nbsp;: vous gérez le quotidien sans m'appeler."],
	["Je reste après", "Hébergement, sauvegardes, mises à jour et évolutions, avec un contrat de maintenance si besoin."],
];
const STEPS = [
	["Premier échange", "En visio ou sur place. Vous me racontez votre métier, je pose beaucoup de questions."],
	["Proposition", "Ce qu'on construit d'abord, ce qui peut attendre, le prix et le calendrier. Par écrit, sans jargon."],
	["Livraisons courtes", "Le produit avance chaque semaine sur un site de test, et vos retours arrivent tôt."],
	["Mise en ligne & suivi", "Formation, puis corrections, évolutions et sauvegardes."],
];
const FAQ = [
	["Combien coûte un projet&nbsp;?", "Ça dépend surtout de ce qu'on construit en premier. Après le premier échange, vous recevez un devis découpé par étapes, pour pouvoir commencer petit."],
	["Vous travaillez seulement en Isère&nbsp;?", "Non. Je suis basé en Nord-Isère, entre Lyon, Grenoble et Chambéry, et je viens volontiers sur place. Je travaille aussi à distance avec des clients partout en France."],
	["Vous reprenez un site ou une application existante&nbsp;?", "Oui. Je commence par un audit court du code et de l'hébergement, puis on décide ensemble&nbsp;: corriger, faire évoluer ou reconstruire par morceaux."],
	["Je pourrai modifier mon site moi-même&nbsp;?", "Oui, c'est le but. Textes, photos, produits, actualités&nbsp;: tout ce qui change souvent passe par une interface simple."],
];
const FAQ_SERVICES = [FAQ[0], ["Vous reprenez un projet existant&nbsp;?", FAQ[2][1]], FAQ[3], ["Avec quels outils&nbsp;?", "React et TypeScript surtout, mais aussi Vue et Angular ; React Native avec Expo pour le mobile ; Node.js, Strapi, Payload et PostgreSQL côté serveur ; Docker, OVH ou Vercel pour l'hébergement."]];
const HOBBIES = [
	["Ébénisterie", "Tables, meubles, rénovation. C'est même devenu une marque&nbsp;: NP Ébénisterie."],
	["Parapente", "Voler dans les Alpes dès que la météo dit oui."],
	["Vélo & course", "Les longues sorties, quand elle dit non."],
	["Skate", "Je tombe encore, je me relève toujours."],
	["Sou des Écoles", "Président de l'association de l'école du village."],
];
const HOBBIES_ABOUT = [
	["Ébénisterie", "Une planche de chêne ne se rattrape pas. On mesure deux fois, on coupe une fois."],
	["Parapente", "Préparer, vérifier, puis décider. Et savoir renoncer quand la météo n'y est pas."],
	["Vélo & course", "Les longues sorties, là où les idées se rangent toutes seules."],
	["Skate", "Je tombe encore, je me relève toujours."],
	["En famille", "Road trips, montagne et camping."],
];
const TIMELINE = [
	["2024 — aujourd'hui", "Synqit, fondateur", "Des playlists d'événement partagées entre Spotify, Apple Music et d'autres, avec un seul lien."],
	["2024 — aujourd'hui", "Sou des Écoles, président bénévole", "L'association qui finance les sorties des enfants de l'école du village, et l'outil qui la gère."],
	["2022 — aujourd'hui", "Kaast, cofondateur et lead frontend", "Une plateforme média interne pour cinq entreprises clientes et plus de 4 000 utilisateurs."],
	["2021 — 2022", "InterCloud, développeur frontend", "Un dashboard SaaS de déploiement réseau, de la preuve de concept à la V1 client. Formation O'Clock en parallèle."],
	["2010 — aujourd'hui", "leshorts.com, indépendant", "Com'Academy, ASBA Drums, Horizon Planning, AB2C, Domaine des Fournelles, La Maison du Print…"],
	["Avant", "Apple, support technique et tests produit", "Là où a commencé le goût de la fiabilité et du dépannage serein."],
];
const LESSONS = [
	["Parapente", "Préparer avant de décoller", "Comprendre le métier, qui utilise l'outil, à quel moment, sur quel écran. Avant la première ligne de code."],
	["Ébénisterie", "Mesurer deux fois", "Des livraisons courtes, vérifiées, pour que vos retours arrivent tôt et qu'on ne coupe pas au mauvais endroit."],
	["Skate", "Tomber, se relever", "Un bug en production, ça arrive. Ce qui compte, c'est d'être là, de corriger vite et d'expliquer."],
];
// « Récemment pour »: [slug, sector · what]
const CLIENTS = [["horizon-planning", "BTP · SaaS"], ["ab2c", "Agriculture · Site &amp; CRM"], ["comacademy", "Formation · Appli mobile"], ["asba", "Artisan · Site &amp; admin"], ["maison-du-print", "Sérigraphie · Site"], ["fournelles", "Vin · Boutique"], ["soulbm", "Association"]];
const NUMBERS = ["zéro", "Un", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix", "Onze", "Douze", "Treize", "Quatorze", "Quinze", "Seize", "Dix-sept", "Dix-huit", "Dix-neuf", "Vingt"];

// ── Section markup ──
const P = (slug) => PROJECTS.find((p) => p.slug === slug);
const hx = (slug, cls = "") => `<span class="hx ${cls}" style="--c:${COLORS[slug]};--t:${inkOn(COLORS[slug])}" aria-hidden="true">${P(slug).ini}</span>`;
const FOOT = `<footer class="foot mono"><span>© 2026 Nicolas Pisar · leshorts.com · Développeur web freelance en Isère</span><span><a href="${CV}" download>CV</a> <a href="https://www.linkedin.com/in/nicolaspisar/" target="_blank" rel="noopener">LinkedIn</a> <a href="https://github.com/NicoPipishorts" target="_blank" rel="noopener">GitHub</a> <a href="https://www.instagram.com/bricoshorts/" target="_blank" rel="noopener">Instagram</a></span></footer>`;
const head = (label, title, href, link) => `<header class="h it"><span class="mono lab">${label}</span><h2>${title}</h2>${href ? `<a class="arrow" href="${href}">${link}</a>` : ""}</header>`;
// all projects: wide cards first, so the rows of three below are always full (6-column grid: wide = 3, others = 2)
const wideCount = (n) => [2, 0, 4].find((w) => w <= n && (n - w) % 3 === 0) ?? n;
const wide = (cards) => cards.forEach((c, i) => c.classList.toggle("wide", i < wideCount(cards.length)));
const proj = (p, cls = "") => `<a class="card it ${cls}" href="${projectUrl(p.slug)}" data-cat="${p.cat}" style="--c:${COLORS[p.slug] || "#dc5c48"}"><div class="img"><img src="${shot(p.img)}" alt="${esc(p.name)}, ${esc(p.kind)}" loading="lazy"></div><div class="body"><div class="row mono"><span>${p.kind}</span><span>${p.year}</span></div><h3>${p.name}</h3><p>${p.line}</p></div></a>`;
const cta = (title = "Un projet en tête&nbsp;? Parlons-en.") => `<div class="cta"><h2 class="it">${title}</h2><a class="mail it" href="mailto:me@nicolaspisar.com">me@nicolaspisar.com</a><a class="btn line it" href="/contact">Ou via le formulaire</a>
		${FOOT}</div>`;
const B = {
	hero: (o) => `<div class="hero"><div class="hero-logo it">${LOGO()}</div><p class="mono kick it">Nicolas Pisar · développeur freelance · Isère, Lyon, Grenoble &amp; à distance</p><h1 class="it">${o.phrase}</h1><p class="lede it">Sites, applications et logiciels sur mesure pour votre activité. Je conçois, développe et maintiens les outils numériques des TPE, PME, indépendants et associations. Un seul interlocuteur, du premier échange à la maintenance.</p><p class="mono hint it">Défiler ↓</p>
		<div class="marquee it" aria-label="Quelques clients"><span class="mono">Récemment pour</span><div class="track"><ul>${CLIENTS.map(([s, what]) => `<li><a href="${projectUrl(s)}">${hx(s)}${P(s).name}<small>${what}</small></a></li>`).join("")}</ul></div></div></div>`,
	intro: (o) => `<div class="intro"><span class="mono lab it">${o.label}</span><h1 class="it">${o.title}</h1>${(o.paras || []).map((p) => `<p class="lede it">${p}</p>`).join("")}${o.actions || ""}</div>`,
	services: (o) => head("Services", "Ce que je peux construire pour vous", !o.self && "/services", "Le détail et la méthode") + `<ol class="svc">${SERVICES.map(([ic, t, p, refs, note], i) => `<li class="it"><img class="ico" src="/icons/icon-${ic}.svg" alt=""><span class="mono n">0${i + 1}</span><h3>${t}</h3><p>${p}</p>${refs.length ? `<div class="refs"><span class="mono">Projets</span>${refs.map((s) => `<a class="ref" href="${projectUrl(s)}" aria-label="Voir le projet ${esc(P(s).name)}">${hx(s)}<span class="tip" aria-hidden="true">${P(s).name}</span></a>`).join("")}</div>` : ""}${note ? `<small class="note">${note}</small>` : ""}</li>`).join("")}</ol>`,
	perks: () => head("Pourquoi moi", "Un développeur, pas une agence") + `<ul class="perks">${PERKS.map(([t, p]) => `<li class="it"><h3>${t}</h3><p>${p}</p></li>`).join("")}</ul>`,
	work: () => head("Réalisations", "Du site d'artisan au logiciel SaaS", "/portfolio", "Tous les projets") + `<div class="cards">${PROJECTS.filter((p) => p.featured || p.slug === "kaast").map((p) => proj(p)).join("")}</div>`,
	workall: () => {
		const count = (cat) => PROJECTS.filter((p) => !cat || p.cat === cat).length;
		return `<div class="filters mono it" role="group" aria-label="Filtrer les projets">${[["", "Tous"], ...Object.entries(CATS)].filter(([c]) => count(c)).map(([c, label]) => `<button type="button" data-cat="${c}" aria-pressed="${!c}">${label}<sup>${count(c)}</sup></button>`).join("")}</div><div class="cards all">${PROJECTS.map((p, i) => proj(p, i < wideCount(PROJECTS.length) ? "wide" : "")).join("")}</div>`;
	},
	steps: () => head("L'itinéraire", "Comment se passe un projet") + `<ol class="steps">${STEPS.map(([t, p], i) => `<li class="it"><span class="mono n">Étape ${i + 1}</span><h3>${t}</h3><p>${p}</p></li>`).join("")}</ol>`,
	faq: (o) => head("Questions", "Avant de se lancer", o.more && "/services", "Toutes les questions") + `<div class="faq">${(o.list || FAQ).map(([q, a]) => `<article class="it"><h3>${q}</h3><p>${a}</p></article>`).join("")}</div>`,
	hobbies: (o) => head("Hors bureau", o.title || "Ce qui me fait sortir", o.more && "/about", "Qui je suis") + `<div class="hobbies">${(o.list || HOBBIES).map(([t, p]) => `<article class="it"><h3>${t}</h3><p>${p}</p></article>`).join("")}</div>`,
	timeline: () => head("Carnet de route", "Les étapes") + `<ol class="timeline">${TIMELINE.map(([y, t, p]) => `<li class="it"><span class="mono n">${y}</span><h3>${t}</h3><p>${p}</p></li>`).join("")}</ol>`,
	lessons: () => head("Ce que la montagne m'a appris", "Ma façon de travailler") + `<ol class="steps lessons">${LESSONS.map(([k, t, p]) => `<li class="it"><span class="mono n">${k}</span><h3>${t}</h3><p>${p}</p></li>`).join("")}</ol>`,
	// The form sends to /api/contact (scripts/dev.mjs locally, api/contact.js on Vercel); trace.js handles it.
	contact: () => `<div class="contact"><dl class="it"><div><dt class="mono">E-mail</dt><dd><a href="mailto:me@nicolaspisar.com">me@nicolaspisar.com</a></dd></div><div><dt class="mono">LinkedIn</dt><dd><a href="https://www.linkedin.com/in/nicolaspisar/" target="_blank" rel="noopener">nicolaspisar</a></dd></div><div><dt class="mono">Basé à</dt><dd>La Bâtie-Montgascon, Isère</dd></div></dl>
		<form class="form it" id="contact-form" data-sitekey="__TURNSTILE_SITE_KEY__" novalidate><p class="mono">C'est pour…</p><div class="chips" role="radiogroup" aria-label="C'est pour…">${[["site", "Un site"], ["outil", "Un outil métier"], ["app", "Une application"], ["saas", "Un SaaS"], ["maintenance", "De la maintenance"], ["autre", "Autre chose"]].map(([v, c], i) => `<label><input type="radio" name="t" value="${v}"${i ? "" : " checked"}><span>${c}</span></label>`).join("")}</div>
		<label>Votre nom<input name="name" autocomplete="name" maxlength="120" required></label><label>Votre e-mail<input name="email" type="email" autocomplete="email" maxlength="200" required></label>
		<label class="wide"><span>Entreprise ou association <span class="note">(facultatif)</span></span><input name="organization" autocomplete="organization" maxlength="120"></label>
		<label class="wide">Votre message<textarea name="message" rows="4" maxlength="4800" placeholder="Ce que vous faites, ce qui coince, pour quand…" required></textarea></label>
		<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
		<div id="turnstile" class="wide"></div>
		<div class="send wide"><button class="btn" type="submit">Envoyer le message</button><p class="form-status" data-status role="status" aria-live="polite" hidden></p></div>
		<div class="done" tabindex="-1"><svg viewBox="0 0 218 218" aria-hidden="true"><path class="hx" pathLength="1" d="${HEX}" fill="none" stroke="currentColor" stroke-width="7"/><path class="ck" pathLength="1" d="M72 112 l26 26 l50 -58" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="mono">Message envoyé</span><h3>Merci, c'est bien arrivé.</h3><p>Une copie vient de partir dans votre boîte mail. Je reviens vers vous très vite.</p><a class="btn line" href="/portfolio">En attendant, voir les projets</a></div></form></div>`,
	cta: (o) => cta(o.title),
	// project page: o = { p: the PROJECTS entry, d: its DETAILS, next }
	pintro: ({ p, d }) => `<div class="intro pintro"><nav class="crumbs mono it" aria-label="Fil d'Ariane"><a href="/portfolio">Projets</a><span>/</span><span>${p.name}</span></nav><span class="mono lab it">${p.kind} · ${d.period}</span><h1 class="it">${p.name}</h1><p class="lede it">${d.tagline}</p>
		<dl class="meta it"><div><dt class="mono">Rôle</dt><dd>${d.role}</dd></div><div><dt class="mono">Période</dt><dd>${d.period}</dd></div><div><dt class="mono">Type</dt><dd>${CATS[p.cat]}</dd></div><div><dt class="mono">En ligne</dt><dd>${d.link ? `<a href="${d.link}" target="_blank" rel="noopener">${d.link.replace(/^https?:\/\/(www\.)?/, "")} ↗</a>` : "Privé"}</dd></div></dl></div>`,
	pcover: ({ p, d }) => `<figure class="cover it"><img src="${shot(d.cover)}" alt="${esc(p.name)}, page principale"></figure><div class="sum"><span class="mono lab it">Aperçu</span><p class="lede it">${d.summary}</p></div>`,
	pchallenge: ({ d }) => head("Le défi", "Le problème à résoudre") + `<p class="big it">${d.challenge}</p>${d.metrics.length ? `<ul class="metrics">${d.metrics.map((m) => `<li class="it"><b>${m.value}</b><span>${m.label}</span></li>`).join("")}</ul>` : ""}`,
	pbuilt: ({ d }) => head("Ce que j'ai construit", "Les briques du projet") + `<div class="built n${d.built.length}">${d.built.map((b) => `<article class="it"><h3>${b.title}</h3><p>${b.body}</p></article>`).join("")}</div>`,
	players: ({ d }) => head("Architecture", "Comment c'est assemblé") + `<dl class="layers">${d.layers.map((l) => `<div class="it"><dt class="mono">${l.label}</dt><dd>${l.value}</dd></div>`).join("")}</dl>`,
	// screens: desktop ones share a row, phone ones get their own; a click opens the lightbox (trace.js)
	pgallery: ({ p, d }) => {
		const cap = (g) => CAPTIONS[g] || [p.name, ""];
		const row = (tall) => { const items = d.gallery.map((g, i) => [g, i]).filter(([g]) => TALL_SHOTS.has(g) === tall); return items.length ? `<div class="g-row ${tall ? "tall" : "wide"}">${items.map(([g, i]) => `<a class="it" href="${shot(g)}" data-i="${i}" data-d="${esc(cap(g)[1])}" data-tone="${DARK_SHOTS.has(g) ? "dark" : "light"}"><img src="${shot(g)}" alt="${esc(cap(g)[0])}" loading="lazy"></a>`).join("")}</div>` : ""; };
		return head("Écrans", "En images") + `<div class="gallery">${row(false)}${row(true)}</div>
		<dialog class="lightbox" aria-label="Écrans du projet"><button class="lb-close" type="button" aria-label="Fermer">×</button><button class="lb-nav lb-prev" type="button" aria-label="Écran précédent">←</button><figure><img alt=""><figcaption><span class="mono lb-count"></span><h2></h2><p></p></figcaption></figure><button class="lb-nav lb-next" type="button" aria-label="Écran suivant">→</button></dialog>`;
	},
	pstack: ({ d }) => head("Stack", "Les outils") + `<ul class="stack it">${d.stack.map((s) => `<li>${s}</li>`).join("")}</ul>`,
	pnext: ({ next }) => `<div class="cta pnext"><span class="mono lab it">Projet suivant</span><a class="nextp it" href="${projectUrl(next.slug)}">${hx(next.slug, "big")}<span><h2>${next.name}&nbsp;→</h2><span class="line">${next.line}</span></span></a><a class="arrow it" href="/portfolio">Tous les projets</a>
		<h2 class="again it">Un projet dans le même genre&nbsp;?</h2><a class="btn line it" href="/contact">Démarrer un projet</a>${FOOT}</div>`,
};
// A project's page, or null when there is no case study for it.
const PROJECT_PAGE = (slug) => {
	const i = PROJECTS.findIndex((p) => p.slug === slug), d = window.DETAILS?.[slug];
	if (i < 0 || !d) return null;
	const o = { p: PROJECTS[i], d, next: PROJECTS[(i + 1) % PROJECTS.length] };
	return [["pintro", "night", o], ["pcover", "snow", o], ["pchallenge", "coral", o], ["pbuilt", "night", o], ...(d.layers.length ? [["players", "dusk", o]] : []), ...(d.gallery.length ? [["pgallery", "snow", o]] : []), ["pstack", "deep", o], ["pnext", "coral", o]];
};

// Pages by URL: [block, theme, options]
const PAGES = {
	"/": () => [["hero", "night", { phrase: PHRASE }], ["services", "snow"], ["perks", "coral"], ["work", "deep"], ["steps", "snow"], ["faq", "night", { more: 1 }], ["hobbies", "dusk", { more: 1 }], ["cta", "coral"]],
	"/portfolio": () => [["intro", "night", { label: "Projets", title: `${NUMBERS[PROJECTS.length]} projets.`, paras: ["Des sites pour des artisans, des outils métier pour des PME, des applications sur les stores et deux produits à moi."] }], ["workall", "snow"], ["cta", "coral", { title: "Le prochain, c'est le vôtre&nbsp;?" }]],
	"/services": () => [["intro", "coral", { label: "Services", title: "De l'idée à la mise en ligne, puis dans la durée.", paras: ["Un site qui ne suit plus l'activité, un tableur devenu l'outil central de l'entreprise, une application à construire ou à reprendre&nbsp;: la plupart des projets commencent par une de ces phrases."] }], ["services", "snow", { self: 1 }], ["steps", "night"], ["faq", "snow", { list: FAQ_SERVICES }], ["cta", "deep", { title: "On commence par un échange&nbsp;?" }]],
	"/about": () => [["intro", "snow", { label: "À propos", title: "Le code en semaine, <span class=o>la montagne le week-end.</span>", paras: ["Je suis Nicolas, développeur web et mobile indépendant à La Bâtie-Montgascon, en Isère, entre Lyon et Chambéry.", "J'ai écrit mes premières lignes de code en 2001. En 2010, je me suis mis à mon compte avec leshorts.com&nbsp;: des sites, des applications et des back offices pour des startups, des entreprises locales et des associations. J'ai aussi cofondé Kaast, une plateforme média utilisée par plus de 4 000 personnes, et je construis Synqit, mon propre produit.", "Je travaille aussi bien avec une direction qu'avec le bénévole qui gère l'association le soir. Je parle technique quand il le faut, et métier le reste du temps."], actions: `<p class="acts it"><a class="btn" href="/contact">Me contacter</a><a class="btn line" href="${CV}" download>Télécharger le CV</a></p>` }], ["timeline", "night"], ["lessons", "coral"], ["hobbies", "dusk", { list: HOBBIES_ABOUT, title: "Le reste du temps" }], ["cta", "night"]],
	"/contact": () => [["intro", "coral", { label: "Contact", title: "Parlons de <span class=o>votre projet.</span>", paras: ["Quelques lignes suffisent&nbsp;: ce que vous faites, ce qui coince aujourd'hui, et pour quand. Je réponds sous 24 h en semaine."] }], ["contact", "night"]],
};
const pageList = (path) => (PAGES[path] ? PAGES[path]() : path.startsWith("/portfolio/") ? PROJECT_PAGE(path.slice(11)) : null);
const pageHTML = (path) => pageList(path).map(([kind, theme, o = {}]) => `<section class="s s-${kind}" data-theme="${theme}"><div class="w">${B[kind](o)}</div></section>`).join("");

// Title, description and share card of each page (the descriptions only reuse wording already on the site).
const OG_ALT = "Nicolas Pisar, développeur freelance en Isère : sites, applications et logiciels sur mesure pour votre activité";
const META = {
	"/": { title: "Développeur web & mobile freelance en Isère | Nicolas Pisar", desc: "Développeur freelance en Isère : sites internet, applications iOS et Android, CRM et logiciels SaaS sur mesure, avec l'hébergement et la maintenance.", og: "Sites internet, applications mobiles, CRM et logiciels SaaS sur mesure, de la première idée à la maintenance. Un seul interlocuteur." },
	"/portfolio": { title: "Projets : sites, applications et outils métier | Nicolas Pisar", desc: "Des sites pour des artisans, des outils métier pour des PME, des applications sur les stores et deux produits à moi. Chaque projet a son étude de cas." },
	"/services": { title: "Services : sites, applis mobiles, outils métier et SaaS | Nicolas Pisar", desc: "Sites, applications iOS et Android, outils métier qui remplacent le tableur, SaaS, hébergement et maintenance. De l’idée à la mise en ligne, et après." },
	"/about": { title: "À propos · Nicolas Pisar, développeur web et mobile en Isère", desc: "Développeur web et mobile indépendant à La Bâtie-Montgascon, en Isère, entre Lyon et Chambéry. Mon parcours, ma façon de travailler, et le reste du temps." },
	"/contact": { title: "Contact · Démarrer un projet | Nicolas Pisar", desc: "Parlons de votre projet : ce que vous faites, ce qui coince aujourd’hui, et pour quand. Je réponds sous 24 h en semaine." },
};
const pageMeta = (path) => {
	const url = SITE + path;
	if (META[path]) return { ...META[path], og: META[path].og || META[path].desc, url, type: "website", image: `${SITE}/og-image.png`, alt: OG_ALT, size: [1200, 630] };
	const p = P(path.slice(11)), d = DETAILS[p.slug];
	return { title: `${p.name} · ${p.kind} | Nicolas Pisar`, desc: p.line, og: p.line, url, type: "article", image: SITE + shot(d.cover), alt: `${p.name}, page principale`, project: { p, d } };
};

const chrome = () => `<header class="chrome" data-theme="night"><a class="brand" href="/" aria-label="Nicolas Pisar, accueil">${LOGO()}<span>Nicolas Pisar</span></a>
	<nav aria-label="Menu principal">${[["/portfolio", "Projets"], ["/services", "Services"], ["/about", "À propos"]].map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}<a class="btn" href="/contact"><span class="long">Démarrer un projet</span><span class="short">Contact</span></a></nav></header>`;

// ── Geometry helpers for the line ──
const cum = (P) => { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y)); return c; };
const at = (P, c, s) => {
	if (s <= 0) return P[0];
	if (s >= c[c.length - 1]) return P[P.length - 1];
	let lo = 0, hi = c.length - 1;
	while (hi - lo > 1) { const m = (lo + hi) >> 1; c[m] <= s ? (lo = m) : (hi = m); }
	const k = (s - c[lo]) / (c[hi] - c[lo] || 1);
	return { x: P[lo].x + (P[hi].x - P[lo].x) * k, y: P[lo].y + (P[hi].y - P[lo].y) * k };
};
const slice = (P, c, a, b) => { const out = [at(P, c, a)]; for (let i = 0; i < P.length; i++) if (c[i] > a && c[i] < b) out.push(P[i]); out.push(at(P, c, b)); return out; };
const ease = { in: (t) => t * t * t, out: (t) => 1 - (1 - t) ** 3, io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2) };
const tween = (ms, fn) => new Promise((done) => { ms *= window.SLOW || 1; const t0 = performance.now(); const f = (now) => { const p = Math.min(1, (now - t0) / ms); fn(p, now); p < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });

// ── Router (browser only; scripts/prerender.mjs runs the part above in a sandbox) ──
// Links to the site's own pages change page in place, with a View Transition; the first page comes pre-rendered.
window.NP = typeof document === "undefined" ? null : (() => {
	let opt, page;
	const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const app = () => document.getElementById("app");
	const sections = () => [...document.querySelectorAll("#app > .s")];
	const here = () => location.pathname.replace(/(.)\/$/, "$1");

	const setMeta = (path) => {
		const m = pageMeta(path);
		document.title = m.title;
		document.querySelector('meta[name="description"]')?.setAttribute("content", m.desc);
		document.querySelector('link[rel="canonical"]')?.setAttribute("href", m.url);
	};
	const show = (path, fresh) => {
		page = path;
		if (fresh) { app().innerHTML = pageHTML(path); app().dataset.path = path; scrollTo(0, 0); setMeta(path); }
		document.querySelectorAll(".chrome nav a").forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === path || (a.getAttribute("href") === "/portfolio" && path.startsWith("/portfolio/"))));
		opt.mount(page);
		requestAnimationFrame(() => sections()[0]?.classList.add("in"));
	};

	const go = (path, push = true) => {
		if (!pageList(path)) return;
		if (path === page) return scrollTo({ top: 0, behavior: "smooth" });
		if (push) history.pushState(null, "", path);
		if (reduce || !document.startViewTransition) return show(path, true);
		// the new page paints in over a still of the old one (a click during the paint skips to the next page)
		opt.leaving?.();
		const vt = document.startViewTransition(() => show(path, true));
		vt.ready.catch(() => {}); // skipped (e.g. hidden tab): the page still changes, just without the paint
	};

	const boot = (o) => {
		opt = o;
		if (!document.querySelector(".chrome")) document.body.insertAdjacentHTML("afterbegin", chrome());
		document.addEventListener("click", (e) => {
			const a = e.target.closest("a[href]");
			if (!a || a.target || a.hasAttribute("download") || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
			const u = new URL(a.href, location.href);
			if (u.origin !== location.origin || u.hash || !pageList(u.pathname)) return;
			e.preventDefault(); go(u.pathname);
		});
		addEventListener("popstate", () => go(here(), false));
		const path = here();
		show(path, app().dataset.path !== path);
	};
	return { boot, sections };
})();
