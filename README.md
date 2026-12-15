# Project Tropics Roleplay website, version 2

A redesign of the PTRP site with the same content. Plain HTML, CSS and JavaScript: no build step, no Python, host it anywhere (GitHub Pages, Cloudflare Pages, Netlify).

## The look

Taken from the PTRP logo: tilted condensed lettering with a black outline, a sunset by day and LA at night by night. It follows the visitor's device setting, and the sun/moon button in the header switches it. Type is Barlow, a font based on California road signs, self-hosted in `assets/fonts/`.

## Pages

| Page | File |
| --- | --- |
| Home (rotating screenshots, ready for clips) | `index.html` |
| Departments | `departments.html` |
| Applications | `applications.html` |
| Rosters | `rosters.html` |
| Rules | `rules.html` |
| Resources (searchable list, getting started, codes, FAQ) | `resources.html` |
| Penal Code | `penal-code.html` |
| Gallery | `gallery.html` |

## Settings

Everything you change often is in `assets/js/config.js`: the Discord invite, connect command, cfx code (live player count), application and roster links, which applications are open, the GitHub repository, gallery captions and home page clips.

## Department logo badges

Every department except CIV has a badge spot. LAPD, LASD and CHP use temporary badges for now. Upload each logo (square PNG or WebP, transparent background) to `assets/img/badges/`, then set its path under `badges` in `config.js`, for example `lapd: "assets/img/badges/lapd.png"`. Until then the spot shows the department's letters in a ring.

## Page banner (two versions)

Every page except Home opens with a banner. Version A is the title on a sand band with the skyline on the right; version B is the full sunset (or night) sky with the city across the bottom. Set `pageBanner` to "a" or "b" in `config.js`, then set `previewBannerSwitch: false` to hide the switch in the corner.

## Live status and city updates (FiveStatus)

The home page status line, the status bar on Player resources and the "Latest from the city" section read the public FiveStatus status feed for `fivestatusSlug` in `config.js` (`projecttropicsrp`). It needs no key. If FiveStatus can't be reached, the player count falls back to the FiveM server list, and the updates section stays hidden. FiveStatus's keyed Data API isn't used, because it can't be called safely from a static site (the key would be public).

## Adding gameplay clips (home page)

Upload short MP4s (10 to 20 seconds, under about 8 MB each) to `assets/video/`, then list them in `heroClips` in `config.js`:

```js
heroClips: [
  { src: "assets/video/patrol.mp4", poster: "assets/img/gallery/patrol/sstbacoe.webp", caption: "Night patrol" }
]
```

Until then, the home page shows slowly panning screenshots.

## Gallery and penal code

Unchanged from the current site: the gallery lists `assets/img/gallery/<category>/` from GitHub (newest first), and the Penal Code reads `assets/data/penal-code.csv` in the browser. Upload a new file on GitHub and it shows up. If GitHub can't be reached, the gallery shows the photos bundled with the site.

## Motion

The palm trees sway, and the home page pans its screenshots. Everything uses GPU-friendly transforms, pauses when off screen or in a background tab, and switches off for visitors who turn on reduced motion.

## Old page addresses

`_redirects` (read by Cloudflare Pages) sends the old site's page addresses, such as `bcso.html` or `faq.html`, to the matching place on the new pages, so old links and bookmarks keep working.
