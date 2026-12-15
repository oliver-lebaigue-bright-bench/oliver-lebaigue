// Oliver Lebaigue — site interactions

const root = document.documentElement;
root.classList.add("js");

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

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
        child.style.transitionDelay = `${Math.min(index, 10) * 55}ms`;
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
        { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
    );

    revealItems.forEach((item, index) => {
        item.style.transitionDelay = `${(index % 3) * 50}ms`;
        revealObserver.observe(item);
    });

    staggerGroups.forEach((group) => revealObserver.observe(group));
    pageSections.forEach((section) => revealObserver.observe(section));
} else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    staggerGroups.forEach((group) => group.classList.add("is-visible"));
    pageSections.forEach((section) => section.classList.add("is-inview"));
}

// Subtle pointer-tracked surface glow across project cards.
if (canHover && !prefersReducedMotion) {
    document.querySelectorAll(".project").forEach((card) => {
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

// Show scroll progress along the top edge.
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

// Theme toggle (Obsidian Dark / Warm Alabaster Light), synced with system preference & localStorage.
const themeToggle = document.querySelector("[data-theme-toggle]");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const THEME_STORAGE_KEY = "oliver-theme";

const applyTheme = (theme) => {
    const isLight = theme === "light";
    if (isLight) {
        root.dataset.theme = "light";
    } else {
        delete root.dataset.theme;
    }

    if (themeColorMeta) {
        themeColorMeta.setAttribute("content", isLight ? "#f6f7f5" : "#090a09");
    }

    if (themeToggle) {
        themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
        themeToggle.setAttribute("aria-pressed", String(isLight));
    }
};

const getSavedTheme = () => {
    try {
        const value = localStorage.getItem(THEME_STORAGE_KEY);
        return value === "light" || value === "dark" ? value : null;
    } catch {
        return null;
    }
};

const colorSchemeQuery = window.matchMedia("(prefers-color-scheme: light)");
applyTheme(getSavedTheme() || (colorSchemeQuery.matches ? "light" : "dark"));

if (themeToggle) {
    themeToggle.addEventListener("click", () => {
        const nextTheme = root.dataset.theme === "light" ? "dark" : "light";
        applyTheme(nextTheme);
        try {
            localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        } catch {
            // Storage may be unavailable in restricted contexts.
        }
    });
}

if ("addEventListener" in colorSchemeQuery) {
    colorSchemeQuery.addEventListener("change", (event) => {
        if (!getSavedTheme()) {
            applyTheme(event.matches ? "light" : "dark");
        }
    });
}

// Highlight the nav link for the section currently in view + sliding MD3 Expressive indicator pill.
const navContainer = document.querySelector(".nav");
const navLinks = Array.from(document.querySelectorAll(".nav a"));
const sectionTargets = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter((section) => section instanceof HTMLElement);

let navIndicator = null;
let currentActiveNavLink = null;
let hoveredNavLink = null;

const positionNavIndicator = (targetLink, isHover = false) => {
    if (!navIndicator || !navContainer) return;

    if (!targetLink) {
        navIndicator.classList.remove("is-visible", "is-hovering");
        return;
    }

    const navRect = navContainer.getBoundingClientRect();
    const linkRect = targetLink.getBoundingClientRect();
    if (navRect.width === 0 || linkRect.width === 0) return;

    const offsetLeft = linkRect.left - navRect.left;
    navIndicator.style.width = `${linkRect.width}px`;
    navIndicator.style.transform = `translate3d(${offsetLeft}px, 0, 0)`;
    navIndicator.classList.add("is-visible");
    navIndicator.classList.toggle("is-hovering", isHover);
};

if (navContainer && navLinks.length > 0) {
    navIndicator = document.createElement("span");
    navIndicator.className = "nav-indicator";
    navIndicator.setAttribute("aria-hidden", "true");
    navContainer.prepend(navIndicator);
    navContainer.classList.add("has-indicator");

    navLinks.forEach((link) => {
        link.addEventListener("pointerenter", () => {
            hoveredNavLink = link;
            positionNavIndicator(link, true);
        });

        link.addEventListener("focus", () => {
            hoveredNavLink = link;
            positionNavIndicator(link, true);
        });

        link.addEventListener("click", () => {
            navLinks.forEach((item) => item.removeAttribute("aria-current"));
            link.setAttribute("aria-current", "true");
            currentActiveNavLink = link;
            positionNavIndicator(link, false);
        });
    });

    navContainer.addEventListener("pointerleave", () => {
        hoveredNavLink = null;
        positionNavIndicator(currentActiveNavLink, false);
    });

    navContainer.addEventListener("focusout", (event) => {
        if (!navContainer.contains(event.relatedTarget)) {
            hoveredNavLink = null;
            positionNavIndicator(currentActiveNavLink, false);
        }
    });

    const syncIndicator = () => {
        positionNavIndicator(hoveredNavLink || currentActiveNavLink, Boolean(hoveredNavLink));
    };

    window.addEventListener("resize", syncIndicator, { passive: true });
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(syncIndicator);
    }
}

if ("IntersectionObserver" in window && sectionTargets.length > 0) {
    const spyObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;

                navLinks.forEach((link) => link.removeAttribute("aria-current"));

                const activeLink = navLinks.find(
                    (link) => link.getAttribute("href") === `#${entry.target.id}`
                );

                if (activeLink) {
                    activeLink.setAttribute("aria-current", "true");
                    currentActiveNavLink = activeLink;
                    if (!hoveredNavLink) {
                        requestAnimationFrame(() => positionNavIndicator(activeLink, false));
                    }
                }
            });
        },
        { rootMargin: "-42% 0px -50% 0px", threshold: 0 }
    );

    sectionTargets.forEach((section) => spyObserver.observe(section));

    // Clear active pill when scrolled back up into the hero above the first section.
    const checkTopHero = () => {
        const firstSection = sectionTargets[0];
        if (!firstSection) return;
        if (firstSection.getBoundingClientRect().top > window.innerHeight * 0.58) {
            navLinks.forEach((link) => link.removeAttribute("aria-current"));
            currentActiveNavLink = null;
            if (!hoveredNavLink) positionNavIndicator(null, false);
        }
    };

    window.addEventListener("scroll", checkTopHero, { passive: true });
}

// Header scroll depth and mobile navigation drawer.
const header = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const mobileDrawer = document.querySelector("#mobile-drawer");

if (header) {
    const updateHeader = () => {
        header.classList.toggle("is-scrolled", window.scrollY > 8);
    };

    window.addEventListener("scroll", updateHeader, { passive: true });
    updateHeader();
}

if (header && navToggle && mobileDrawer) {
    const closeMenu = () => {
        header.classList.remove("is-menu-open");
        navToggle.setAttribute("aria-expanded", "false");
        mobileDrawer.hidden = true;
    };

    const toggleMenu = () => {
        const isOpen = navToggle.getAttribute("aria-expanded") === "true";
        header.classList.toggle("is-menu-open", !isOpen);
        navToggle.setAttribute("aria-expanded", String(!isOpen));
        mobileDrawer.hidden = isOpen;
    };

    navToggle.addEventListener("click", toggleMenu);

    mobileDrawer.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", closeMenu);
    });

    window.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !mobileDrawer.hidden) {
            closeMenu();
            navToggle.focus();
        }
    });

    const desktopMedia = window.matchMedia("(min-width: 761px)");
    const handleViewport = (event) => {
        if (event.matches) closeMenu();
    };
    if ("addEventListener" in desktopMedia) {
        desktopMedia.addEventListener("change", handleViewport);
    }
}

// Load a live snapshot of recent GitHub repositories.
const ghGrid = document.querySelector("[data-gh-grid]");
const ghStatus = document.querySelector("[data-gh-status]");

if (ghGrid) {
    const GH_USER = "oliver-lebaigue-bright-bench";
    const GH_CACHE_KEY = "oliver-gh-repos-v3";
    const GH_CACHE_TTL = 15 * 60 * 1000;
    const GH_LIMIT = 6;
    const GH_EXCLUDE = new Set(["oliver-lebaigue-bright-bench", "oliver-lebaigue", "predator", "steam-thingy"]);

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
        C: "#7a7a7a",
        "C++": "#f34b7d",
        "C#": "#178600",
        CSS: "#8b6fd6",
        HTML: "#e34c26",
        Java: "#d18a28",
        JavaScript: "#f1e05a",
        Kotlin: "#a97bff",
        Python: "#4b8bbe",
        Shell: "#89e051",
        TeX: "#5f8c26",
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

    const createIcon = (pathData, className, filled = false) => {
        const svgNs = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(svgNs, "svg");
        svg.setAttribute("class", className);
        svg.setAttribute("viewBox", "0 0 16 16");
        svg.setAttribute("aria-hidden", "true");
        if (filled) {
            svg.setAttribute("fill", "currentColor");
        } else {
            svg.setAttribute("fill", "none");
            svg.setAttribute("stroke", "currentColor");
            svg.setAttribute("stroke-width", "1.65");
            svg.setAttribute("stroke-linecap", "square");
        }
        const path = document.createElementNS(svgNs, "path");
        path.setAttribute("d", pathData);
        svg.append(path);
        return svg;
    };

    const createRepoCard = (repo, index) => {
        const card = document.createElement("a");
        card.className = "gh-card";
        card.href = repo.html_url;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
        card.style.setProperty("--i", String(index));

        card.append(createIcon("M4.5 11.5L11.5 4.5M5.5 4.5h6v6", "icon icon-arrow gh-card-arrow"));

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
            stars.className = "gh-stars";
            stars.append(
                createIcon(
                    "M8 2.2l1.75 3.55 3.92.57-2.84 2.76.67 3.9L8 11.14 4.5 12.98l.67-3.9L2.33 6.32l3.92-.57L8 2.2z",
                    "icon",
                    true
                ),
                document.createTextNode(String(repo.stargazers_count))
            );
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
        setGhStatus(`Updated live from GitHub · ${repos.length} recent repositories`);
    };

    const renderFallback = () => {
        ghGrid.replaceChildren();

        const box = document.createElement("p");
        box.className = "gh-empty";
        box.append(document.createTextNode("Live data is unavailable right now. "));

        const link = document.createElement("a");
        link.className = "project-link";
        link.href = `https://github.com/${GH_USER}?tab=repositories`;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.append(
            document.createTextNode("Browse repositories on GitHub "),
            createIcon("M4.5 11.5L11.5 4.5M5.5 4.5h6v6", "icon icon-arrow")
        );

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

// Render a theme-matched contribution heatmap with custom hover tooltips.
const ghHeatmap = document.querySelector("[data-gh-heatmap]");
const ghHeatmapScroller = document.querySelector("[data-gh-heatmap-scroll]");
const ghContributionTotal = document.querySelector("[data-gh-contrib-total]");
const ghContributionsFigure = document.querySelector(".gh-contributions");

if (ghHeatmap && ghContributionTotal) {
    const renderContributionFallback = () => {
        ghHeatmap.replaceChildren();
        ghContributionTotal.textContent = "Contribution activity is unavailable right now.";
        if (ghHeatmapScroller) ghHeatmapScroller.hidden = true;
    };

    let tooltip = null;
    if (ghContributionsFigure && canHover) {
        tooltip = document.createElement("div");
        tooltip.className = "gh-tooltip";
        tooltip.setAttribute("role", "status");
        tooltip.setAttribute("aria-hidden", "true");
        ghContributionsFigure.append(tooltip);
    }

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

                const monthShort = date.toLocaleString(undefined, { month: "short" });
                if (date.getDate() <= 7 && monthShort !== previousMonth) {
                    const month = document.createElementNS(svgNamespace, "text");
                    month.setAttribute("class", "gh-month-label");
                    month.setAttribute("x", String(x));
                    month.setAttribute("y", "10");
                    month.textContent = monthShort;
                    contributions.append(month);
                    previousMonth = monthShort;
                }

                const label = `${contribution.count} contribution${contribution.count === 1 ? "" : "s"} · ${date.toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                })}`;

                const cell = document.createElementNS(svgNamespace, "rect");
                cell.setAttribute("class", "gh-cell is-entering");
                cell.setAttribute("data-level", String(level));
                cell.setAttribute("data-label", label);
                cell.setAttribute("x", String(x));
                cell.setAttribute("y", String(y));
                cell.setAttribute("width", "9");
                cell.setAttribute("height", "9");
                cell.setAttribute("rx", "2");
                cell.style.setProperty("--week", String(week));

                const title = document.createElementNS(svgNamespace, "title");
                title.textContent = label;
                cell.append(title);
                contributions.append(cell);
            });

            const total = Number(data.total?.lastYear);
            const contributionCount = Number.isFinite(total)
                ? total
                : data.contributions.reduce((sum, contribution) => sum + (Number(contribution.count) || 0), 0);

            ghHeatmap.replaceChildren(contributions);
            ghContributionTotal.textContent = `${contributionCount.toLocaleString()} contributions in the last year`;

            if (tooltip && ghContributionsFigure) {
                ghHeatmap.addEventListener("pointerover", (event) => {
                    const cell = event.target.closest(".gh-cell");
                    if (!cell) return;
                    const label = cell.getAttribute("data-label");
                    if (!label) return;

                    const figRect = ghContributionsFigure.getBoundingClientRect();
                    const cellRect = cell.getBoundingClientRect();
                    const left = cellRect.left - figRect.left + cellRect.width / 2;
                    const top = cellRect.top - figRect.top - 8;

                    tooltip.textContent = label;
                    tooltip.style.left = `${Math.max(70, Math.min(figRect.width - 70, left))}px`;
                    tooltip.style.top = `${top}px`;
                    tooltip.classList.add("is-visible");
                });

                ghHeatmap.addEventListener("pointerleave", () => {
                    tooltip.classList.remove("is-visible");
                });
            }

            if (ghHeatmapScroller && window.matchMedia("(max-width: 540px)").matches) {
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
