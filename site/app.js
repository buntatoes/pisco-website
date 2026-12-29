(() => {
  "use strict";

  const DATA = window.PISCO_ARCHIVE;
  if (!DATA) return;

  const THEME_STORAGE_KEY = "pisco_color_scheme";
  const colorMeta = document.querySelector('meta[name="color-scheme"]');
  const darkMatcher = window.matchMedia("(prefers-color-scheme: dark)");

  const state = {
    factIndex: 0,
    category: "all",
    search: "",
    servings: 2,
    style: "peru",
  };

  const els = {
    announcer: document.getElementById("live-announcer"),
    themeToggle: document.getElementById("theme-toggle"),
    nextFactBtn: document.getElementById("next-fact-btn"),
    spotlightCat: document.getElementById("spotlight-cat"),
    spotlightTitle: document.getElementById("spotlight-title"),
    spotlightText: document.getElementById("spotlight-text"),
    categoryFilters: document.getElementById("category-filters"),
    photoSearch: document.getElementById("photo-search"),
    photoCount: document.getElementById("photo-count"),
    photoGrid: document.getElementById("photo-grid"),
    factsList: document.getElementById("facts-list"),
    servingsRange: document.getElementById("servings-range"),
    servingsDisplay: document.getElementById("servings-display"),
    stylePeruBtn: document.getElementById("style-peru-btn"),
    styleChileBtn: document.getElementById("style-chile-btn"),
    recipeList: document.getElementById("recipe-list"),
    copyRecipeBtn: document.getElementById("copy-recipe-btn"),
    creditsList: document.getElementById("credits-list"),
    dialog: document.getElementById("photo-dialog"),
    dialogMeta: document.getElementById("dialog-meta"),
    dialogTitle: document.getElementById("dialog-title"),
    dialogImg: document.getElementById("dialog-img"),
    dialogFact: document.getElementById("dialog-fact"),
    dialogDetail: document.getElementById("dialog-detail"),
    dialogCredit: document.getElementById("dialog-credit"),
  };

  function announce(msg) {
    if (els.announcer) {
      els.announcer.textContent = msg;
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderCreditHtml(credit) {
    const licensePart = credit.licenseUrl
      ? `<a href="${escapeHtml(credit.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(credit.license)}</a>`
      : escapeHtml(credit.license);
    return `Photo: <a href="${escapeHtml(credit.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(credit.author)}</a> · ${licensePart}`;
  }

  function getStoredTheme() {
    try {
      const val = localStorage.getItem(THEME_STORAGE_KEY);
      return val === "light" || val === "dark" ? val : null;
    } catch (_) {
      return null;
    }
  }

  function getSystemTheme() {
    return darkMatcher.matches ? "dark" : "light";
  }

  function applyThemeMeta(scheme) {
    if (colorMeta) {
      colorMeta.content = scheme ?? "light dark";
    }
  }

  function toggleTheme() {
    const current = getStoredTheme() ?? getSystemTheme();
    const target = current === "dark" ? "light" : "dark";
    const system = getSystemTheme();

    if (target !== system) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, target);
      } catch (_) {}
      applyThemeMeta(target);
      announce(`Switched to ${target} theme`);
    } else {
      try {
        localStorage.removeItem(THEME_STORAGE_KEY);
      } catch (_) {}
      applyThemeMeta(null);
      announce(`Matched system ${system} theme`);
    }
  }

  window.addEventListener("storage", (ev) => {
    if (ev.key === THEME_STORAGE_KEY) {
      applyThemeMeta(getStoredTheme());
    }
  });

  async function nextSpotlightFact() {
    let next = (state.factIndex + 1) % DATA.facts.length;
    try {
      const res = await fetch("/api/fact");
      if (res.ok && (res.headers.get("content-type") || "").includes("application/json")) {
        const payload = await res.json();
        if (payload?.fact?.title && payload?.fact?.fact) {
          els.spotlightCat.textContent = payload.fact.category || "Fact";
          els.spotlightTitle.textContent = payload.fact.title;
          els.spotlightText.textContent = payload.fact.fact;
          state.factIndex = next;
          announce(`Loaded fact: ${payload.fact.title}`);
          return;
        }
      }
    } catch (_) {
      // Static local fallback cycles through DATA.facts.
    }
    const item = DATA.facts[next];
    els.spotlightCat.textContent = "Fact";
    els.spotlightTitle.textContent = item.title;
    els.spotlightText.textContent = item.text;
    state.factIndex = next;
    announce(`Loaded fact: ${item.title}`);
  }

  function renderCategories() {
    const categories = ["all", "Peru", "Chile", "Distillation", "Cocktails"];
    els.categoryFilters.innerHTML = categories
      .map((cat) => {
        const label = cat === "all" ? "All" : cat;
        const pressed = state.category === cat ? "true" : "false";
        return `<button type="button" class="tab-btn" data-cat="${escapeHtml(cat)}" aria-pressed="${pressed}">${escapeHtml(label)}</button>`;
      })
      .join("");

    els.categoryFilters.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.cat || "all";
        renderCategories();
        renderPhotos();
      });
    });
  }

  function filteredPhotos() {
    const q = state.search.trim().toLowerCase();
    return DATA.photos.filter((p) => {
      if (state.category !== "all" && p.category !== state.category) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.location} ${p.category} ${p.fact} ${p.detail}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function openPhotoDialog(photo) {
    els.dialogMeta.textContent = `${photo.category} · ${photo.location}`;
    els.dialogTitle.textContent = photo.title;
    els.dialogImg.src = photo.src;
    els.dialogImg.alt = photo.alt;
    els.dialogFact.textContent = photo.fact;
    els.dialogDetail.textContent = photo.detail;
    els.dialogCredit.innerHTML = `${renderCreditHtml(photo.credit)} (${escapeHtml(photo.credit.changes)})`;
    els.dialog.showModal();
  }

  function renderPhotos() {
    const list = filteredPhotos();
    els.photoCount.textContent = `${list.length} photograph${list.length === 1 ? "" : "s"}`;

    if (list.length === 0) {
      els.photoGrid.innerHTML = `<p class="empty-state">No photographs match that filter. Try clearing the search box or switching to All.</p>`;
      return;
    }

    els.photoGrid.innerHTML = list
      .map(
        (p) => `
          <article class="photo-item">
            <button type="button" class="photo-trigger" data-photo-id="${escapeHtml(p.id)}" aria-label="View larger photograph: ${escapeHtml(p.title)}">
              <img
                src="${escapeHtml(p.src)}"
                alt="${escapeHtml(p.alt)}"
                width="${p.width}"
                height="${p.height}"
                loading="lazy"
              >
            </button>
            <p class="photo-meta">${escapeHtml(p.category)} · ${escapeHtml(p.location)}</p>
            <h3><button type="button" data-photo-id="${escapeHtml(p.id)}">${escapeHtml(p.title)}</button></h3>
            <p class="photo-fact">${escapeHtml(p.fact)}</p>
            <p class="credit-line">${renderCreditHtml(p.credit)}</p>
          </article>
        `
      )
      .join("");

    els.photoGrid.querySelectorAll("button[data-photo-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const photo = DATA.photos.find((item) => item.id === btn.dataset.photoId);
        if (photo) openPhotoDialog(photo);
      });
    });
  }

  function renderFacts() {
    els.factsList.innerHTML = DATA.facts
      .map(
        (f) => `
          <li>
            <div>
              <h3>${escapeHtml(f.title)}</h3>
              <p>${escapeHtml(f.text)}</p>
            </div>
          </li>
        `
      )
      .join("");
  }

  function renderCredits() {
    const entries = [DATA.hero, ...DATA.photos];
    els.creditsList.innerHTML = entries
      .map((item) => {
        const c = item.credit;
        const lic = c.licenseUrl
          ? `<a href="${escapeHtml(c.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.license)}</a>`
          : escapeHtml(c.license);
        return `
          <li>
            <strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(c.author)},
            <a href="${escapeHtml(c.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.sourceTitle)}</a>
            (${lic}). ${escapeHtml(c.changes)}
          </li>
        `;
      })
      .join("");
  }

  function formatAmount(val) {
    return Number.isInteger(val) ? String(val) : val.toFixed(2).replace(/\.?0+$/, "");
  }

  function getScaledRecipe() {
    const n = state.servings;
    const isChile = state.style === "chile";
    return [
      {
        qty: `${formatAmount(n * 3)} oz (${n * 90} mL)`,
        name: isChile ? "Chilean Pisco (Reservado or Especial)" : "Peruvian Pisco (Quebranta or Acholado)",
      },
      {
        qty: `${formatAmount(n)} oz (${n * 30} mL)`,
        name: "Freshly squeezed key lime juice",
      },
      {
        qty: `${formatAmount(n * (isChile ? 0.75 : 1))} oz`,
        name: "Simple syrup (1:1 sugar and water)",
      },
      {
        qty: `${n} egg white${n === 1 ? "" : "s"}`,
        name: "Or roughly 1 oz aquafaba per glass",
      },
      {
        qty: `${n * 3} drops`,
        name: "Angostura aromatic bitters, dotted on the foam",
      },
    ];
  }

  function renderRecipe() {
    const n = state.servings;
    els.servingsDisplay.textContent = `${n} glass${n === 1 ? "" : "es"}`;
    els.stylePeruBtn.setAttribute("aria-pressed", state.style === "peru" ? "true" : "false");
    els.styleChileBtn.setAttribute("aria-pressed", state.style === "chile" ? "true" : "false");

    els.recipeList.innerHTML = getScaledRecipe()
      .map(
        (item) => `
          <li>
            <span class="ingredient-qty">${escapeHtml(item.qty)}</span>
            <span class="ingredient-name">${escapeHtml(item.name)}</span>
          </li>
        `
      )
      .join("");
  }

  function setupDialogFallbacks() {
    els.dialog.addEventListener("close", () => {
      els.dialog.returnValue = "";
    });

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const isOutside = (ev) => {
        const rect = els.dialog.getBoundingClientRect();
        return (
          ev.clientX < rect.left ||
          ev.clientX > rect.right ||
          ev.clientY < rect.top ||
          ev.clientY > rect.bottom
        );
      };
      let pressedOutside = false;
      els.dialog.addEventListener("pointerdown", (ev) => {
        pressedOutside = isOutside(ev);
      });
      els.dialog.addEventListener("pointerup", (ev) => {
        if (pressedOutside && isOutside(ev)) {
          els.dialog.close("backdrop");
        }
        pressedOutside = false;
      });
    }
  }

  function bindEvents() {
    els.themeToggle.addEventListener("click", toggleTheme);
    els.nextFactBtn.addEventListener("click", nextSpotlightFact);

    els.photoSearch.addEventListener("input", () => {
      state.search = els.photoSearch.value;
      renderPhotos();
    });

    els.servingsRange.addEventListener("input", () => {
      state.servings = Number(els.servingsRange.value) || 2;
      renderRecipe();
    });

    els.stylePeruBtn.addEventListener("click", () => {
      state.style = "peru";
      renderRecipe();
    });

    els.styleChileBtn.addEventListener("click", () => {
      state.style = "chile";
      renderRecipe();
    });

    els.copyRecipeBtn.addEventListener("click", async () => {
      const lines = getScaledRecipe().map((item) => `- ${item.qty} ${item.name}`);
      const text = `Pisco Sour (${state.servings} glass${state.servings === 1 ? "" : "es"})\n${lines.join("\n")}`;
      try {
        await navigator.clipboard.writeText(text);
        els.copyRecipeBtn.textContent = "Copied";
        announce("Copied Pisco Sour recipe");
        setTimeout(() => {
          els.copyRecipeBtn.textContent = "Copy recipe";
        }, 1500);
      } catch (_) {}
    });
  }

  renderCategories();
  renderPhotos();
  renderFacts();
  renderRecipe();
  renderCredits();
  setupDialogFallbacks();
  bindEvents();
})();
