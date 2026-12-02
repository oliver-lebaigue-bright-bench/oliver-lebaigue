// Oliver Lebaigue — site interactions

const root = document.documentElement;
root.classList.add("js");

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Reveal elements as they scroll into view.
const revealItems = document.querySelectorAll("[data-reveal]");

if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                revealObserver.unobserve(entry.target);
            });
        },
        { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    revealItems.forEach((item, index) => {
        item.style.transitionDelay = `${(index % 4) * 60}ms`;
        revealObserver.observe(item);
    });
} else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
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

// Keep the copyright year current.
const year = document.getElementById("year");

if (year) {
    year.textContent = String(new Date().getFullYear());
}
