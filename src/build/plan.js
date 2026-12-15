/* ============================================================
   CONSTRUCTION PLAN
   The real page, mapped to buildable layers. Every call here
   registers an existing element as a unit and chains the tasks
   that build it; nothing is duplicated or mocked.

   Conventions
   - frame  → Layout draws it (containers, rules, hairlines)
   - type   → Typography types it, character by character
   - copy   → Copy streams it, word by word (body text)
   - place  → Components drags it in (buttons, demos, art)
   - refine → Style moves a temporary value to the real token
   - inspect / align → QA
   Containers are registered before their contents; a child
   unit automatically waits for its nearest registered parent.
   Elements that aren't rendered at this breakpoint are skipped.
   ============================================================ */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// temporary "unfinished" values the Style agent corrects
const DRAFT_FILL = [242, 239, 233, 0.07];
const DRAFT_INK = [242, 239, 233, 1];
const DRAFT_STROKE = [242, 239, 233, 0.18];
const DRAFT_ACCENT = [201, 176, 138, 0.14];
const DRAFT_TITLE = [142, 138, 128, 1];

/** eyebrow + heading (+ note) of a standard section head */
function head(d, root, name) {
  if (!root) return null;
  const s = d.scene(name, root);
  const f = s.frame(root, `${name} · head`);
  s.type($(".eyebrow", root), { name: "Eyebrow" }).after(f);
  s.type($(".display, .band-title", root), { name: "Heading" }).after(f).key();
  s.copy($(".sec-note", root), { name: "Note" }).after(f);
  return s;
}

function primaryButton(s, el, after, component = "Button / Primary") {
  return s.place(el, { name: component, component })
    .after(after)
    .refine({ fill: DRAFT_FILL, ink: DRAFT_INK, border: DRAFT_STROKE, title: component });
}

export function definePlan(d) {
  /* ---------------- HERO + NAVIGATION — the richest build ---------------- */
  const hero = d.scene("Hero", $("#top"), { immediate: true, speed: 1.9, verify: true, signoff: 800 });
  const grid = hero.grid($(".hero-grid"), { name: "Grid" });
  // the hero frame first: it gates the most work (eyebrow → name → positioning)
  const frame = hero.frame($(".hero-grid"), "Hero").after(grid);

  const nav = hero.frame($(".nav-inner"), "Navigation");
  hero.type($(".site-nav .wordmark"), { name: "Wordmark" }).after(nav);
  for (const link of $$(".nav-links li:not(.nav-cta-item) .nav-link")) {
    hero.type(link, { name: "Nav link", role: "copy", hold: 40 }).after(nav);
  }
  hero.type($("#menu-open"), { name: "Menu", role: "copy" }).after(nav);
  hero.place($(".nav-cta-item"), { name: "Nav CTA", component: "Button / Accent" })
    .after(nav)
    .refine({ el: $(".nav-link.is-cta"), fill: DRAFT_ACCENT, ink: [201, 176, 138, 1], title: "Button / Accent" });

  hero.type($(".hero-eyebrow"), { name: "Eyebrow" }).after(frame);
  const name = hero.type($(".hero-name"), { name: "Display / Name", size: 0.5 })
    .after(frame)
    .refine({ size: 0.5, title: "Display · Name", dur: 950 })
    .inspect({ check: "type" })
    .key();
  hero.type($(".hero-positioning"), { name: "Positioning" }).after(name).key();
  hero.copy($(".hero-statement"), { name: "Statement" }).after(frame);

  hero.place($(".hero-canvas-wrap"), { name: "Runtime trace", component: "Component / Runtime trace", resize: true })
    .after(frame)
    .inspect({ check: "size-box" })
    .key();
  const primary = primaryButton(hero, $(".hero-actions .is-primary"), frame);
  hero.place($(".hero-actions .btn-pill:not(.is-primary)"), {
    name: "Button / Secondary", component: "Button / Secondary", offset: { x: 0, y: 7 },
  }).after(primary).align();

  const meta = hero.frame($(".hero-meta"), "Meta").after(frame);
  for (const item of $$(".hero-meta > div")) hero.copy(item, { name: "Meta item" }).after(meta);
  hero.place($(".scroll-cue"), { name: "Scroll cue", component: "Indicator" }).after(frame);
  hero.atmosphere($("#ambient")).after(name);

  /* ---------------- SELECTED WORK ---------------- */
  head(d, $("#work .section-head"), "Selected work");

  $$("#work .work-row").forEach((row, i) => {
    const title = $(".work-title", row)?.textContent.trim() || `Project ${i + 1}`;
    const s = d.scene(title, row, { verify: false });
    const rf = s.frame(row, `${String(i + 1).padStart(2, "0")} · ${title}`);

    const fig = $(".work-figure", row);
    const stage = $(".demo-frame, .figure-frame", fig);
    const ff = s.frame(stage, stage?.classList.contains("demo-frame") ? "Demo frame" : "Image frame").after(rf);
    const content = stage?.firstElementChild;
    const isArt = content?.tagName.toLowerCase() === "svg";
    s.place(content, {
      name: isArt ? "Image" : "Live demo",
      component: isArt ? "Image / Illustration" : `Demo / ${title}`,
      from: "inside",
      resize: isArt,
    }).after(ff).key();
    s.type($(".figure-caption", fig), { name: "Caption" }).after(ff);

    const play = $(".work-play", row);
    if (play) {
      const pf = s.frame($(".demo-frame", play), "Playground").after(rf);
      s.place($(".play", play), { name: "Playground", component: "Demo / Component playground", from: "inside" }).after(pf);
      s.type($(".figure-caption", play), { name: "Caption" }).after(pf);
    }

    s.type($(".work-index", row), { name: "Index" }).after(rf);
    s.type($(".work-title", row), { name: "Title", typo: i === 0 ? { at: 5, text: "ri" } : null })
      .after(rf)
      .refine({ ink: DRAFT_TITLE, title: "Text / Title" })
      .inspect({ check: "contrast", hold: 380 })
      .key();
    s.copy($(".work-essence", row), { name: "Essence" }).after(rf);
    s.copy($(".work-desc", row), { name: "Description" }).after(rf);
    s.chips($(".work-meta", row), { name: "Tags" }).after(rf);
    const link = s.place($(".cs-open", row), { name: "Case study link", component: "Link / Pill" }).after(rf);
    if (i === 0) link.refine({ radius: 2, title: "Link / Pill" });
  });

  /* ---------------- UX AUDIT BAND ---------------- */
  const bandRoot = $(".audit-band");
  if (bandRoot) {
    const b = d.scene("UX audit", bandRoot, { verify: true });
    const bf = b.frame($(".band", bandRoot), "Audit band");
    b.type($(".band-copy .eyebrow", bandRoot), { name: "Eyebrow" }).after(bf);
    b.type($("#band-title"), { name: "Heading" }).after(bf).key();
    b.copy($(".band-lede", bandRoot), { name: "Lede" }).after(bf);
    primaryButton(b, $(".band-actions .is-primary", bandRoot), bf);
    b.place($(".band-actions .btn-pill:not(.is-primary)", bandRoot), { name: "Button / Secondary", component: "Button / Secondary" }).after(bf);
    const card = b.place($(".band-card", bandRoot), { name: "Card", component: "Card / Audit sample", resize: true })
      .after(bf)
      .refine({ radius: 0, shadow: true, title: "Card" })
      .key();
    b.type($(".band-score-v", bandRoot), { name: "Score" }).after(card);
    b.chips($(".band-sev", bandRoot), { name: "Severity" }).after(card);
  }

  /* ---------------- PHILOSOPHY ---------------- */
  const intro = $(".phil-intro");
  if (intro) {
    const s = d.scene("Philosophy", intro);
    s.type($(".eyebrow", intro), { name: "Eyebrow" });
    s.type($(".display", intro), { name: "Heading" }).key();
  }
  $$(".phil-panel").forEach((panel, i) => {
    const inner = $(".phil-panel-inner", panel);
    const s = d.scene(`Principle ${i + 1}`, panel, { verify: false, speed: 4 });
    const f = s.frame(inner, `Principle ${String(i + 1).padStart(2, "0")}`);
    s.type($(".phil-index", panel), { name: "Index" }).after(f);
    s.type($(".phil-title", panel), { name: "Statement" }).after(f).key();
    s.copy($(".phil-sub", panel), { name: "Support" }).after(f);
    s.place($(".phil-evidence", panel), { name: "Evidence", component: "Disclosure" }).after(f);
  });

  /* ---------------- EXPERIENCE ---------------- */
  const tlHead = $(".timeline-head");
  if (tlHead) {
    const s = d.scene("Experience", tlHead);
    s.type($(".eyebrow", tlHead), { name: "Eyebrow" });
    s.type($(".display", tlHead), { name: "Heading" }).key();
  }
  const rail = $(".tl-rail");
  if (rail) d.scene("Timeline rail", rail, { verify: false }).frame(rail, "Progress rail");
  for (const item of $$(".tl-item")) {
    const year = $(".tl-year", item)?.textContent.trim() || "";
    d.scene(`Milestone ${year}`, item, { verify: false, speed: 4 }).unit(item, `Milestone ${year}`).frame({ name: `Milestone · ${year}` }).copy();
  }

  const stats = $(".exp-stats");
  if (stats) {
    const s = d.scene("Stats", stats, { verify: false });
    for (const st of $$(".stat", stats)) s.unit(st, "Stat").frame({ name: "Stat" }).type();
  }
  const roles = $(".roles");
  if (roles) {
    const s = d.scene("Roles", roles);
    const rf = s.frame(roles, "Roles");
    for (const role of $$(".role", roles)) {
      const org = $(".role-org", role)?.textContent.trim() || "Role";
      s.unit(role, org).frame({ name: org }).copy().after(rf);
    }
  }

  /* ---------------- ABOUT ---------------- */
  head(d, $("#about .section-head"), "About");
  const about = $(".about-grid");
  if (about) {
    const s = d.scene("Bio", about, { verify: true });
    for (const p of $$(".bio p", about)) s.copy(p, { name: "Paragraph" });
    const plate = s.frame($(".portrait-plate", about), "Portrait");
    s.type($(".portrait-initials", about), { name: "Monogram" }).after(plate);
    s.frame($(".portrait-rule", about), "Rule").after(plate);
    s.type($(".portrait-meta", about), { name: "Caption" }).after(plate);
  }
  const eco = $(".eco-grid");
  if (eco) {
    const s = d.scene("Capabilities", eco);
    const ef = s.frame(eco, "Capabilities");
    for (const card of $$(".eco", eco)) {
      const label = $(".eco-h", card)?.textContent.trim() || "Capability";
      const u = s.unit(card, label).frame({ name: label }).copy().after(ef);
      s.chips($(".eco-list", card), { name: "Stack" }).after(u);
    }
  }

  /* ---------------- LAB ---------------- */
  head(d, $("#lab .section-head"), "Lab");
  const lab = $(".lab-list");
  if (lab) {
    const s = d.scene("Experiments", lab);
    const lf = s.frame(lab, "Experiments");
    for (const item of $$(".lab-item", lab)) {
      const n = $(".lab-n", item)?.textContent.trim() || "Experiment";
      const u = s.unit(item, n).frame({ name: n }).copy().after(lf);
      s.place($(".lab-actions", item) || $(":scope > .lab-status", item), { name: "Status", component: "Status / Pill" }).after(u);
    }
  }

  /* ---------------- CONTACT + FOOTER ---------------- */
  const contact = $("#contact");
  if (contact) {
    const s = d.scene("Contact", contact, { verify: true });
    s.type($(".eyebrow", contact), { name: "Eyebrow" });
    s.type($("#contact-title"), { name: "Heading" }).key();
    s.copy($(".contact-lede", contact), { name: "Lede" });
    $$(".contact-actions .btn-pill", contact).forEach((pill, i) => {
      if (i === 0) primaryButton(s, pill, null, "Button / Email");
      else s.place(pill, { name: "Button / Link", component: `Button / ${pill.textContent.trim()}` });
    });
    s.copy($(".contact-quiet", contact), { name: "Note" });
    s.unit($(".availability", contact), "Availability").frame({ name: "Availability" }).copy();
  }
  const footer = $(".site-footer");
  if (footer) d.scene("Footer", footer, { verify: false }).unit(footer, "Footer").frame({ name: "Footer" }).copy();
}
