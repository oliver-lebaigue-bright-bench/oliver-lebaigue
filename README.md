# Oliver Lebaigue

Personal website for Oliver Lebaigue — systems programmer and designer from Narberth, Wales.

Live at [oliver.glyphix.site](https://oliver.glyphix.site).

## What's inside

- Editorial portfolio with About, Selected Work, Beyond the code, and Contact.
- Live GitHub showcase that pulls recent public repositories from the GitHub API.
- CV at `cv.html`, plus a generated two-page PDF at `assets/oliver-lebaigue-cv.pdf`.
- Installable PWA with a service worker, offline fallback, and a custom 404 page.
- Scroll reveals, a first-load intro, pointer interactions, and motion that respects `prefers-reduced-motion`.

## Built with

Plain HTML, CSS, and JavaScript. No build step, no dependencies.

Serve the folder over HTTP so the service worker can register:

```sh
python3 -m http.server 8137 --bind 127.0.0.1
```

## Credits

- NDot57 — [NOTHING](https://nothing.tech/)
- NType82 — [NOTHING](https://nothing.tech/)

Designed and built by [Oliver Lebaigue](https://github.com/oliver-lebaigue-bright-bench).
