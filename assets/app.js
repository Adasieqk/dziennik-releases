// Dziennik — interakcje strony: wersja z GitHuba, zegar w telefonach, trasa po ekranach, motywy i akcenty.
(() => {
  /* ---------- Wersja, rozmiar i data wydania (publiczne repo wydań) ---------- */
  const RELEASE_API = "https://api.github.com/repos/Adasieqk/dziennik-releases/releases/latest";
  const lang = (document.documentElement.lang || "pl").toLowerCase().slice(0, 2);

  const apply = (selector, value) => {
    if (!value) return;
    document.querySelectorAll(selector).forEach((el) => {
      el.textContent = value;
    });
  };

  const formatSize = (bytes) => {
    const mb = (bytes / 1048576).toFixed(1);
    return (lang === "pl" ? mb.replace(".", ",") : mb) + " MB";
  };

  const formatDate = (iso) => {
    try {
      return new Intl.DateTimeFormat(lang === "pl" ? "pl-PL" : "en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(iso));
    } catch {
      return "";
    }
  };

  fetch(RELEASE_API, { headers: { Accept: "application/vnd.github+json" } })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
    .then((release) => {
      const match = /(\d+(?:\.\d+)+)/.exec(release.name || "") || /(\d+(?:\.\d+)+)/.exec(release.tag_name || "");
      const asset = (release.assets || []).find((a) => /\.apk$/i.test(a.name || ""));

      apply("[data-rel-version]", match ? match[1] : "");
      apply("[data-rel-size]", asset ? formatSize(asset.size) : "");
      apply("[data-rel-date]", release.published_at ? formatDate(release.published_at) : "");
    })
    .catch(() => {
      // zostają wartości wpisane w HTML
    });

  /* ---------- Trasa: klikalne zakładki i lista funkcji ---------- */
  const tour = document.querySelector("[data-tour]");
  if (tour) {
    const panes = tour.querySelectorAll("[data-screen-pane]");
    const buttons = tour.querySelectorAll("[data-screen-btn]");

    const showScreen = (id) => {
      panes.forEach((pane) => {
        pane.hidden = pane.dataset.screenPane !== id;
      });
      buttons.forEach((btn) => {
        const on = btn.dataset.screenBtn === id;
        if (btn.classList.contains("app-tab")) {
          btn.classList.toggle("on", on);
          btn.setAttribute("aria-selected", on ? "true" : "false");
        } else {
          btn.classList.toggle("is-active", on);
          btn.setAttribute("aria-pressed", on ? "true" : "false");
        }
      });
    };

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => showScreen(btn.dataset.screenBtn));
    });
  }

  /* ---------- Motywy i akcenty w podglądzie ---------- */
  const showcase = document.querySelector("[data-showcase]");
  if (showcase) {
    const device = showcase.querySelector("[data-theme-device]");
    const themeButtons = Array.from(showcase.querySelectorAll("[data-theme-btn]"));
    const themes = themeButtons.map((btn) => btn.dataset.themeBtn);
    const accentButtons = Array.from(showcase.querySelectorAll("[data-accent]"));
    let themeIndex = themes.indexOf(device.dataset.theme || "dark");
    if (themeIndex < 0) themeIndex = 0;

    const setTheme = (id) => {
      const next = themes.indexOf(id);
      if (next < 0) return;
      themeIndex = next;
      device.dataset.theme = id;
      themeButtons.forEach((btn) => {
        const on = btn.dataset.themeBtn === id;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    };

    const stepTheme = (delta) => {
      setTheme(themes[(themeIndex + delta + themes.length) % themes.length]);
    };

    themeButtons.forEach((btn) => {
      btn.addEventListener("click", () => setTheme(btn.dataset.themeBtn));
    });

    const prev = showcase.querySelector("[data-theme-prev]");
    const next = showcase.querySelector("[data-theme-next]");
    if (prev) prev.addEventListener("click", () => stepTheme(-1));
    if (next) next.addEventListener("click", () => stepTheme(1));

    // strzałki klawiatury na strzałkach i przyciskach motywu
    showcase.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest(".showcase, .seg")) return;
      event.preventDefault();
      stepTheme(event.key === "ArrowLeft" ? -1 : 1);
    });

    // przesuwanie palcem po telefonie
    const stage = showcase.querySelector(".showcase-stage");
    if (stage) {
      let startX = null;
      stage.addEventListener(
        "touchstart",
        (event) => {
          startX = event.touches[0].clientX;
        },
        { passive: true }
      );
      stage.addEventListener(
        "touchend",
        (event) => {
          if (startX === null) return;
          const dx = event.changedTouches[0].clientX - startX;
          startX = null;
          if (Math.abs(dx) > 40) stepTheme(dx < 0 ? 1 : -1);
        },
        { passive: true }
      );
    }

    const applyAccent = (hex) => {
      if (!hex) return;
      device.style.setProperty("--primary", hex);
      const raw = hex.replace("#", "");
      const r = parseInt(raw.slice(0, 2), 16);
      const g = parseInt(raw.slice(2, 4), 16);
      const b = parseInt(raw.slice(4, 6), 16);
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      device.style.setProperty("--on-primary", luminance > 0.55 ? "#1A1406" : "#FFFFFF");

      accentButtons.forEach((btn) => {
        const on = btn.dataset.accent.toUpperCase() === hex.toUpperCase();
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    };

    accentButtons.forEach((btn) => {
      btn.addEventListener("click", () => applyAccent(btn.dataset.accent));
    });

    setTheme(themes[themeIndex]);
    const initialAccent = accentButtons.find((btn) => btn.classList.contains("is-active")) || accentButtons[0];
    if (initialAccent) applyAccent(initialAccent.dataset.accent);
  }
})();
