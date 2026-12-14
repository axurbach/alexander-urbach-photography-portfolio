const gallery = document.querySelector(".re-gallery");
const slides = Array.from(gallery.querySelectorAll(".re-slide"));
const status = gallery.querySelector('[role="status"]');
const slideInfoTitle = document.querySelector(".re-sidebar-slide-title");
const slideInfoDescription = document.querySelector(
	".re-sidebar-slide-description",
);
const slideNavigationButtons = Array.from(
	document.querySelectorAll(".re-sidebar-slide-navigation button"),
);
const comparisons = Array.from(
	gallery.querySelectorAll(".re-compare"),
);
const comparisonIntroDuration = 1600;
const scrollLayoutQuery = window.matchMedia("(max-width: 1024px)");
const comparisonFrames = new Map();
let activeSlide = 0;
let isFirstPageLoad = Boolean(slides[0].querySelector(".re-compare"));

// "||" in a data-description starts a new paragraph.
function formatDescription(text) {
	return text
		.split("||")
		.map((part) => part.trim())
		.join("\n\n");
}

function updateSlideInfo(slide) {
	slideInfoTitle.textContent = slide.dataset.title;
	slideInfoDescription.textContent = formatDescription(
		slide.dataset.description,
	);
}

function updateComparisonLabels(comparison) {
	const position = Number(
		comparison.querySelector(".re-compare-range").value,
	);
	const dividerX =
		comparison.getBoundingClientRect().left +
		(comparison.clientWidth * position) / 100;
	const beforeLabel = comparison.querySelector(
		".re-compare-label-before",
	);
	const afterLabel = comparison.querySelector(
		".re-compare-label-after",
	);
	beforeLabel.classList.toggle(
		"is-hidden",
		dividerX < beforeLabel.getBoundingClientRect().right,
	);
	afterLabel.classList.toggle(
		"is-hidden",
		dividerX > afterLabel.getBoundingClientRect().left,
	);
}

function updateComparison(comparison) {
	const comparisonRange = comparison.querySelector(".re-compare-range");
	const position = Number(comparisonRange.value);
	comparison.style.setProperty("--re-position", `${position}%`);
	const edgeDistance = Math.min(position, 100 - position);
	comparison.style.setProperty(
		"--re-divider-opacity",
		String(Math.min(edgeDistance / 5, 1)),
	);
	updateComparisonLabels(comparison);
	comparisonRange.setAttribute(
		"aria-valuetext",
		`${position}% before, ${100 - position}% after`,
	);
}

function stopComparison(comparison) {
	window.cancelAnimationFrame(comparisonFrames.get(comparison));
	comparison.classList.remove("is-intro-moving");
}

function stopComparisonIntro() {
	comparisons.forEach(stopComparison);
}

function animateComparison(comparison, from, to) {
	stopComparison(comparison);
	const comparisonRange = comparison.querySelector(".re-compare-range");
	const beforeLabel = comparison.querySelector(".re-compare-label-before");
	const afterLabel = comparison.querySelector(".re-compare-label-after");
	// Measure once so frames only write styles and never force layout.
	const bounds = comparison.getBoundingClientRect();
	const width = bounds.width;
	const beforeLabelRight = beforeLabel.getBoundingClientRect().right - bounds.left;
	const afterLabelLeft = afterLabel.getBoundingClientRect().left - bounds.left;
	const setPosition = (position) => {
		const dividerX = (width * position) / 100;
		comparison.style.setProperty("--re-position", `${position}%`);
		comparison.style.setProperty(
			"--re-divider-opacity",
			String(Math.min(Math.min(position, 100 - position) / 5, 1)),
		);
		beforeLabel.classList.toggle("is-hidden", dividerX < beforeLabelRight);
		afterLabel.classList.toggle("is-hidden", dividerX > afterLabelLeft);
	};
	comparison.classList.add("is-intro-moving");
	comparisonRange.value = String(from);
	setPosition(from);
	let startTime;
	const step = (now) => {
		startTime ??= now;
		const progress = Math.min((now - startTime) / comparisonIntroDuration, 1);
		const eased = (1 - Math.cos(Math.PI * progress)) / 2;
		setPosition(from + (to - from) * eased);
		if (progress < 1) {
			comparisonFrames.set(comparison, window.requestAnimationFrame(step));
		} else {
			comparison.classList.remove("is-intro-moving");
			comparisonRange.value = String(to);
			updateComparison(comparison);
		}
	};
	comparisonFrames.set(comparison, window.requestAnimationFrame(step));
}

// In the stacked mobile layout every slide is on the page at once.
function syncSlideAvailability() {
	const isStacked = scrollLayoutQuery.matches;
	slides.forEach((slide, slideIndex) => {
		const isAvailable = isStacked || slideIndex === activeSlide;
		slide.setAttribute("aria-hidden", String(!isAvailable));
		slide.toggleAttribute("inert", !isAvailable);
	});
}

function showSlide(index) {
	stopComparisonIntro();
	activeSlide = (index + slides.length) % slides.length;
	updateSlideInfo(slides[activeSlide]);
	slides.forEach((slide, slideIndex) => {
		const isActive = slideIndex === activeSlide;
		slide.classList.toggle("is-active", isActive);
		if (isActive) {
			slideNavigationButtons[slideIndex].setAttribute(
				"aria-current",
				"true",
			);
		} else {
			slideNavigationButtons[slideIndex].removeAttribute("aria-current");
		}
	});
	syncSlideAvailability();
	status.textContent = `Slide ${activeSlide + 1} of ${slides.length}`;

	const comparison = slides[activeSlide].querySelector(".re-compare");
	if (comparison && !scrollLayoutQuery.matches) {
		playComparison(comparison);
	}
}

// Page load starts at 100%; every other time starts at 50%. Always ends at 0%.
function playComparison(comparison) {
	const startPosition = isFirstPageLoad ? 100 : 50;
	isFirstPageLoad = false;
	animateComparison(comparison, startPosition, 0);
}

slides.forEach((slide) => {
	const caption = document.createElement("div");
	caption.className = "re-slide-caption";
	const title = document.createElement("h2");
	title.textContent = slide.dataset.title;
	const description = document.createElement("p");
	description.textContent = formatDescription(slide.dataset.description);
	caption.append(title, description);
	slide.after(caption);
});

// Stacked mobile layout: each before/after plays whenever it scrolls into view.
const comparisonObserver = new IntersectionObserver(
	(entries) => {
		if (!scrollLayoutQuery.matches) return;
		entries.forEach((entry) => {
			if (entry.isIntersecting) playComparison(entry.target);
		});
	},
	{ threshold: 0.6 },
);
comparisons.forEach((comparison) => comparisonObserver.observe(comparison));
scrollLayoutQuery.addEventListener("change", syncSlideAvailability);

showSlide(0);

gallery
	.querySelector(".re-gallery-previous")
	.addEventListener("click", () => showSlide(activeSlide - 1));
gallery
	.querySelector(".re-gallery-next")
	.addEventListener("click", () => showSlide(activeSlide + 1));

slideNavigationButtons.forEach((button, index) => {
	button.addEventListener("click", () => showSlide(index));
});

comparisons.forEach((comparison) => {
	updateComparison(comparison);
	const comparisonRange = comparison.querySelector(".re-compare-range");
	const comparisonHandle = comparison.querySelector(
		".re-compare-handle",
	);
	comparisonRange.addEventListener("input", () => {
		stopComparison(comparison);
		updateComparison(comparison);
	});
	const updateFromHandlePointer = (event) => {
		const bounds = comparison.getBoundingClientRect();
		const position = Math.max(
			0,
			Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100),
		);
		comparisonRange.value = String(position);
		comparisonRange.dispatchEvent(new Event("input", { bubbles: true }));
	};
	comparisonHandle.addEventListener("pointerdown", (event) => {
		event.preventDefault();
		comparisonHandle.setPointerCapture(event.pointerId);
		updateFromHandlePointer(event);
	});
	comparisonHandle.addEventListener("pointermove", (event) => {
		if (comparisonHandle.hasPointerCapture(event.pointerId)) {
			updateFromHandlePointer(event);
		}
	});
});

const page = document.querySelector(".re-page");
const menuToggle = document.querySelector(".re-menu-toggle");
const menuPanel = document.getElementById("re-menu");

function setMenuOpen(isOpen) {
	page.classList.toggle("is-menu-open", isOpen);
	menuToggle.setAttribute("aria-expanded", String(isOpen));
}

menuToggle.addEventListener("click", () =>
	setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true"),
);
menuPanel.addEventListener("click", (event) => {
	if (event.target.closest("a")) setMenuOpen(false);
});
document.addEventListener("click", (event) => {
	if (!menuPanel.contains(event.target) && !menuToggle.contains(event.target)) {
		setMenuOpen(false);
	}
});
document.addEventListener("keydown", (event) => {
	if (event.key === "Escape" && page.classList.contains("is-menu-open")) {
		setMenuOpen(false);
		menuToggle.focus();
	}
});
scrollLayoutQuery.addEventListener("change", (event) => {
	if (!event.matches) setMenuOpen(false);
});

const shareButton = document.querySelector(".re-sidebar-share");
const shareStatus = document.querySelector(".re-sidebar-share-status");

shareButton.addEventListener("click", async () => {
	if (navigator.share) {
		try {
			await navigator.share({
				title: document.title,
				url: window.location.href,
			});
		} catch (error) {
			if (error && error.name === "AbortError") return;
			console.error("Unable to share the real estate portfolio.", error);
			shareStatus.textContent = "Unable to share.";
		}
		return;
	}

	if (!navigator.clipboard) {
		shareStatus.textContent = "Sharing is unavailable in this browser.";
		return;
	}

	try {
		await navigator.clipboard.writeText(window.location.href);
		shareStatus.textContent = "Link copied.";
	} catch (error) {
		console.error("Unable to copy the portfolio link.", error);
		shareStatus.textContent = "Unable to copy the link.";
	}
});
