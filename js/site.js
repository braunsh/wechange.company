// Shared behaviour for every page: header, logo marquee, testimonials, contact dialog.
(() => {
  // Header: shadow line once scrolled, mobile menu toggle.
  const header = document.querySelector(".site-header");
  const onScroll = () => header && header.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const toggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("nav");
  if (toggle && nav) {
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
  }

  // Logo marquee: duplicate the list once so the CSS loop is seamless.
  const track = document.getElementById("logo-track");
  if (track) {
    [...track.children].forEach((li) => {
      const copy = li.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      copy.querySelector("img").alt = "";
      track.appendChild(copy);
    });
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Story rows: copy rises in as each card arrives; cards recede as the next one covers them.
  const cards = [...document.querySelectorAll(".story-card")];
  if (cards.length) {
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
      }, { threshold: 0.25 });
      cards.forEach((c) => io.observe(c));
    } else {
      cards.forEach((c) => c.classList.add("is-in"));
    }

    const stacked = window.matchMedia("(min-width: 761px)");
    let ticking = false;
    const update = () => {
      ticking = false;
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (!next || !stacked.matches || reduceMotion.matches) { card.style.transform = ""; card.style.filter = ""; return; }
        const a = card.getBoundingClientRect(), b = next.getBoundingClientRect();
        // 0 while the next card is below, 1 once it fully covers this one.
        const p = Math.min(1, Math.max(0, (a.bottom - b.top) / a.height));
        card.style.transform = `scale(${1 - p * 0.05})`;
        card.style.filter = `brightness(${1 - p * 0.18})`;
      });
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  // Team: each card opens its bio dialog.
  let bioOpener = null;
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-open-bio]");
    const dlg = btn && document.getElementById("bio-" + btn.dataset.openBio);
    if (dlg && typeof dlg.showModal === "function") {
      bioOpener = btn;
      dlg.showModal();
      return;
    }
    const open = e.target.closest(".bio-modal");
    if (open && (e.target.closest("[data-close-bio]") || e.target === open)) open.close();
  });
  document.querySelectorAll(".bio-modal").forEach((d) =>
    d.addEventListener("close", () => { bioOpener?.focus(); bioOpener = null; }));

  // Testimonials: a row of cards to slide through (swipe, trackpad, drag with the mouse,
  // arrow buttons or arrow keys). Each card's panel has a slanted right edge, drawn here.
  const tq = document.getElementById("tq");
  if (tq) {
    const cards = [...tq.querySelectorAll(".tq-card")];
    const narrow = window.matchMedia("(max-width: 760px)");
    const draw = (card) => {
      const panel = card.querySelector(".tq-panel");
      const w = panel.clientWidth, h = panel.clientHeight, r = 22, i = 0.75;
      const s = narrow.matches ? 0 : Math.round(h * 0.17);
      card.style.setProperty("--slant", s + "px");
      const d = s
        ? `M${i + r} ${i}H${w - s}L${w - i} ${h - i}H${i + r}A${r} ${r} 0 0 1 ${i} ${h - i - r}V${i + r}A${r} ${r} 0 0 1 ${i + r} ${i}Z`
        : `M${i + r} ${i}H${w - i - r}A${r} ${r} 0 0 1 ${w - i} ${i + r}V${h - i - r}A${r} ${r} 0 0 1 ${w - i - r} ${h - i}H${i + r}A${r} ${r} 0 0 1 ${i} ${h - i - r}V${i + r}A${r} ${r} 0 0 1 ${i + r} ${i}Z`;
      card.querySelectorAll(".tq-edge path").forEach((p) => p.setAttribute("d", d));
    };
    const drawAll = () => cards.forEach(draw);
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver((entries) => entries.forEach((e) => draw(e.target.closest(".tq-card"))));
      cards.forEach((c) => ro.observe(c.querySelector(".tq-panel")));
    }
    window.addEventListener("resize", drawAll);
    drawAll();

    const stepWidth = () => cards[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(tq).columnGap) || 0);
    const step = (dir) => tq.scrollBy({ left: dir * stepWidth() });
    const prev = document.getElementById("tq-prev");
    const next = document.getElementById("tq-next");
    prev?.addEventListener("click", () => step(-1));
    next?.addEventListener("click", () => step(1));
    tq.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });
    // Arrows switch off at either end, so they never look live while doing nothing.
    const ends = () => {
      const max = tq.scrollWidth - tq.clientWidth;
      if (prev) prev.disabled = tq.scrollLeft <= 4;
      if (next) next.disabled = tq.scrollLeft >= max - 4;
      if (document.activeElement === next && next?.disabled) prev?.focus();
      if (document.activeElement === prev && prev?.disabled) next?.focus();
    };
    tq.addEventListener("scroll", ends, { passive: true });
    window.addEventListener("resize", ends);
    ends();

    // Mouse drag to slide (touch and trackpads already scroll natively).
    let startX = 0, startLeft = 0, dragging = false;
    tq.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true; startX = e.clientX; startLeft = tq.scrollLeft;
      tq.classList.add("is-dragging");
      tq.setPointerCapture(e.pointerId);
    });
    tq.addEventListener("pointermove", (e) => {
      if (dragging) tq.scrollLeft = startLeft - (e.clientX - startX);
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      // Settle on the nearest card, then hand back to scroll-snap.
      const w = stepWidth();
      const target = Math.round(tq.scrollLeft / w) * w;
      tq.classList.remove("is-dragging");
      tq.scrollTo({ left: target, behavior: reduceMotion.matches ? "auto" : "smooth" });
    };
    tq.addEventListener("pointerup", endDrag);
    tq.addEventListener("pointercancel", endDrag);
  }

  // Contact dialog: opened by any [data-open-contact]; Send hands off to the live site's form.
  const modal = document.getElementById("contact-modal");
  if (modal && typeof modal.showModal === "function") {
    let opener = null;
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-open-contact]");
      if (btn) {
        opener = btn;
        modal.showModal();
        modal.querySelector("input")?.focus();
      } else if (e.target.closest("[data-close-contact]") || e.target === modal) {
        modal.close();
      }
    });
    modal.addEventListener("close", () => { opener?.focus(); opener = null; });
    document.getElementById("contact-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      window.open("https://wechange.company/#contact", "_blank", "noopener");
      modal.close();
    });
  }
})();
