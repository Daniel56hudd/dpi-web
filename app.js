// DPI Website Interactions — Dan Performance Institute

(() => {
  // 1. Hero Cinema Promo Video Overlay + Motion Lab / Full-Stack Reel Switcher
  const video = document.getElementById("promoVideo");
  const overlay = document.getElementById("videoOverlay");
  const overlayLabel = document.getElementById("videoOverlayLabel");
  const heroTrigger = document.getElementById("heroPlayTrigger");
  const fileLabel = document.getElementById("cinemaFileLabel");
  const descLabel = document.getElementById("cinemaDescLabel");
  const reelBtns = document.querySelectorAll(".cinema-reel-btn");

  const REELS = {
    motion: {
      src: "assets/video/dpi-motion-lab.mp4",
      poster: "assets/video/dpi-motion-lab-poster.jpg",
      file: "DPI_MOTION_LAB_2026.MP4",
      desc: "1080P · EXPLODED PLATES · 3D SWING · BALL FLIGHT",
      overlay: "PLAY DPI MOTION LAB REEL · 1080P",
    },
    v3c: {
      src: "assets/video/dpi-v3c-keynote.mp4",
      poster: "assets/video/dpi-v3c-keynote-poster.jpg",
      file: "DPI_FORCE_PLATE_V3C_KEYNOTE.MP4",
      desc: "1080P · CIRCULAR MODULAR ALUMINUM POD EXPLODED REVEAL",
      overlay: "PLAY FORCE PLATE V3-C KEYNOTE · 0:15",
    },
    ghost: {
      src: "assets/video/dpi-posture-ghost.mp4",
      poster: "assets/video/dpi-posture-ghost-poster.jpg",
      file: "DPI_BEFORE_AFTER_POSTURE_GHOST.MP4",
      desc: "1080P · DEC 21 VS DEC 24 · -5.6° LOSS OF POSTURE",
      overlay: "PLAY BEFORE / AFTER POSTURE GHOST",
    },
    bag: {
      src: "assets/video/dpi-full-bag-flight.mp4",
      poster: "assets/video/dpi-full-bag-flight-poster.jpg",
      file: "DPI_FULL_BAG_3D_FLIGHT.MP4",
      desc: "1080P · 8 CLUBS (4i → LW) · 207 MEASURED SHOTS",
      overlay: "PLAY FULL-BAG 3D BALL FLIGHT",
    },
    promo: {
      src: "assets/dpi-promo-2026.mp4?v=2",
      poster: "assets/promo-poster.jpg?v=2",
      file: "DPI_PROMO_2026.MP4",
      desc: "1080P · FULL AUDIO · SYSTEM OVERVIEW",
      overlay: "PLAY DPI 2026 FILM (AUDIO) · 0:54",
    },
  };

  reelBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.reel;
      const cfg = REELS[key];
      if (!cfg || !video) return;
      reelBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.style.borderColor = on ? "rgba(255,213,74,0.45)" : "";
        b.style.color = on ? "#ffd54a" : "";
      });
      video.pause();
      video.poster = cfg.poster;
      const srcEl = video.querySelector("source");
      if (srcEl) srcEl.src = cfg.src;
      video.src = cfg.src;
      video.load();
      if (fileLabel) fileLabel.textContent = cfg.file;
      if (descLabel) descLabel.textContent = cfg.desc;
      if (overlayLabel) overlayLabel.textContent = cfg.overlay;
      overlay?.classList.remove("hidden");
    });
  });

  const startPromo = () => {
    if (!video) return;
    overlay?.classList.add("hidden");
    video.scrollIntoView({ behavior: "smooth", block: "center" });
    video.play().catch(() => {});
  };

  overlay?.addEventListener("click", startPromo);
  heroTrigger?.addEventListener("click", startPromo);
  video?.addEventListener("play", () => overlay?.classList.add("hidden"));
  video?.addEventListener("ended", () => overlay?.classList.remove("hidden"));

  // 2. Interactive 3D Explorer scroll-capture guard
  const guard = document.getElementById("explorerGuard");
  const activateBtn = document.getElementById("activate3dBtn");
  const explorerWrap = document.getElementById("explorerWrap");

  activateBtn?.addEventListener("click", () => {
    guard?.classList.add("active");
  });

  // Restore scroll guard when clicking outside or pressing Esc
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      guard?.classList.remove("active");
      closeLightbox();
    }
  });
  explorerWrap?.addEventListener("mouseleave", () => {
    // Keep interactive while mouse stays inside; clicking outside page scroll stays smooth
  });

  // 3. Hardware R&D Revision Tabs
  const tabs = document.querySelectorAll(".hw-tab");
  const panels = document.querySelectorAll(".hw-panel");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      tabs.forEach((t) => {
        const isOn = t === tab;
        t.classList.toggle("active", isOn);
        t.setAttribute("aria-selected", String(isOn));
      });
      panels.forEach((p) => {
        const isOn = p.dataset.panel === target;
        p.classList.toggle("active", isOn);
        if (isOn) p.classList.add("in");
      });
    });
  });

  // 4. Fullscreen Blueprint / Tech Lightbox
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightboxImg");
  const lbCap = document.getElementById("lightboxCaption");
  const lbClose = document.getElementById("lightboxClose");

  const openLightbox = (src, caption) => {
    if (!lightbox || !lbImg) return;
    lbImg.src = src;
    lbImg.alt = caption || "";
    if (lbCap) lbCap.textContent = caption || "";
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  document.querySelectorAll(".lightbox-trigger").forEach((el) => {
    el.addEventListener("click", () => {
      const src = el.getAttribute("data-src");
      const cap = el.getAttribute("data-caption");
      if (src) openLightbox(src, cap);
    });
  });

  lbClose?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // 5. Scroll Reveal Observer
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }
})();
