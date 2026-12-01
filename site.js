(() => {
	const $ = (s, r = document) => r.querySelector(s),
		pad = (n) => String(n).padStart(2, "0"),
		esc = (s) =>
			String(s).replace(
				/[&<>"]/g,
				(c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
			);
	const bg = $(".bg"),
		pn = $("#menu");
	if (bg) {
		pn.inert = true;
		const t = (o) => {
			bg.setAttribute("aria-expanded", o);
			pn.classList.toggle("open", o);
			pn.inert = !o;
			document.body.style.overflow = o ? "hidden" : "";
		};
		bg.onclick = () => t(bg.getAttribute("aria-expanded") !== "true");
		addEventListener("keydown", (e) => {
			if (e.key === "Escape") t(false);
		});
		matchMedia("(min-width:501px)").onchange = () => t(false);
	}
	const G = $("#gallery"),
		C = window.COLLECTIONS || [];
	if (!G) return;
	const artistNames = (c) =>
		Array.isArray(c.artists) && c.artists.length ? c.artists : [c.artist],
		src = (c, i) => `${c.folder}/${pad(i + 1)}.${c.ext || "jpg"}`,
		alt = (c, i) =>
			`${artistNames(c).join(" + ")}${c.venue ? " at " + c.venue : ""}, ${c.year}, photo ${pad(i + 1)}`,
		artistHeadings = (c, i) =>
			artistNames(c)
				.map(
					(artist, j) =>
						`<h2 class="a" id="${j === 0 ? `h${i}` : `h${i}-${j}`}">${esc(artist)}</h2>`,
				)
				.join("");
	function creditHeader(c) {
		if (!c.credit) return "";
		const text = esc(c.credit);
		if (!c.creditLink) return `<span class="cr">${text}</span>`;
		const prefixMatch = text.match(/^for\s+(?=\S)/i);
		const prefix = prefixMatch ? prefixMatch[0] : "";
		const linkText = text.slice(prefix.length);
		return `<span class="cr">${prefix}<a class="external-link" href="${esc(c.creditLink)}" target="_blank" rel="noopener noreferrer" aria-label="${linkText} (opens in a new tab)">${linkText}<span class="external-arrow" aria-hidden="true">↗</span></a></span>`;
	}
	function descriptionText(c) {
		const text = String(c.desc);
		if (!c.descLink) return esc(text);
		const match = /\bInstagram Post\b/i.exec(text);
		if (!match) {
			console.warn(`descLink for "${c.folder}" requires the phrase "Instagram Post" in desc.`);
			return esc(text);
		}
		const start = match.index;
		const link = `<a class="external-link" href="${esc(c.descLink)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(match[0])} (opens in a new tab)">${esc(match[0])}<span class="external-arrow" aria-hidden="true">↗</span></a>`;
		return `${esc(text.slice(0, start))}${link}${esc(text.slice(start + match[0].length))}`;
	}
	G.innerHTML = C.map(
		(c, i) =>
			`<section class="col" aria-labelledby="h${i}"><div class="ch"><span class="y">${esc(c.year)}</span>${artistHeadings(c, i)}<span class="v">${esc(c.venue)}</span>${creditHeader(c)}${c.desc ? `<button class="dt" aria-expanded="false" aria-controls="d${i}">Desc +</button>` : ""}<span class="ct n" aria-label="${c.count} images">${pad(c.count)}</span></div>${c.desc ? `<div class="dd" id="d${i}"><div inert><p>${descriptionText(c)}</p></div></div>` : ""}<div class="row">${Array.from({ length: c.count }, (_, k) => `<figure><button data-c="${i}" data-i="${k}" aria-label="Open photo ${pad(k + 1)}, ${esc(alt(c, k))}"><img src="${src(c, k)}" alt="${esc(alt(c, k))}" loading="${i ? "lazy" : "eager"}" decoding="async"></button><figcaption class="n" aria-hidden="true">${pad(k + 1)}</figcaption></figure>`).join("")}</div></section>`,
	).join("");
	G.querySelectorAll("img").forEach((m) => {
		const f = () => m.classList.add("l");
		m.complete ? f() : ((m.onload = f), (m.onerror = f));
	});
	const L = $("#lb"),
		im = $("img", L),
		lm = $(".lm", L),
		ln = $(".ln", L);
	let cc = 0,
		ci = 0,
		last = null;
	function show(i, flip) {
		const c = C[cc];
		ci = (i + c.count) % c.count;
		lm.innerHTML = [c.year, ...artistNames(c), c.venue, c.credit]
			.filter(Boolean)
			.map((v) => `<span>${esc(v)}</span>`)
			.join("");
		ln.textContent = `${pad(ci + 1)}/${pad(c.count)}`;
		const n = new Image();
		n.onload = () => {
			im.src = n.src;
			im.alt = alt(c, ci);
			if (flip) {
				const a = flip.getBoundingClientRect(),
					b = im.getBoundingClientRect();
				im.animate(
					[
						{
							transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`,
						},
						{ transform: "none" },
					],
					{ duration: 500, easing: "cubic-bezier(.2,.7,.2,1)" },
				);
			} else im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
		};
		n.src = src(c, ci);
		new Image().src = src(c, (ci + 1) % c.count);
	}
	function close() {
		L.classList.remove("open");
		L.inert = true;
		document.body.style.overflow = "";
		last && last.focus({ preventScroll: true });
	}
	L.inert = true;
	G.addEventListener("click", (e) => {
		const d = e.target.closest(".dt");
		if (d) {
			const o = d.getAttribute("aria-expanded") !== "true",
				w = document.getElementById(d.getAttribute("aria-controls"));
			d.setAttribute("aria-expanded", o);
			d.textContent = o ? "Desc −" : "Desc +";
			w.classList.toggle("open", o);
			w.firstElementChild.inert = !o;
			return;
		}
		const b = e.target.closest("[data-c]");
		if (b) {
			cc = +b.dataset.c;
			last = b;
			L.inert = false;
			L.classList.add("open");
			document.body.style.overflow = "hidden";
			show(+b.dataset.i, $("img", b));
			$(".x", L).focus({ preventScroll: true });
		}
	});
	$(".x", L).onclick = close;
	$(".pv", L).onclick = () => show(ci - 1);
	$(".nx", L).onclick = () => show(ci + 1);
	$(".st", L).addEventListener("click", (e) => {
		if (e.target === e.currentTarget) close();
	});
	let sx = 0;
	L.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
	L.addEventListener("touchend", (e) => {
		const d = e.changedTouches[0].clientX - sx;
		if (Math.abs(d) > 50) show(ci + (d < 0 ? 1 : -1));
	});
	addEventListener("keydown", (e) => {
		if (!L.classList.contains("open")) return;
		if (e.key === "Escape") close();
		else if (e.key === "ArrowRight") show(ci + 1);
		else if (e.key === "ArrowLeft") show(ci - 1);
		else if (e.key === "Tab") {
			const f = [...L.querySelectorAll("button")],
				i = f.indexOf(document.activeElement);
			if (e.shiftKey && i <= 0) {
				e.preventDefault();
				f[f.length - 1].focus();
			} else if (!e.shiftKey && i === f.length - 1) {
				e.preventDefault();
				f[0].focus();
			}
		}
	});
})();
