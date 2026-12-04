// Oliver Lebaigue — site interactions

const root = document.documentElement;
root.classList.add("js");

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Fade the portrait in over its blurred placeholder once it has loaded.
const portraitFrame = document.querySelector(".portrait-frame");
const portraitImage = portraitFrame ? portraitFrame.querySelector("img") : null;

if (portraitFrame && portraitImage) {
    const revealPortrait = () => portraitFrame.classList.add("is-loaded");

    if (portraitImage.complete && portraitImage.naturalWidth > 0) {
        revealPortrait();
    } else {
        portraitImage.addEventListener("load", revealPortrait, { once: true });
        portraitImage.addEventListener("error", revealPortrait, { once: true });
    }
}

// Retire the first-load progress sweep after it has faded.
const loadBar = document.querySelector(".load-bar");

if (loadBar) {
    loadBar.addEventListener("animationend", (event) => {
        if (event.animationName === "loadBarFade") loadBar.remove();
    });
}

// Split the hero name into individually animated letters.
if (!prefersReducedMotion) {
    document.querySelectorAll('[data-split="chars"]').forEach((item) => {
        const text = item.textContent;
        item.textContent = "";

        Array.from(text).forEach((character, index) => {
            const span = document.createElement("span");
            span.className = "split-char";
            span.textContent = character === " " ? "\u00a0" : character;
            span.style.setProperty("--i", String(index));
            span.setAttribute("aria-hidden", "true");
            item.append(span);
        });
    });
}

// Reveal elements and stagger their children as they scroll into view.
const revealItems = document.querySelectorAll("[data-reveal]");
const staggerGroups = document.querySelectorAll("[data-stagger]");
const pageSections = document.querySelectorAll(".section");

staggerGroups.forEach((group) => {
    Array.from(group.children).forEach((child, index) => {
        child.style.transitionDelay = `${Math.min(index, 12) * 65}ms`;
    });
});

if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                if (entry.target.classList.contains("section")) {
                    entry.target.classList.add("is-inview");
                }
                revealObserver.unobserve(entry.target);
            });
        },
        { threshold: 0.1, rootMargin: "0px 0px -4% 0px" }
    );

    revealItems.forEach((item, index) => {
        item.style.transitionDelay = `${(index % 4) * 60}ms`;
        revealObserver.observe(item);
    });

    staggerGroups.forEach((group) => revealObserver.observe(group));
    pageSections.forEach((section) => revealObserver.observe(section));
} else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    staggerGroups.forEach((group) => group.classList.add("is-visible"));
    pageSections.forEach((section) => section.classList.add("is-inview"));
}

// Soft spotlight that follows the pointer across project cards.
const projectCards = document.querySelectorAll(".project");
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

if (canHover && !prefersReducedMotion) {
    projectCards.forEach((card) => {
        card.addEventListener("pointermove", (event) => {
            const bounds = card.getBoundingClientRect();
            card.style.setProperty("--mx", `${event.clientX - bounds.left}px`);
            card.style.setProperty("--my", `${event.clientY - bounds.top}px`);
        });

        card.addEventListener("pointerleave", () => {
            card.style.removeProperty("--mx");
            card.style.removeProperty("--my");
        });
    });
}

// Subtle 3D tilt for cards across the site.
const tiltBound = new WeakSet();

const bindTilt = (element) => {
    if (tiltBound.has(element)) return;
    tiltBound.add(element);

    const maxTilt = 3.5;

    element.addEventListener("pointerenter", () => {
        element.classList.add("is-tilting");
    });

    element.addEventListener("pointermove", (event) => {
        const bounds = element.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        element.style.setProperty("--tilt-x", `${(-y * maxTilt).toFixed(2)}deg`);
        element.style.setProperty("--tilt-y", `${(x * maxTilt).toFixed(2)}deg`);
    });

    element.addEventListener("pointerleave", () => {
        element.classList.remove("is-tilting");
        element.style.removeProperty("--tilt-x");
        element.style.removeProperty("--tilt-y");
    });
};

if (canHover && !prefersReducedMotion) {
    document.querySelectorAll("[data-tilt]").forEach(bindTilt);
}

// Magnetic buttons and a ripple on press.
if (canHover && !prefersReducedMotion) {
    document.querySelectorAll(".button, .header-cta").forEach((element) => {
        const strength = 5;

        element.addEventListener("pointermove", (event) => {
            const bounds = element.getBoundingClientRect();
            const x = (event.clientX - bounds.left) / bounds.width - 0.5;
            const y = (event.clientY - bounds.top) / bounds.height - 0.5;
            element.style.translate = `${(x * strength).toFixed(2)}px ${(y * strength).toFixed(2)}px`;
        });

        element.addEventListener("pointerleave", () => {
            element.style.translate = "";
        });
    });
}

document.querySelectorAll(".button").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
        const bounds = button.getBoundingClientRect();
        const size = Math.max(bounds.width, bounds.height);
        const ripple = document.createElement("span");
        ripple.className = "ripple";
        ripple.style.setProperty("--ripple-size", `${size}px`);
        ripple.style.left = `${event.clientX - bounds.left}px`;
        ripple.style.top = `${event.clientY - bounds.top}px`;
        button.append(ripple);
        ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
    });
});

// Slow parallax on selected elements.
const parallaxItems = Array.from(document.querySelectorAll("[data-parallax]"));

if (!prefersReducedMotion && parallaxItems.length > 0) {
    let parallaxQueued = false;

    const updateParallax = () => {
        const viewport = window.innerHeight;

        parallaxItems.forEach((element) => {
            const bounds = element.getBoundingClientRect();
            if (bounds.bottom < -120 || bounds.top > viewport + 120) return;

            const speed = Number.parseFloat(element.dataset.parallax) || 0.05;
            const offset = (bounds.top + bounds.height / 2 - viewport / 2) * -speed;
            element.style.setProperty("--parallax-y", `${offset.toFixed(1)}px`);
        });

        parallaxQueued = false;
    };

    const queueParallax = () => {
        if (parallaxQueued) return;
        parallaxQueued = true;
        requestAnimationFrame(updateParallax);
    };

    window.addEventListener("scroll", queueParallax, { passive: true });
    window.addEventListener("resize", queueParallax, { passive: true });
    updateParallax();
}

// A soft light that follows a fine pointer.
if (canHover && !prefersReducedMotion) {
    let cursorQueued = false;
    let cursorX = 0;
    let cursorY = 0;

    const updateCursor = () => {
        root.style.setProperty("--cursor-x", `${cursorX}px`);
        root.style.setProperty("--cursor-y", `${cursorY}px`);
        document.body.classList.add("has-pointer");
        cursorQueued = false;
    };

    window.addEventListener(
        "pointermove",
        (event) => {
            cursorX = event.clientX;
            cursorY = event.clientY;
            if (cursorQueued) return;
            cursorQueued = true;
            requestAnimationFrame(updateCursor);
        },
        { passive: true }
    );
}

// Tilt the portrait toward the pointer.
const portrait = document.querySelector(".hero-portrait");

if (portrait && canHover && !prefersReducedMotion) {
    const maxTilt = 7;

    portrait.addEventListener("pointermove", (event) => {
        const bounds = portrait.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        portrait.style.setProperty("--ry", `${(x * maxTilt).toFixed(2)}deg`);
        portrait.style.setProperty("--rx", `${(-y * maxTilt).toFixed(2)}deg`);
    });

    portrait.addEventListener("pointerleave", () => {
        portrait.style.removeProperty("--rx");
        portrait.style.removeProperty("--ry");
    });
}

// Show how far through the page the reader is.
const progressBar = document.querySelector(".scroll-progress span");

if (progressBar) {
    let progressQueued = false;

    const updateProgress = () => {
        const max = root.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
        progressBar.style.transform = `scaleX(${ratio})`;
        progressQueued = false;
    };

    const requestProgress = () => {
        if (progressQueued) return;
        progressQueued = true;
        requestAnimationFrame(updateProgress);
    };

    window.addEventListener("scroll", requestProgress, { passive: true });
    window.addEventListener("resize", requestProgress, { passive: true });
    window.addEventListener("load", updateProgress);
    updateProgress();
}

// Highlight the nav link for the section currently in view.
const navLinks = Array.from(document.querySelectorAll(".nav a"));
const sectionTargets = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter((section) => section instanceof HTMLElement);

if ("IntersectionObserver" in window && sectionTargets.length > 0) {
    const spyObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;

                navLinks.forEach((link) => {
                    link.removeAttribute("aria-current");
                });

                const activeLink = navLinks.find(
                    (link) => link.getAttribute("href") === `#${entry.target.id}`
                );

                if (activeLink) {
                    activeLink.setAttribute("aria-current", "true");
                }
            });
        },
        { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    sectionTargets.forEach((section) => spyObserver.observe(section));
}

// Add a little depth to the header once the page is scrolled.
const header = document.querySelector(".site-header");

if (header) {
    const updateHeader = () => {
        header.classList.toggle("is-scrolled", window.scrollY > 8);
    };

    window.addEventListener("scroll", updateHeader, { passive: true });
    updateHeader();
}

// Load a live snapshot of recent GitHub repositories.
const ghGrid = document.querySelector("[data-gh-grid]");
const ghStatus = document.querySelector("[data-gh-status]");

if (ghGrid) {
    const GH_USER = "oliver-lebaigue-bright-bench";
    const GH_CACHE_KEY = "oliver-gh-repos-v3";
    const GH_CACHE_TTL = 15 * 60 * 1000;
    const GH_LIMIT = 6;
    const GH_EXCLUDE = new Set(["oliver-lebaigue-bright-bench", "oliver-lebaigue", "predator"]);

    const isVisibleRepo = (repo) =>
        !repo.fork && !repo.archived && !GH_EXCLUDE.has(String(repo.name).toLowerCase());

    const ghNames = {
        glyphix: "Glyphix",
        "Flux-OS-Revived": "Flux-OS",
        "pedro-pathing--spaghetti-code": "Spaghetti Code",
        "pet-paths": "Pet Paths",
        "happy-hands-hideaway": "Happy Hands Hideaway",
        "the-forever-bus": "The Forever Bus",
        EmceeKB: "Emcee KB",
        "firewall.exe": "Firewall.exe",
    };

    const ghDescriptions = {
        glyphix: "Real-time music visualisation for the Nothing Phone Glyph Interface.",
        "Flux-OS-Revived": "A 32-bit hobbyist operating system written from scratch in C and x86 Assembly.",
        "pedro-pathing--spaghetti-code": "Software for FTC Team 39068 — autonomous routines, vision, and live telemetry.",
        "pet-paths": "Community mapping for accessible local routes and safety data.",
        "happy-hands-hideaway": "A website for a Welsh handmade clay art studio.",
        "the-forever-bus": "A small web experiment about a bus that never stops.",
        EmceeKB: "A knowledge base for an event MC.",
        "firewall.exe": "A firewall app written in Python and shipped as an executable.",
    };

    const ghColors = {
        C: "#555555",
        "C++": "#f34b7d",
        "C#": "#178600",
        CSS: "#563d7c",
        HTML: "#e34c26",
        Java: "#b07219",
        JavaScript: "#f1e05a",
        Kotlin: "#a97bff",
        Python: "#3572a5",
        Shell: "#89e051",
        TeX: "#3d6117",
        TypeScript: "#3178c6",
    };

    const relativeFormatter =
        typeof Intl !== "undefined" && "RelativeTimeFormat" in Intl
            ? new Intl.RelativeTimeFormat(undefined, { numeric: "auto" })
            : null;

    const setGhStatus = (message) => {
        if (ghStatus) ghStatus.textContent = message;
    };

    const formatRelative = (iso) => {
        const then = new Date(iso).getTime();
        if (!Number.isFinite(then)) return "";

        const seconds = Math.round((then - Date.now()) / 1000);
        const units = [
            ["year", 31536000],
            ["month", 2592000],
            ["week", 604800],
            ["day", 86400],
            ["hour", 3600],
            ["minute", 60],
        ];

        for (const [unit, size] of units) {
            if (Math.abs(seconds) >= size) {
                const value = Math.round(seconds / size);
                if (relativeFormatter) return relativeFormatter.format(value, unit);
                return `${Math.abs(value)} ${unit}${Math.abs(value) === 1 ? "" : "s"} ago`;
            }
        }

        return "just now";
    };

    const createRepoCard = (repo, index) => {
        const card = document.createElement("a");
        card.className = "gh-card";
        card.href = repo.html_url;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
        card.dataset.tilt = "";
        card.style.setProperty("--i", String(index));

        const title = document.createElement("h3");
        title.textContent = ghNames[repo.name] || repo.name.replace(/[-_]+/g, " ");
        card.append(title);

        const description = document.createElement("p");
        description.className = "gh-desc";
        description.textContent =
            ghDescriptions[repo.name] || repo.description || "Open the repository to see what it does.";
        card.append(description);

        const meta = document.createElement("p");
        meta.className = "gh-meta";

        if (repo.language) {
            const language = document.createElement("span");
            language.className = "gh-lang";

            const dot = document.createElement("span");
            dot.className = "gh-dot";
            dot.style.setProperty("--lang", ghColors[repo.language] || "var(--lime)");
            dot.setAttribute("aria-hidden", "true");

            language.append(dot, document.createTextNode(repo.language));
            meta.append(language);
        }

        if (repo.stargazers_count > 0) {
            const stars = document.createElement("span");
            stars.textContent = `★ ${repo.stargazers_count}`;
            meta.append(stars);
        }

        if (repo.pushed_at) {
            const updated = document.createElement("span");
            updated.textContent = `Updated ${formatRelative(repo.pushed_at)}`;
            meta.append(updated);
        }

        card.append(meta);
        return card;
    };

    const renderSkeletons = () => {
        ghGrid.replaceChildren();

        for (let index = 0; index < 3; index += 1) {
            const card = document.createElement("div");
            card.className = "gh-card";
            card.setAttribute("aria-hidden", "true");

            ["gh-skel gh-skel-title", "gh-skel gh-skel-line", "gh-skel gh-skel-line-short", "gh-skel gh-skel-foot"].forEach(
                (className) => {
                    const bar = document.createElement("span");
                    bar.className = className;
                    card.append(bar);
                }
            );

            ghGrid.append(card);
        }
    };

    const renderRepos = (repos) => {
        const cards = repos.map(createRepoCard);
        ghGrid.replaceChildren(...cards);
        if (canHover && !prefersReducedMotion) cards.forEach(bindTilt);
        setGhStatus(`Updated live from GitHub · ${repos.length} recent repositories`);
    };

    const renderFallback = () => {
        ghGrid.replaceChildren();

        const box = document.createElement("p");
        box.className = "gh-empty";
        box.append(document.createTextNode("Live data is unavailable right now. "));

        const link = document.createElement("a");
        link.href = `https://github.com/${GH_USER}?tab=repositories`;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Browse repositories on GitHub ↗";

        box.append(link);
        ghGrid.append(box);
        setGhStatus("Showing a direct GitHub link instead.");
    };

    const readCache = () => {
        try {
            const raw = sessionStorage.getItem(GH_CACHE_KEY);
            if (!raw) return null;

            const cached = JSON.parse(raw);
            if (!Array.isArray(cached.repos) || Date.now() - cached.time > GH_CACHE_TTL) return null;

            return cached.repos;
        } catch (error) {
            return null;
        }
    };

    const writeCache = (repos) => {
        try {
            sessionStorage.setItem(GH_CACHE_KEY, JSON.stringify({ time: Date.now(), repos }));
        } catch (error) {
            // Private modes can block storage; the live render still works.
        }
    };

    const loadRepos = async () => {
        const cached = readCache();

        if (cached) {
            renderRepos(cached.filter(isVisibleRepo));
            return;
        }

        renderSkeletons();
        setGhStatus("Fetching latest repositories from GitHub…");

        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 7000);

        try {
            const response = await fetch(
                `https://api.github.com/users/${GH_USER}/repos?sort=pushed&direction=desc&per_page=100`,
                {
                    headers: { Accept: "application/vnd.github+json" },
                    signal: controller.signal,
                }
            );

            if (!response.ok) throw new Error(`GitHub responded ${response.status}`);

            const repos = (await response.json())
                .filter(isVisibleRepo)
                .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
                .slice(0, GH_LIMIT);

            if (repos.length === 0) throw new Error("No public repositories found");

            writeCache(repos);
            renderRepos(repos);
        } catch (error) {
            renderFallback();
        } finally {
            window.clearTimeout(timer);
        }
    };

    loadRepos();
}

// Render a dark, theme-matched contribution heatmap.
const ghHeatmap = document.querySelector("[data-gh-heatmap]");
const ghHeatmapScroller = document.querySelector("[data-gh-heatmap-scroll]");
const ghContributionTotal = document.querySelector("[data-gh-contrib-total]");

if (ghHeatmap && ghContributionTotal) {
    const renderContributionFallback = () => {
        ghHeatmap.replaceChildren();
        ghContributionTotal.textContent = "Contribution activity is unavailable right now.";
        if (ghHeatmapScroller) ghHeatmapScroller.hidden = true;
    };

    const loadContributions = async () => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 7000);

        try {
            const response = await fetch(
                "https://github-contributions-api.jogruber.de/v4/oliver-lebaigue-bright-bench?y=last",
                { signal: controller.signal }
            );

            if (!response.ok) throw new Error(`Contribution service responded ${response.status}`);

            const data = await response.json();
            if (!Array.isArray(data.contributions) || data.contributions.length === 0) {
                throw new Error("Contribution data is empty");
            }

            const svgNamespace = "http://www.w3.org/2000/svg";
            const weeks = Math.ceil(data.contributions.length / 7);
            ghHeatmap.setAttribute("viewBox", `0 0 ${34 + weeks * 12} 104`);

            const contributions = document.createDocumentFragment();
            let previousMonth = "";

            data.contributions.forEach((contribution, index) => {
                const date = new Date(`${contribution.date}T00:00:00`);
                if (!Number.isFinite(date.getTime()) || !Number.isFinite(contribution.count)) return;

                const week = Math.floor(index / 7);
                const day = (date.getDay() + 6) % 7;
                const x = 28 + week * 12;
                const y = 16 + day * 12;
                const level = Math.min(4, Math.max(0, Number(contribution.level) || 0));

                if (date.getDate() <= 7 && date.toLocaleString(undefined, { month: "short" }) !== previousMonth) {
                    const month = document.createElementNS(svgNamespace, "text");
                    month.setAttribute("class", "gh-month-label");
                    month.setAttribute("x", String(x));
                    month.setAttribute("y", "10");
                    month.textContent = date.toLocaleString(undefined, { month: "short" });
                    contributions.append(month);
                    previousMonth = date.toLocaleString(undefined, { month: "short" });
                }

                const cell = document.createElementNS(svgNamespace, "rect");
                cell.setAttribute("class", "gh-cell is-entering");
                cell.setAttribute("data-level", String(level));
                cell.setAttribute("x", String(x));
                cell.setAttribute("y", String(y));
                cell.setAttribute("width", "9");
                cell.setAttribute("height", "9");
                cell.setAttribute("rx", "2");
                cell.style.setProperty("--week", String(week));

                const title = document.createElementNS(svgNamespace, "title");
                title.textContent = `${contribution.count} contribution${contribution.count === 1 ? "" : "s"} on ${date.toLocaleDateString()}`;
                cell.append(title);
                contributions.append(cell);
            });

            const total = Number(data.total?.lastYear);
            const contributionCount = Number.isFinite(total)
                ? total
                : data.contributions.reduce((sum, contribution) => sum + (Number(contribution.count) || 0), 0);

            ghHeatmap.replaceChildren(contributions);
            ghContributionTotal.textContent = `${contributionCount.toLocaleString()} contributions in the last year`;

            if (ghHeatmapScroller && window.matchMedia("(max-width: 520px)").matches) {
                ghHeatmapScroller.scrollLeft = ghHeatmapScroller.scrollWidth;
            }
        } catch (error) {
            renderContributionFallback();
        } finally {
            window.clearTimeout(timer);
        }
    };

    loadContributions();
}

// Keep the copyright year current.
const year = document.getElementById("year");

if (year) {
    year.textContent = String(new Date().getFullYear());
}

// Register the service worker so the site works offline.
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(() => {
            // Offline support is a progressive enhancement.
        });
    });
}
