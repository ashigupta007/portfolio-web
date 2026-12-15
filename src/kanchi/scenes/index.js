/**
 * The journey, in order. Each scene is its own lazily-loaded chunk.
 * Titles and all words live in the private content files (private/kanchi/
 * content, served after sign-in as /kanchi/app/data.json), keyed by id —
 * this file holds structure only.
 *
 *   palette — scene colour world (see styles/base.css)
 *   tone    — "light" when the top bar sits on a dark scene
 *   track   — music-box piece that should be playing
 *   when    — optional (env) => boolean; scenes whose content isn't ready
 *             or approved are skipped for her, but shown in preview
 */
export const ACTS = [
  { id: "smile", palette: "gift" },
  { id: "loved", palette: "paper" },
  { id: "future", palette: "dusk" },
  { id: "finale", palette: "night" },
];

export const SCENES = [
  { id: "gift", act: "smile", palette: "gift", track: "lullaby", load: () => import("./gift.js") },
  { id: "envelope", act: "smile", palette: "blush", track: "lullaby", load: () => import("./envelope.js") },
  { id: "reveal", act: "smile", palette: "wine", tone: "light", track: "lullaby", load: () => import("./reveal.js") },
  { id: "cake", act: "smile", palette: "gift", track: "lullaby", load: () => import("./cake.js") },
  { id: "bouquet", act: "smile", palette: "blush", track: "lullaby", load: () => import("./bouquet.js") },
  { id: "hug", act: "smile", palette: "gift", track: "lullaby", load: () => import("./hug.js") },
  { id: "kiss", act: "smile", palette: "blush", track: "lullaby", load: () => import("./kiss.js") },
  { id: "hearts", act: "smile", palette: "gift", track: "lullaby", load: () => import("./hearts.js") },
  { id: "scratch", act: "smile", palette: "blush", track: "lullaby", load: () => import("./scratch.js"),
    when: (env) => env.approved(env.content.scenes.scratch?.rewards || []).length > 0 },

  { id: "scrapbook", act: "loved", palette: "paper", track: "lullaby", load: () => import("./scrapbook.js") },
  { id: "camera", act: "loved", palette: "sage", track: "lullaby", load: () => import("./camera.js") },
  { id: "eyes", act: "loved", palette: "lavender", track: "lullaby", load: () => import("./eyes.js") },
  { id: "reasons", act: "loved", palette: "paper", track: "lullaby", load: () => import("./reasons.js") },
  { id: "wheel", act: "loved", palette: "blush", track: "lullaby", load: () => import("./wheel.js") },
  { id: "quiz", act: "loved", palette: "lavender", track: "lullaby", load: () => import("./quiz.js") },
  { id: "puzzle", act: "loved", palette: "sage", track: "lullaby", load: () => import("./puzzle.js") },
  { id: "wrapped", act: "loved", palette: "wine", tone: "light", track: "lullaby", load: () => import("./wrapped.js") },
  { id: "openwhen", act: "loved", palette: "paper", track: "lullaby", load: () => import("./openwhen.js") },
  { id: "radio", act: "loved", palette: "blush", track: null, load: () => import("./radio.js") },
  { id: "coupons", act: "loved", palette: "paper", track: "lullaby", load: () => import("./coupons.js"),
    when: (env) => env.approved(env.content.scenes.coupons?.items || []).length > 0 },

  { id: "future", act: "future", palette: "dusk", track: "dream", load: () => import("./future.js") },
  { id: "home", act: "future", palette: "dusk", track: "dream", load: () => import("./home.js") },
  { id: "map", act: "future", palette: "sage", track: "dream", load: () => import("./map.js") },
  { id: "garden", act: "future", palette: "sage", track: "dream", load: () => import("./garden.js") },
  { id: "years", act: "future", palette: "dusk", track: "dream", load: () => import("./years.js") },
  { id: "husband", act: "future", palette: "letter", track: "dream", load: () => import("./husband.js") },
  { id: "capsule", act: "future", palette: "lavender", track: "dream", load: () => import("./capsule.js"),
    when: (env) => Boolean(env.session.capsule) },

  { id: "stars", act: "finale", palette: "night", tone: "light", track: "night", load: () => import("./stars.js") },
  { id: "letter", act: "finale", palette: "letter", tone: "light", track: "night", load: () => import("./letter.js") },
];
