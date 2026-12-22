// DPI Website Interactions — Dan Performance Institute

(() => {
  // 1. Hero Cinema Promo Video Overlay
  const video = document.getElementById("promoVideo");
  const overlay = document.getElementById("videoOverlay");
  const heroTrigger = document.getElementById("heroPlayTrigger");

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
