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

  // Testimonials: prev/next buttons and arrow keys move one card.
  const tq = document.getElementById("tq");
  if (tq) {
    const step = (dir) => {
      const card = tq.querySelector(".quote");
      const gap = parseFloat(getComputedStyle(tq).columnGap) || 0;
      tq.scrollBy({ left: dir * (card ? card.getBoundingClientRect().width + gap : 320) });
    };
    const prev = document.getElementById("tq-prev");
    const next = document.getElementById("tq-next");
    prev?.addEventListener("click", () => step(-1));
    next?.addEventListener("click", () => step(1));
    // Arrows switch off at either end, so they never look live while doing nothing.
    const ends = () => {
      const max = tq.scrollWidth - tq.clientWidth;
      if (prev) prev.disabled = tq.scrollLeft <= 4;
      if (next) next.disabled = tq.scrollLeft >= max - 4;
      // Keep keyboard focus on a live arrow instead of losing it with the disabled one.
      if (document.activeElement === next && next.disabled) prev?.focus();
      if (document.activeElement === prev && prev.disabled) next?.focus();
    };
    tq.addEventListener("scroll", ends, { passive: true });
    window.addEventListener("resize", ends);
    ends();
    tq.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });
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
