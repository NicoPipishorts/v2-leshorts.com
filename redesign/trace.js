// The line: scrolling draws a route-finding line down the page at a steady, hand-drawn pace, the page only moves
// when the line goes further down, and the colour of the next section spreads out from where the line crosses into
// it. Also the contact form, the screenshot lightbox and the portfolio filters. Runs on top of site.js.
(() => {
	const $ = (s) => document.querySelector(s);
	const cv = $("#trace"), g = cv.getContext("2d"), bg0 = $("#bg0"), bg1 = $("#bg1"), bgc = $("#bgc"), app = $("#app");
	const TAU = Math.PI * 2, S2 = Math.SQRT2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	// headS: how much of the line is drawn; offset: how far the content is scrolled (it follows the line, not the wheel)
	let W, H, secs = [], L = null, items = [], headS = 0, tail = 0, offset = 0, vel = 0, hold = 0, lineCol = "#dc5c48", shown = [], firstPage = true;
	let head = { x: 0, y: 0 }, fly = null; // fly: the big logo's place in the page and the header mark's place on screen
	const NP_REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches, VT = !!document.startViewTransition && !NP_REDUCE;
	const LEAD = 260, MAXSTEP = 34; // drawn on arrival; fastest the pen moves (px per frame)
	const size = () => { const r = devicePixelRatio || 1; W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); };
	addEventListener("resize", size); size();

	const scramble = (el) => {
		const txt = el.dataset.txt || (el.dataset.txt = el.lastChild.textContent), chars = "01<>/#_=+";
		let n = 0; const id = setInterval(() => {
			el.lastChild.textContent = [...txt].map((c, i) => (c === " " || i < n ? c : chars[(Math.random() * chars.length) | 0])).join("");
			if ((n += 1) > txt.length) clearInterval(id);
		}, 28);
	};

	const resample = (P, step) => { const c = cum(P), n = Math.max(2, Math.ceil(c.at(-1) / step)), out = []; for (let k = 0; k <= n; k++) out.push(at(P, c, (k / n) * c.at(-1))); return out; };
	const chaikin = (P) => { const o = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; o.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 }); } o.push(P.at(-1)); return o; };

	// ── Routing (as in D): obstacles → distance field → A* between waypoints → smoothing ──
	const route = () => {
		if (!app.isConnected || !app.clientWidth || !app.querySelector(".kick, .lab")) return; // nothing laid out to route through
		const sy = offset, Wd = app.clientWidth, docH = app.offsetHeight;
		const lifts = new Map(), lift = (el) => {
			const it = el.closest(".it"); if (!it) return 0;
			if (!lifts.has(it)) { const t = getComputedStyle(it).transform; lifts.set(it, t === "none" ? 0 : new DOMMatrix(t).m42); }
			return lifts.get(it);
		};
		const R = [], add = (r, off, pad) => { if (r.width > 0 && r.height > 0) R.push([r.left - pad, r.top + sy - off - pad, r.right + pad, r.bottom + sy - off + pad]); };
		const tw = document.createTreeWalker(app, NodeFilter.SHOW_TEXT), rg = document.createRange();
		for (let n; (n = tw.nextNode()); ) {
			if (!n.textContent.trim()) continue;
			const off = lift(n.parentElement); rg.selectNodeContents(n);
			for (const r of rg.getClientRects()) add(r, off, 6);
		}
		app.querySelectorAll("img, svg, input, textarea, .btn, .chips span, .card, .svc > li, .perks > li, .faq > article, .hobbies > article, .timeline > li, .steps, .hx, .marquee, .filters button, .built > article, .stack li, .g-row a").forEach((e) => add(e.getBoundingClientRect(), lift(e), 2));
		R.push([0, 0, Wd, 92]);

		const C = Wd < 700 ? 10 : 12, cols = Math.ceil(Wd / C), rows = Math.ceil(docH / C), N = cols * rows, D = new Float32Array(N).fill(1e6);
		for (const [l, t, r, b] of R) {
			const x0 = Math.max(0, Math.floor(l / C)), x1 = Math.min(cols - 1, Math.floor(r / C)), y0 = Math.max(0, Math.floor(t / C)), y1 = Math.min(rows - 1, Math.floor(b / C));
			for (let y = y0; y <= y1; y++) D.fill(0, y * cols + x0, y * cols + x1 + 1);
		}
		if (Wd >= 700) for (let y = 0; y < rows; y++) D[y * cols] = D[y * cols + cols - 1] = 0;
		for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
			const i = y * cols + x; let v = D[i]; if (!v) continue;
			if (x > 0) v = Math.min(v, D[i - 1] + 1);
			if (y > 0) { v = Math.min(v, D[i - cols] + 1); if (x > 0) v = Math.min(v, D[i - cols - 1] + S2); if (x < cols - 1) v = Math.min(v, D[i - cols + 1] + S2); }
			D[i] = v;
		}
		for (let y = rows - 1; y >= 0; y--) for (let x = cols - 1; x >= 0; x--) {
			const i = y * cols + x; let v = D[i]; if (!v) continue;
			if (x < cols - 1) v = Math.min(v, D[i + 1] + 1);
			if (y < rows - 1) { v = Math.min(v, D[i + cols] + 1); if (x < cols - 1) v = Math.min(v, D[i + cols + 1] + S2); if (x > 0) v = Math.min(v, D[i + cols - 1] + S2); }
			D[i] = v;
		}
		for (let i = 0; i < N; i++) D[i] = Math.max(0, D[i] * C - C / 2);
		const dAt = (x, y) => {
			const fx = clamp(x / C - 0.5, 0, cols - 1.001), fy = clamp(y / C - 0.5, 0, rows - 1.001), x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0, i = y0 * cols + x0;
			const dx = x0 + 1 < cols ? 1 : 0, dy = y0 + 1 < rows ? cols : 0;
			return (D[i] * (1 - ax) + D[i + dx] * ax) * (1 - ay) + (D[i + dy] * (1 - ax) + D[i + dy + dx] * ax) * ay;
		};

		const M = Wd < 700 ? 12 : 30, PREF = Wd < 700 ? 30 : 80;
		const cost = new Float32Array(N);
		for (let i = 0; i < N; i++) { const d = D[i]; cost[i] = d === 0 ? 3000 : d < M ? 60 : 1 + 2 * (PREF / d) ** 2; }
		const Gs = new Float32Array(N), from = new Int32Array(N), shut = new Uint8Array(N);
		const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, S2], [1, -1, S2], [-1, 1, S2], [-1, -1, S2]];
		const astar = (s, t) => {
			Gs.fill(Infinity); from.fill(-1); shut.fill(0);
			const tx = t % cols, ty = (t / cols) | 0, hf = [], hi = [];
			const push = (f, i) => { let k = hf.length; hf.push(f); hi.push(i); while (k) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hf[k] = hf[p]; hi[k] = hi[p]; k = p; } hf[k] = f; hi[k] = i; };
			const pop = () => {
				const top = hi[0], lf = hf.pop(), li = hi.pop(), n = hf.length;
				if (n) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; hf[k] = hf[c]; hi[k] = hi[c]; k = c; } hf[k] = lf; hi[k] = li; }
				return top;
			};
			Gs[s] = 0; push(0, s);
			while (hf.length) {
				const i = pop(); if (i === t) break; if (shut[i]) continue; shut[i] = 1;
				const x = i % cols, y = (i / cols) | 0;
				for (const [dx, dy, l] of NB) {
					const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
					const j = ny * cols + nx; if (shut[j]) continue;
					const ng = Gs[i] + l * (cost[i] + cost[j]) * 0.5;
					if (ng < Gs[j]) { Gs[j] = ng; from[j] = i; push(ng + 1.3 * Math.hypot(nx - tx, ny - ty), j); }
				}
			}
			const out = []; for (let i = t; i !== -1; i = from[i]) out.push(i);
			return out.reverse();
		};
		const cellOf = (p) => clamp(Math.floor(p.y / C), 0, rows - 1) * cols + clamp(Math.floor(p.x / C), 0, cols - 1);
		const best = (y0, y1, tx, wx, need = M + 12) => {
			let bs = -Infinity, bp = null;
			for (let y = Math.max(0, Math.floor(y0 / C)); y <= Math.min(rows - 1, Math.floor(y1 / C)); y++) for (let x = 0; x < cols; x++) {
				const d = D[y * cols + x]; if (d < need) continue;
				const sc = Math.min(d, 170) - wx * Math.abs((x + 0.5) * C - tx);
				if (sc > bs) { bs = sc; bp = { x: (x + 0.5) * C, y: (y + 0.5) * C, d }; }
			}
			return bp;
		};

		// Waypoints: one in each gap between sections, alternating far left / far right, so the line sweeps across
		// the page in wide S-curves and never doubles back; A* finds the way down between them.
		// the pen starts just after the first line of small caps (the kicker on the home page, the label elsewhere)
		const anchor = app.querySelector(".kick") || app.querySelector(".lab"), ao = lift(anchor);
		rg.selectNodeContents(anchor); const ar = rg.getBoundingClientRect();
		const start = { x: ar.right + 14, y: ar.top + sy - ao + ar.height / 2 };
		const svg = app.querySelector(".hero-logo svg");
		if (svg) {
			svg.style.transform = "";
			const r = svg.getBoundingClientRect(), h = $(".chrome .brand .logo").getBoundingClientRect();
			fly = { el: svg, x: r.left, y: r.top + sy - lift(svg), w: r.width, hx: h.left, hy: h.top, hw: h.width };
		} else fly = null;
		const end = best(docH - H * 0.75, docH - 30, Wd * 0.78, 0.3) || { x: Wd * 0.8, y: docH - 80, d: 0 };
		const wps = [start];
		secs.slice(1).forEach((s, k) => {
			// the line turns at these points, so they need room around them to turn in a wide curve
			const top = s.el.offsetTop, at = (side) => { const tx = Wd * (side ? 0.14 : 0.86); return best(top + 30, top + 120, tx, 0.8, M + 55) || best(top + 20, top + 100, tx, 0.8); /* just inside the new section, so the sweep sits on one colour */ };
			const p = at(k % 2);
			if (!(p && p.y > wps.at(-1).y + 160 && p.y < end.y - 160)) return;
			wps.push(Object.assign(p, { other: () => at(1 - (k % 2)) }));
			// then it goes down this section on the side it swept to, instead of turning back to the roomier side
			const h = s.el.offsetHeight, m = best(top + h * 0.35, top + h * 0.7, p.x, 1.2, M + 10);
			if (m && m.y > p.y + 200 && m.y < end.y - 260) wps.push(m);
		});
		wps.push(end);

		// a waypoint the line would have to come back from (arrives going one way, leaves going the other) is dropped
		const segs = (list) => list.slice(1).map((w, k) => astar(cellOf(list[k]), cellOf(w)));
		const dir = (seg, fromEnd) => {
			const n = Math.min(seg.length - 1, Math.round(320 / C)), a = seg[fromEnd ? seg.length - 1 - n : 0], b = seg[fromEnd ? seg.length - 1 : n];
			const dx = (b % cols) - (a % cols), dy = ((b / cols) | 0) - ((a / cols) | 0), l = Math.hypot(dx, dy) || 1;
			return { x: dx / l, y: dy / l };
		};
		let S_ = segs(wps);
		// a waypoint the line would turn back from (arrives going one way, leaves going the other, or arrives
		// heading left and leaves heading right) first moves to the other side, and is dropped if that fails too
		for (let guard = 0; guard < 10; guard++) {
			const k = S_.slice(0, -1).findIndex((sg, k) => { const a = dir(sg, true), b = dir(S_[k + 1], false); return a.x * b.x + a.y * b.y < -0.3 || (Math.abs(a.x) > 0.3 && Math.abs(b.x) > 0.3 && a.x * b.x < 0); });
			if (k < 0) break;
			const w = wps[k + 1], alt = w.other?.();
			if (alt) wps[k + 1] = alt; else wps.splice(k + 1, 1);
			S_ = segs(wps);
		}
		let cells = [];
		S_.forEach((seg, k) => { cells = cells.concat(k ? seg.slice(1) : seg); });
		let P = cells.map((i) => ({ x: ((i % cols) + 0.5) * C, y: (((i / cols) | 0) + 0.5) * C }));
		P[0] = start; P[P.length - 1] = end;
		P = resample(P, C * 2); P = chaikin(chaikin(P)); P = resample(P, 6);
		const relax = (n, floor) => { for (let it = 0; it < n; it++) for (let i = 1; i < P.length - 1; i++) {
			const p = P[i], q = { x: p.x + ((P[i - 1].x + P[i + 1].x) / 2 - p.x) * 0.5, y: p.y + ((P[i - 1].y + P[i + 1].y) / 2 - p.y) * 0.5 };
			if (dAt(q.x, q.y) >= Math.min(floor, dAt(p.x, p.y))) P[i] = q;
		} };
		relax(70, M);

		// a gentle meander where there is plenty of room
		let c = cum(P); const total0 = c.at(-1);
		P = P.map((p, i) => {
			if (!i || i === P.length - 1) return p;
			const a = P[i - 1], b = P[i + 1], tl = Math.hypot(b.x - a.x, b.y - a.y) || 1;
			const room = clamp(dAt(p.x, p.y) - M - 20, 0, 70) * clamp(c[i] / 300) * clamp((total0 - c[i]) / 300);
			const m = room * 0.35 * Math.sin(c[i] / 300 + 0.7);
			return { x: p.x - ((b.y - a.y) / tl) * m, y: p.y + ((b.x - a.x) / tl) * m };
		});
		relax(10, M);

		// no loops: on a few straight sideways sweeps with room, the line does a small squiggle
		const MARKS = [{ len: 180, amp: 8, f: (u) => Math.sin(u * TAU * 3) * Math.sin(Math.PI * u) ** 1.5 }]; // small squiggle
		c = cum(P);
		const cand = [];
		for (let i = 0; i < P.length; i += 4) {
			let ia = i, ib = i; while (ia > 0 && c[i] - c[ia] < 110) ia--; while (ib < P.length - 1 && c[ib] - c[i] < 110) ib++;
			if (ia === 0 || ib === P.length - 1) continue;
			const a = P[ia], b = P[ib], ch = Math.hypot(b.x - a.x, b.y - a.y);
			if (ch < (c[ib] - c[ia]) * 0.94 || Math.abs(b.y - a.y) / ch > 0.35) continue; // only on straight sideways sweeps
			cand.push({ i, y: P[i].y, room: dAt(P[i].x, P[i].y) });
		}
		const marks = [];
		cand.sort((p, q) => q.room - p.room).forEach(({ i, y, room }) => {
			if (marks.length >= 3 || y < H * 0.35 || y > end.y - 200 || marks.some((m) => Math.abs(m.y - y) < H * 0.75)) return;
			const mk = MARKS[0];
			if (room < mk.amp + M + 8) return;
			let ia = i, ib = i; while (ia > 0 && c[i] - c[ia] < mk.len / 2) ia--; while (ib < P.length - 1 && c[ib] - c[i] < mk.len / 2) ib++;
			const a = P[ia], b = P[ib], ch = Math.hypot(b.x - a.x, b.y - a.y) || 1, N = { x: -(b.y - a.y) / ch, y: (b.x - a.x) / ch };
			const sg = dAt(P[i].x + N.x * mk.amp, P[i].y + N.y * mk.amp) >= dAt(P[i].x - N.x * mk.amp, P[i].y - N.y * mk.amp) ? 1 : -1;
			marks.push({ ia, ib, y, f: mk.f, amp: mk.amp * sg, N });
		});
		marks.forEach(({ ia, ib, f, amp, N }) => { for (let j = ia; j <= ib; j++) { const u = (c[j] - c[ia]) / (c[ib] - c[ia]), m = amp * f(u); P[j] = { x: P[j].x + N.x * m, y: P[j].y + N.y * m }; } });

		P = resample(P, 5);
		// last pass: round off any corner that is still sharp (tiny moves, so it stays clear of the text)
		for (let it = 0; it < 40; it++) {
			let bent = 0;
			for (let i = 3; i < P.length - 3; i++) {
				const a = P[i - 3], p = P[i], b = P[i + 3];
				const ux = p.x - a.x, uy = p.y - a.y, vx = b.x - p.x, vy = b.y - p.y;
				const cos = (ux * vx + uy * vy) / ((Math.hypot(ux, uy) * Math.hypot(vx, vy)) || 1);
				if (cos > 0.93) continue; // gentler than ~20° over 30px: fine
				bent++;
				for (let j = i - 2; j <= i + 2; j++) P[j] = { x: P[j].x + ((P[j - 1].x + P[j + 1].x) / 2 - P[j].x) * 0.5, y: P[j].y + ((P[j - 1].y + P[j + 1].y) / 2 - P[j].y) * 0.5 };
			}
			if (!bent) break;
		}
		P = resample(P, 5);
		const S = cum(P), nx = [], ny = [], run = [];
		P.forEach((p, i) => {
			const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], tl = Math.hypot(b.x - a.x, b.y - a.y) || 1;
			nx.push(-(b.y - a.y) / tl); ny.push((b.x - a.x) / tl); run.push(Math.max(run[i - 1] ?? -Infinity, p.y));
		});
		const total = S.at(-1), maxOff = Math.max(0, docH - H), anchorY = H * 0.6;
		// colour changes: where the line first gets past each section's top
		const B = secs.slice(1).map((s, k) => { let i = run.findIndex((v) => v >= s.el.offsetTop); if (i < 0) i = P.length - 1; return { k, s: S[i], o: P[i], top: s.el.offsetTop, from: secs[k].theme, to: s.theme }; });
		// scroll ↔ line: one steady pace; the wheel distance is scaled so the whole page stays a normal length
		const K = clamp(total / ((maxOff || 1) * 1.35), 1, 1.6), S0 = Math.min(LEAD, total);
		const tailLen = Math.max(0, maxOff - (run.at(-1) - anchorY));
		L = { P, S, nx, ny, run, total, Dp: P.map((p) => dAt(p.x, p.y)), M, end: P.at(-1), B, K, S0, maxOff, tailLen, anchorY };
		document.body.style.height = `${Math.ceil((total - S0) / K + tailLen + H)}px`;
		items = [...app.querySelectorAll(".it")].map((el) => ({ el, top: el.getBoundingClientRect().top + sy - lift(el) })).sort((p, q) => p.top - q.top);
		headS = Math.min(headS, total);
	};

	const idxAt = (s) => { let lo = 0, hi = L.S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; L.S[m] <= s ? (lo = m) : (hi = m - 1); } return lo; };
	const stroke = (pts) => {
		if (pts.length < 2) return;
		g.beginPath(); g.moveTo(pts[0].x, pts[0].y);
		for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
		g.lineTo(pts.at(-1).x, pts.at(-1).y); g.stroke();
	};
	const hex = (x, y, r) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k * TAU) / 6; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } g.closePath(); };

	const frame = (now) => {
		requestAnimationFrame(frame);
		if (!L || !secs.length) return;
		const t = now / 1000;
		// the pen: scroll sets where it should be, it gets there at a steady pace (never a jump)
		const goal = now < hold ? 0 : Math.min(L.total, L.S0 + scrollY * L.K);
		const d = goal - headS, cap = Math.max(MAXSTEP, Math.abs(d) * 0.05), step = clamp(d * 0.12, -cap, cap); // big jumps (scrollbar, End key) still catch up in about a second
		headS = Math.abs(d) < 0.5 ? goal : headS + step;
		vel += (step - vel) * 0.2;
		tail += (Math.max(0, scrollY - (L.total - L.S0) / L.K) - tail) * 0.12;
		const h = idxAt(headS), done = headS >= L.total - 1;
		// the content only moves when the line goes further down than it has been
		offset = clamp(L.run[h] - L.anchorY + tail, 0, L.maxOff);
		app.style.transform = `translate3d(0, ${(-offset).toFixed(1)}px, 0)`;
		// the big logo leaves the hero a little ahead of the page and lands on the header mark, then hands over to it
		if (fly) {
			const p = clamp(offset / Math.max(1, fly.y - fly.hy)), e = 1 - (1 - p) ** 2;
			fly.el.style.transform = `translate(${((fly.hx - fly.x) * e).toFixed(1)}px, ${((fly.hy - fly.y) * e + offset).toFixed(1)}px) scale(${(1 + (fly.hw / fly.w - 1) * e).toFixed(4)})`;
			document.body.classList.toggle("docked", p >= 1);
		}

		// the section being entered, and how far its colour has spread (1 = whole screen)
		let b = null; for (const x of L.B) if (headS > x.s - 260) b = x;
		const q = b && !done ? clamp((headS - (b.s - 260)) / 600) : 1;
		const reach = done ? Infinity : L.run[h] + 40; let lag = 0;
		for (const it of items) {
			if (it.top > reach || (q < 1 && it.top >= b.top - 10)) break; // a section's content waits for its colour to fill the screen
			if (it.el.classList.contains("on")) continue;
			it.el.style.transitionDelay = `${lag++ * 70}ms, ${lag * 70}ms, 0s, 0s, 0s, 0s`;
			it.el.classList.add("on");
			it.el.querySelectorAll(".lab").forEach(scramble); if (it.el.matches(".lab")) scramble(it.el);
		}

		// colour: spreads from the point where the line crossed into the section, paced by the line itself, until it
		// fills the whole screen; halfway, the sections it passes over take the new colours so their text stays readable
		let T0 = THEMES[secs[0].theme], T1 = T0, R = 0, o = { x: 0, y: 0 }, theme = secs[0].theme;
		if (b) {
			T0 = THEMES[b.from]; T1 = THEMES[b.to];
			theme = q > 0.45 ? b.to : b.from;
			o = { x: b.o.x, y: b.o.y - offset }; R = Math.hypot(Math.max(o.x, W - o.x), Math.max(o.y, H - o.y)) * q ** 1.2;
		}
		bg0.style.background = T0.bg; bg1.style.background = T1.bg;
		bg1.style.clipPath = `circle(${R.toFixed(1)}px at ${o.x.toFixed(1)}px ${o.y.toFixed(1)}px)`;
		secs.forEach((s, j) => { const want = b && j <= b.k ? theme : s.theme; if (s.el.dataset.theme !== want) s.el.dataset.theme = want; });
		$(".chrome").dataset.theme = theme;
		lineCol = THEMES[theme].ln;

		const top = offset - 80, bot = offset + H + 80, burst = 3 + Math.min(16, Math.abs(vel) * 0.5);
		const runs = [], ahead = []; let cur = null, kind = 0;
		for (let j = 0; j < L.P.length; j++) {
			const p = L.P[j];
			if (p.y < top || p.y > bot) { cur = null; continue; }
			const s = L.S[j], k = s <= headS ? 1 : 2;
			if (k !== kind) { cur = null; kind = k; }
			if (!cur) (k === 1 ? runs : ahead).push((cur = []));
			if (k === 1) {
				const A = 0.8 + Math.exp(-(headS - s) / 220) * burst, a = Math.min(A, Math.max(0, L.Dp[j] - L.M * 0.5));
				const w = a * (0.75 * Math.sin(s / 40 - t * 3) + 0.25 * Math.sin(s / 17 + t * 4.4));
				cur.push({ x: p.x + L.nx[j] * w, y: p.y - offset + L.ny[j] * w });
			} else if (j % 2 === 0) cur.push({ x: p.x, y: p.y - offset });
		}
		shown = runs.at(-1) || [];
		const hp = { x: L.P[h].x, y: L.P[h].y - offset }; head = { x: clamp(hp.x, 0, W), y: clamp(hp.y, 0, H) };
		const ep = { x: L.end.x, y: L.end.y - offset };
		const paint = (col) => {
			g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = col;
			g.globalAlpha = 0.3; g.lineWidth = 1.4; g.setLineDash([1, 8]); ahead.forEach(stroke); g.setLineDash([]); g.globalAlpha = 1;
			g.lineWidth = 2.4; runs.forEach(stroke);
			if (!done) { g.beginPath(); g.arc(hp.x, hp.y, 4.5, 0, TAU); g.fill(); g.globalAlpha = 0.35; g.lineWidth = 1; g.beginPath(); g.arc(hp.x, hp.y, 10 + 5 * Math.sin(t * 4), 0, TAU); g.stroke(); g.globalAlpha = 1; }
			hex(ep.x, ep.y, 8); g.lineWidth = 2; done ? g.fill() : g.stroke();
		};
		g.clearRect(0, 0, W, H);
		paint(T0.ln);
		if (R > 0) { g.save(); g.beginPath(); g.arc(o.x, o.y, R, 0, TAU); g.clip(); g.clearRect(0, 0, W, H); paint(T1.ln); g.restore(); }
	};


	// ── Sent: the page's line keeps drawing, on to where the form was, and draws an envelope there; then its
	// tail shortens up to the envelope, which glides away ──
	const post = $("#post"), pg = post.getContext("2d");
	const spread = (P, n) => { const c = cum(P), out = []; for (let k = 0; k <= n; k++) out.push(at(P, c, (k / n) * c.at(-1))); return out; };
	// the envelope as one stroke: from the top-left corner along the top, round the outline, then the flap
	const envPath = (w, h) => {
		const r = 10, L = -w / 2, R = w / 2, T = -h / 2, B = h / 2, P = [];
		const corner = (x, y, a0, a1) => { for (let k = 0; k <= 6; k++) { const a = a0 + ((a1 - a0) * k) / 6; P.push({ x: x + r * Math.cos(a), y: y + r * Math.sin(a) }); } };
		P.push({ x: L + r, y: T });
		corner(R - r, T + r, -Math.PI / 2, 0); corner(R - r, B - r, 0, Math.PI / 2);
		corner(L + r, B - r, Math.PI / 2, Math.PI); corner(L + r, T + r, Math.PI, Math.PI * 1.5);
		P.push({ x: L + 6, y: T + 6 }, { x: 0, y: h * 0.12 }, { x: R - 6, y: T + 6 });
		return spread(P, 140);
	};
	const send = async (form) => {
		if (form.classList.contains("sending")) return;
		const r = devicePixelRatio || 1; post.width = W * r; post.height = H * r; pg.setTransform(r, 0, 0, r, 0, 0);
		const sec = form.closest(".s"), card = getComputedStyle(sec).getPropertyValue("--card").trim() || "#18222f", ln = lineCol;
		const f = form.getBoundingClientRect(), ew = 168, eh = 108, cx = f.left + f.width / 2, cy = Math.min(H * 0.55, f.top + f.height / 2);
		const env = envPath(ew, eh), envAbs = env.map((e) => ({ x: cx + e.x, y: cy + e.y }));
		// drawn like the page's line, so the hand-over is invisible
		const curve = (pts) => {
			if (pts.length < 2) return;
			pg.beginPath(); pg.moveTo(pts[0].x, pts[0].y);
			for (let i = 1; i < pts.length - 1; i++) pg.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
			pg.lineTo(pts.at(-1).x, pts.at(-1).y); pg.stroke();
		};
		const envelope = (x, y, rot, sc, fill, seal) => {
			pg.save(); pg.translate(x, y); pg.rotate(rot); pg.scale(sc, sc);
			if (fill > 0) { pg.globalAlpha = fill; pg.beginPath(); pg.roundRect(-ew / 2, -eh / 2, ew, eh, 10); pg.fillStyle = card; pg.fill(); pg.globalAlpha = 1; }
			curve(env);
			if (seal > 0) { pg.fillStyle = ln; pg.beginPath(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k * TAU) / 6, rr = 11 * seal; pg.lineTo(rr * Math.cos(a), eh * 0.12 + rr * Math.sin(a)); } pg.closePath(); pg.fill(); }
			pg.restore();
		};
		pg.strokeStyle = pg.fillStyle = ln; pg.lineWidth = 2.4; pg.lineCap = pg.lineJoin = "round";
		form.classList.add("sending");

		// the whole stroke: the line as it is on screen, a smooth run from its tip to the envelope's corner, the envelope
		const line = shown.length > 1 ? shown.slice() : [{ x: -20, y: cy + 120 }, { x: 0, y: cy + 120 }];
		const tip = line.at(-1), back = line[Math.max(0, line.length - 6)], tl = Math.hypot(tip.x - back.x, tip.y - back.y) || 1;
		const e0 = envAbs[0], reach = Math.max(120, Math.hypot(e0.x - tip.x, e0.y - tip.y) * 0.45);
		const c1 = { x: tip.x + ((tip.x - back.x) / tl) * reach, y: tip.y + ((tip.y - back.y) / tl) * reach }, c2 = { x: e0.x - reach, y: e0.y };
		const link = []; for (let k = 1; k < 40; k++) { const u = k / 40, v = 1 - u; link.push({ x: v ** 3 * tip.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u ** 3 * e0.x, y: v ** 3 * tip.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u ** 3 * e0.y }); }
		const Q = line.concat(link, envAbs), qc = cum(Q), total = qc.at(-1), s0 = cum(line).at(-1), sEnv = qc[line.length + link.length];
		cv.style.opacity = 0; // the page's line fades out under this copy of it

		// 1 · the pen carries on from its tip at a steady, hand-drawn pace and draws the envelope
		const dot = (q) => { pg.beginPath(); pg.arc(q.x, q.y, 4.5, 0, TAU); pg.fill(); };
		await tween(clamp((total - s0) / 1.1, 1100, 2400), (p) => {
			const sh = s0 + (total - s0) * (0.6 * p + 0.4 * ease.io(p)); // mostly steady, softened at both ends
			pg.clearRect(0, 0, W, H); curve(slice(Q, qc, 0, sh)); if (p < 1) dot(at(Q, qc, sh));
		});
		// 2 · the tail shortens, from its far end up to the envelope
		await tween(clamp(sEnv / 1.6, 700, 1400), (p) => { pg.clearRect(0, 0, W, H); curve(slice(Q, qc, sEnv * ease.io(p), total)); });
		// 3 · it fills in and the hexagon seals it
		await tween(420, (p) => { pg.clearRect(0, 0, W, H); envelope(cx, cy, 0, 1, ease.out(Math.min(1, p * 1.6)), ease.out(clamp((p - 0.35) / 0.65))); });
		// 4 · it glides away in one smooth arc, picking up speed, tilting a little and getting smaller
		const end = { x: W + ew, y: cy - H * 0.45 }, mid = { x: cx + (end.x - cx) * 0.55, y: cy };
		await tween(1000, (p) => {
			const u = ease.in(p), v = 1 - u, x = v * v * cx + 2 * v * u * mid.x + u * u * end.x, y = v * v * cy + 2 * v * u * mid.y + u * u * end.y;
			pg.clearRect(0, 0, W, H); envelope(x, y, -0.22 * u, 1 - 0.25 * u, 1, 1);
		});
		pg.clearRect(0, 0, W, H);
		// 5 · thank you; the page's line fades back once the check mark is drawn
		form.classList.remove("sending"); form.classList.add("sent"); requestAnimationFrame(() => form.querySelector(".done").focus({ preventScroll: true }));
		setTimeout(() => (cv.style.opacity = 1), 1300);
	};


	// ── Contact form → POST /api/contact (api/contact.js; locally the same handler via scripts/dev.mjs). The server
	// checks the honeypot, the Turnstile token (when TURNSTILE_SECRET_KEY is set) and sends the emails. ──
	const MAIL = "me@nicolaspisar.com";
	let tsWidget = null, tsToken = "", tsReady = false, tsWant = null;
	const contact = (form) => {
		const btn = form.querySelector("button[type=submit]"), status = form.querySelector("[data-status]");
		const say = (msg, kind = "") => { status.textContent = msg; status.dataset.kind = kind; status.hidden = !msg; };
		// ?besoin=site ticks the matching choice
		const need = new URLSearchParams(location.search).get("besoin");
		const pick = need && form.querySelector(`input[name=t][value="${CSS.escape(need)}"]`);
		if (pick) pick.checked = true;
		// Turnstile: invisible for most visitors, a checkbox only when Cloudflare is unsure. Unbuilt pages (dev) still
		// carry the placeholder → Cloudflare's always-pass test key.
		const key = form.dataset.sitekey.startsWith("__") ? "1x00000000000000000000AA" : form.dataset.sitekey;
		tsToken = ""; tsWidget = null;
		const render = () => {
			if (!form.isConnected) return; // the visitor has left the page meanwhile
			tsWidget = window.turnstile.render("#turnstile", {
				sitekey: key, language: "fr", theme: "dark", appearance: "interaction-only",
				callback: (t) => (tsToken = t), "expired-callback": () => (tsToken = ""), "error-callback": () => (tsToken = ""),
			});
		};
		if (tsReady) render();
		else if (!(tsWant = render, document.getElementById("ts-api"))) {
			window.npTurnstileReady = () => { tsReady = true; tsWant?.(); };
			document.head.append(Object.assign(document.createElement("script"), { id: "ts-api", src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=npTurnstileReady", async: true }));
		}
		// the token usually arrives within a second; give it a little time if the visitor is quick
		const waitToken = async () => { for (let i = 0; !tsToken && tsWidget !== null && i < 30; i++) await new Promise((r) => setTimeout(r, 100)); return tsToken; };

		form.addEventListener("submit", async (e) => {
			e.preventDefault();
			if (form.classList.contains("sending") || form.classList.contains("sent")) return;
			if (!form.checkValidity()) { form.reportValidity(); return; }
			const f = new FormData(form), org = String(f.get("organization") || "").trim();
			const body = {
				name: f.get("name"), email: f.get("email"),
				topic: form.querySelector("input[name=t]:checked + span")?.textContent || "",
				message: (org ? `Entreprise / association : ${org}\n\n` : "") + f.get("message"),
				website: f.get("website"), lang: "fr", token: await waitToken(),
			};
			btn.disabled = true;
			say("Envoi en cours…");
			try {
				const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
				if (res.ok) {
					say("");
					if (NP_REDUCE) { form.classList.add("sent"); requestAnimationFrame(() => form.querySelector(".done").focus({ preventScroll: true })); } else await send(form);
					return;
				}
				say(res.status === 403
					? `La vérification anti-robot n'a pas abouti. Réessayez dans un instant, ou écrivez-moi à ${MAIL}.`
					: res.status === 400
						? "Il manque quelque chose : vérifiez votre nom, votre e-mail et votre message."
						: `Le message n'est pas parti. Réessayez, ou écrivez-moi directement à ${MAIL}.`, "error");
			} catch {
				say(`Pas de connexion au serveur. Réessayez, ou écrivez-moi directement à ${MAIL}.`, "error");
			} finally {
				btn.disabled = false;
				tsToken = ""; // tokens are single-use
				if (tsWidget !== null) window.turnstile?.reset(tsWidget);
			}
		});
	};

	// ── Screenshot lightbox: a native <dialog> (focus trap, Esc to close), arrows / keys / swipe between screens ──
	const lightbox = (box) => {
		const shots = [...app.querySelectorAll(".gallery a[data-i]")].sort((a, b) => a.dataset.i - b.dataset.i)
			.map((a) => ({ src: a.getAttribute("href"), t: a.querySelector("img").alt, d: a.dataset.d }));
		const img = box.querySelector("img"), title = box.querySelector("h2"), desc = box.querySelector("figcaption p"), count = box.querySelector(".lb-count"), fig = box.querySelector("figure");
		let cur = 0, swiped = false, x0 = null;
		// dir: 1 = next (slides in from the right), -1 = previous, 0 = opening
		const show = (i, dir = 0) => {
			cur = (i + shots.length) % shots.length;
			const s = shots[cur];
			img.src = s.src; img.alt = s.t; title.textContent = s.t; desc.textContent = s.d;
			count.textContent = `${cur + 1} / ${shots.length}`;
			fig.style.transform = "";
			fig.animate([{ opacity: 0, transform: dir ? `translateX(${dir * 60}px)` : "scale(.98)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: "cubic-bezier(.2, .9, .3, 1)" });
		};
		box.classList.toggle("single", shots.length < 2);
		app.querySelector(".gallery").addEventListener("click", (e) => {
			const a = e.target.closest("a[data-i]");
			if (!a) return;
			e.preventDefault(); show(+a.dataset.i); box.showModal();
		});
		box.querySelector(".lb-prev").onclick = () => show(cur - 1, -1);
		box.querySelector(".lb-next").onclick = () => show(cur + 1, 1);
		box.querySelector(".lb-close").onclick = () => box.close();
		box.addEventListener("click", (e) => { if (e.target === box && !swiped) box.close(); swiped = false; }); // the backdrop
		box.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") show(cur - 1, -1); if (e.key === "ArrowRight") show(cur + 1, 1); });
		// swipe (touch or mouse drag): the screen follows the finger, then the next one slides in
		box.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; x0 = e.clientX; swiped = false; });
		box.addEventListener("pointermove", (e) => {
			if (x0 === null || box.classList.contains("single")) return;
			const dx = e.clientX - x0;
			if (Math.abs(dx) > 6) swiped = true;
			fig.style.transform = `translateX(${dx}px)`; fig.style.opacity = 1 - Math.min(Math.abs(dx) / 600, 0.4);
		});
		const release = (e) => {
			if (x0 === null) return;
			const dx = e.clientX - x0; x0 = null;
			fig.style.opacity = "";
			if (Math.abs(dx) > 50 && !box.classList.contains("single")) show(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
			else { fig.animate([{ transform: fig.style.transform || "none" }, { transform: "none" }], { duration: 220, easing: "ease-out" }); fig.style.transform = ""; }
		};
		box.addEventListener("pointerup", release);
		box.addEventListener("pointercancel", release);
	};

	// ── Portfolio filters: the cards of other kinds leave the grid, and the line finds its new way (ResizeObserver) ──
	const filtering = (filters) => {
		const cards = [...app.querySelectorAll(".cards.all > .card")];
		filters.addEventListener("click", (e) => {
			const b = e.target.closest("button");
			if (!b || b.getAttribute("aria-pressed") === "true") return;
			filters.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
			cards.forEach((c) => { c.hidden = !!b.dataset.cat && c.dataset.cat !== b.dataset.cat; c.classList.add("on"); });
			wide(cards.filter((c) => !c.hidden));
		});
	};

	let ro, rt;
	NP.boot({
		mount() {
			vel = 0; L = null; headS = 0; tail = 0; offset = 0; app.style.transform = "";
			secs = NP.sections().map((el, i) => ({ el, i, theme: el.dataset.theme }));
			fly = null; document.body.classList.remove("docked");
			secs[0].el.querySelectorAll(".kick, .lab").forEach(scramble);
			app.querySelectorAll("img[loading]").forEach((i) => (i.loading = "eager"));
			// first visit: the logo draws, then the pen leaves it; after a page change the first stretch is already there
			// with the paint transition the new line draws itself in while the paint spreads
			const build = (snap) => { route(); if (snap) headS = L.S0; };
			if (firstPage) { firstPage = false; hold = performance.now() + 1100; document.fonts.ready.then(() => requestAnimationFrame(() => build(false))); }
			else if (VT) { hold = performance.now() + 250; build(false); }
			else build(true);
			const form = app.querySelector("#contact-form");
			if (form) contact(form);
			const box = app.querySelector(".lightbox");
			if (box) lightbox(box);
			const filters = app.querySelector(".filters");
			if (filters) filtering(filters);
			// client strip: a second copy of the list makes the loop seamless (hidden from screen readers)
			app.querySelectorAll(".marquee ul").forEach((ul) => { const copy = ul.cloneNode(true); copy.setAttribute("aria-hidden", "true"); copy.querySelectorAll("a").forEach((a) => (a.tabIndex = -1)); ul.after(copy); });
			ro?.disconnect(); ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => L && route(), 200); }); ro.observe(app);
		},
		// the paint spills from the tip of the line: three blobs, the next two leaning towards the middle
		leaving() {
			const sx = head.x < W / 2 ? 1 : -1, sy = head.y < H / 2 ? 1 : -1, r = document.documentElement.style;
			r.setProperty("--o1", `${head.x}px ${head.y}px`);
			r.setProperty("--o2", `${head.x + sx * W * 0.34}px ${head.y}px`);
			r.setProperty("--o3", `${head.x}px ${head.y + sy * H * 0.4}px`);
		},
	});
	requestAnimationFrame(frame);
})();
