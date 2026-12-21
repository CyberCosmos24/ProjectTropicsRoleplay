/* =========================================================
   PROJECT TROPICS — SITE CONFIG
   Edit the links below. Every Discord button, connect button
   and application button on the site reads from this file.
   ========================================================= */
window.PT_CONFIG = {
  // Your permanent Discord invite link
  discordInvite: "https://discord.com/invite/ySwWpH8FgH",

  // FiveM connect info (shown on the home page + resources)
  serverName: "Project Tropics Roleplay",
  connectCommand: "connect cfx.re/join/vg47ee",
  fivemJoinUrl: "https://cfx.re/join/vg47ee",

  // Just the code from your cfx.re/join link (e.g. "abc123").
  // When set, the home page shows live server status and player count.
  cfxCode: "vg47ee",

  // Server status page (Status button in the top menu bar)
  statusPage: "https://projecttropicsrp.fivestatus.com/",

  // The site's GitHub repository. The gallery and Penal Code read their files
  // straight from here, so an admin upload shows on the site with no build step.
  github: {
    owner: "CyberCosmos24",
    repo: "ProjectTropicsRoleplay",
    branch: "main"
  },

  // Banner style at the top of every page except Home: "a" (title on a sand
  // band, skyline on the right) or "b" (full sunset / night sky with the city).
  pageBanner: "b",
  // Shows the "Banner A / Banner B" switch in the corner while you decide.
  previewBannerSwitch: false,

  // FiveStatus status page name (the part before .fivestatus.com). Powers the
  // live status, uptime and "Latest from the city" updates. Leave empty to turn off.
  fivestatusSlug: "projecttropicsrp",

  // Department logo badges. Upload each logo (square PNG or WebP with a
  // transparent background works best) to assets/img/badges/ and put its path here.
  // Until a path is set, the site shows the department's letters in a ring.
  badges: {
    lapd: "assets/img/badges/lapd.webp",   // temporary badge
    lasd: "assets/img/badges/lasd.webp",   // temporary badge
    chp: "assets/img/badges/chp.webp",     // temporary badge
    comms: "",
    dot: "",
    staff: ""
  },

  // Home page: gameplay clips for the top of the page. Until clips are
  // added, it shows slowly panning screenshots. Example:
  // heroClips: [{ src: "assets/video/patrol.mp4", poster: "assets/img/gallery/patrol/sstbacoe.webp", caption: "Night patrol" }],
  heroClips: [],

  // Optional gallery captions, by file name, e.g. "sunset-patrol.webp": "Sunset patrol on Vespucci"
  galleryCaptions: {},

  // "Updated" date on the Penal Code page. Leave empty to use the date the
  // CSV was last uploaded to GitHub.
  penalCodeUpdated: "",

  // Holiday theme. mode: "auto" (only between start and end, MM-DD),
  // "on" (always) or "off" (never). Visitors can still hide it with the
  // snowflake button, and their choice is remembered.
  holiday: {
    theme: "christmas",
    mode: "auto",
    start: "12-01",
    end: "01-01",
    snow: true,
    lights: true,
    festive: true,   // Santa's sleigh, rooftop lights, city tree, countdown
    banner: "Happy holidays from Project Tropics. Stay safe on the roads this season!"
  },

  // CAD (Open CAD button on the Resources page)
  cad: "https://cad.projecttropicsrp.com",

  // PTRP community page in the CAD (Resources page card)
  cadCommunity: "https://cad.projecttropicsrp.com/ptrp",

  // Player-operated business list (View Businesses button, Civilian Operations)
  businesses: "https://cad.projecttropicsrp.com/ptrp/businesses",

  // Application form links (Google Forms, Discord threads, etc.)
  applications: {
    lapd: "https://guildbase.gg/apply/project-tropics-roleplay/los-angeles-police-department",
    lasd: "https://guildbase.gg/apply/project-tropics-roleplay/los-angeles-county-sheriffs-office",
    chp: "https://guildbase.gg/apply/project-tropics-roleplay/california-highway-patrol",
    comms: "https://guildbase.gg/apply/project-tropics-roleplay/la-communications",
    civ: "https://guildbase.gg/apply/project-tropics-roleplay/civilian-operations",
    dot: "#",
    staff: "#"
  },

  // Department rosters (Rosters page and "View roster" buttons)
  rosters: {
    lapd: "https://fiveroster.com/r/ptrplspd",
    lasd: "https://fiveroster.com/r/ptrpbcso",
    chp: "https://fiveroster.com/r/ptrpsast",
    comms: "https://fiveroster.com/r/ptrpsac"
  },

  // Set to false to show an application as CLOSED
  applicationsOpen: {
    lapd: true,
    lasd: true,
    chp: true,
    comms: true,
    civ: true,
    dot: false,
    staff: false
  }
};
