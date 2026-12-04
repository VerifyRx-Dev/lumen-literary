import { SERVICES_DATA, FUNNEL_STAGES, getServiceById } from "./services-data.js";

const BRIEF_STORAGE_KEY = "lumen_literary_quote_brief";
const LANG_STORAGE_KEY = "lumen_literary_lang";

const TRANSLATIONS = {
  en: {
    nav_home: "Home",
    nav_services: "Services",
    nav_how: "How It Works",
    nav_about: "About",
    nav_brief: "Quote Brief",
    nav_request: "Request Quote",
    hero_badge: "International Book Discoverability Studio",
    hero_title: "Strategic Visibility for Books That Deserve to Be Found.",
    hero_desc: "Bespoke Goodreads positioning, Amazon category SEO, Pinterest visual discovery, and reader community architecture for authors and illustrators worldwide—tailored via custom quote after manuscript review.",
    hero_cta_primary: "Explore Services & Tiers",
    hero_cta_secondary: "How Custom Quotes Work",
    drawer_title: "Your Quote Brief",
    drawer_empty: "Your quote brief is currently empty. Add services and preferred tiers from any page to build a tailored scope.",
    drawer_cta: "Continue to Custom Quote Request",
    footer_tagline: "Editorial-grade book marketing, search positioning, and organic reader discovery for authors and illustrators globally."
  },
  fr: {
    nav_home: "Accueil",
    nav_services: "Services",
    nav_how: "Fonctionnement",
    nav_about: "À propos",
    nav_brief: "Dossier Devis",
    nav_request: "Demander un Devis",
    hero_badge: "Studio International de Découvrabilité Littéraire",
    hero_title: "Une Visibilité Stratégique pour les Livres Qui Méritent d'Être Découverts.",
    hero_desc: "Positionnement Goodreads sur mesure, SEO Amazon, découverte visuelle Pinterest et architecture communautaire pour auteurs et illustrateurs dans le monde entier—sur devis personnalisé après étude.",
    hero_cta_primary: "Explorer les Services",
    hero_cta_secondary: "Comment Fonctionne le Devis",
    drawer_title: "Votre Dossier de Devis",
    drawer_empty: "Votre dossier est vide. Ajoutez des services et niveaux souhaités pour composer votre demande sur mesure.",
    drawer_cta: "Finaliser la Demande de Devis",
    footer_tagline: "Marketing éditorial, référencement littéraire et découverte organique de lecteurs pour auteurs et illustrateurs internationaux."
  },
  es: {
    nav_home: "Inicio",
    nav_services: "Servicios",
    nav_how: "Cómo Funciona",
    nav_about: "Nosotros",
    nav_brief: "Solicitud",
    nav_request: "Pedir Cotización",
    hero_badge: "Estudio Internacional de Visibilidad Editorial",
    hero_title: "Visibilidad Estratégica para Libros Que Merecen Ser Descubiertos.",
    hero_desc: "Posicionamiento en Goodreads, SEO en Amazon, descubrimiento visual en Pinterest y comunidades lectoras para autores e ilustradores en todo el mundo—mediante cotización personalizada.",
    hero_cta_primary: "Explorar Servicios",
    hero_cta_secondary: "Cómo Funciona el Proceso",
    drawer_title: "Tu Resumen de Cotización",
    drawer_empty: "Tu resumen está vacío. Agrega servicios y niveles desde cualquier página para preparar tu propuesta.",
    drawer_cta: "Continuar a Solicitud de Cotización",
    footer_tagline: "Marketing literario de precisión, SEO editorial y descubrimiento orgánico de lectores para autores e ilustradores."
  },
  de: {
    nav_home: "Startseite",
    nav_services: "Leistungen",
    nav_how: "Ablauf",
    nav_about: "Über Uns",
    nav_brief: "Anfragekorb",
    nav_request: "Angebot Anfordern",
    hero_badge: "Internationales Studio für Buch-Sichtbarkeit",
    hero_title: "Strategische Sichtbarkeit für Bücher, die Entdeckt Werden Verdienen.",
    hero_desc: "Maßgeschneiderte Goodreads-Positionierung, Amazon-Kategorie-SEO, Pinterest-Discovery und Leser-Community-Strategien für Autoren und Illustratoren weltweit—mit individuellem Angebot nach Prüfung.",
    hero_cta_primary: "Leistungen Entdecken",
    hero_cta_secondary: "So Funktioniert die Anfrage",
    drawer_title: "Ihre Angebotsübersicht",
    drawer_empty: "Ihre Übersicht ist noch leer. Fügen Sie Leistungen und gewünschte Stufen hinzu, um ein individuelles Angebot anzufordern.",
    drawer_cta: "Weiter zur Angebotsanfrage",
    footer_tagline: "Redaktionelles Buchmarketing, Suchmaschinen-Positionierung und organische Leser-Gewinnung für Autoren und Illustratoren weltweit."
  }
};

export function getQuoteBrief() {
  try {
    const raw = localStorage.getItem(BRIEF_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveQuoteBrief(items) {
  localStorage.setItem(BRIEF_STORAGE_KEY, JSON.stringify(items));
  updateBriefUI();
}

export function addToQuoteBrief(serviceId, tier = "standard", openDrawer = true) {
  const service = getServiceById(serviceId);
  if (!service) return;
  const normalizedTier = ["basic", "standard", "premium"].includes(tier) ? tier : "standard";
  const items = getQuoteBrief();
  const existingIndex = items.findIndex((item) => item.serviceId === serviceId);

  if (existingIndex >= 0) {
    items[existingIndex].tier = normalizedTier;
  } else {
    items.push({
      serviceId: service.id,
      title: service.title,
      tier: normalizedTier,
      turnaround: service.tiers[normalizedTier].turnaround
    });
  }

  saveQuoteBrief(items);
  if (openDrawer) {
    openBriefDrawer();
  }
}

export function updateBriefItemTier(serviceId, newTier) {
  const service = getServiceById(serviceId);
  if (!service || !service.tiers[newTier]) return;
  const items = getQuoteBrief().map((item) => {
    if (item.serviceId === serviceId) {
      return {
        ...item,
        tier: newTier,
        turnaround: service.tiers[newTier].turnaround
      };
    }
    return item;
  });
  saveQuoteBrief(items);
}

export function removeFromQuoteBrief(serviceId) {
  const items = getQuoteBrief().filter((item) => item.serviceId !== serviceId);
  saveQuoteBrief(items);
}

export function clearQuoteBrief() {
  saveQuoteBrief([]);
}

export function openBriefDrawer() {
  const backdrop = document.getElementById("briefDrawerBackdrop");
  const drawer = document.getElementById("briefDrawer");
  if (backdrop && drawer) {
    backdrop.classList.add("open");
    drawer.classList.add("open");
    document.body.style.overflow = "hidden";
  }
}

export function closeBriefDrawer() {
  const backdrop = document.getElementById("briefDrawerBackdrop");
  const drawer = document.getElementById("briefDrawer");
  if (backdrop && drawer) {
    backdrop.classList.remove("open");
    drawer.classList.remove("open");
    document.body.style.overflow = "";
  }
}

export function openAnatomyModal(serviceId) {
  const service = getServiceById(serviceId);
  const backdrop = document.getElementById("anatomyModalBackdrop");
  const content = document.getElementById("anatomyModalContent");
  if (!service || !backdrop || !content) return;

  const rowsHtml = service.anatomy.rows
    .map(
      (row) => `
      <tr>
        <td><strong>${row.section}</strong></td>
        <td>${row.receive}</td>
        <td>${row.purpose}</td>
      </tr>
    `
    )
    .join("");

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:16px;">
      <div>
        <span class="badge badge-gold" style="margin-bottom:10px;">Deliverable Anatomy</span>
        <h3 style="margin-bottom:6px;">${service.title}</h3>
        <p style="font-size:0.9rem;color:var(--accent-primary);font-weight:600;">${service.anatomy.format}</p>
      </div>
      <button type="button" id="closeAnatomyModalBtn" class="btn btn-secondary btn-sm" aria-label="Close modal">Close</button>
    </div>
    <p style="margin-bottom:16px;font-size:0.95rem;">${service.anatomy.summary}</p>
    <div style="overflow-x:auto;">
      <table class="anatomy-table">
        <thead>
          <tr>
            <th>Deliverable Module</th>
            <th>What You Receive</th>
            <th>Strategic Purpose</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-top:24px;padding-top:18px;border-top:1px solid var(--border-subtle);">
      <span style="font-size:0.85rem;color:var(--text-secondary);">Custom Quote After Review &bull; Available in Basic, Standard &amp; Premium</span>
      <button type="button" id="modalAddBriefBtn" class="btn btn-primary btn-sm">Add Standard Tier to Quote Brief</button>
    </div>
  `;

  backdrop.classList.add("open");
  document.body.style.overflow = "hidden";

  document.getElementById("closeAnatomyModalBtn")?.addEventListener("click", closeAnatomyModal);
  document.getElementById("modalAddBriefBtn")?.addEventListener("click", () => {
    closeAnatomyModal();
    addToQuoteBrief(service.id, "standard", true);
  });
}

export function closeAnatomyModal() {
  const backdrop = document.getElementById("anatomyModalBackdrop");
  if (backdrop) {
    backdrop.classList.remove("open");
    document.body.style.overflow = "";
  }
}

export function updateBriefUI() {
  const items = getQuoteBrief();
  const countBadges = document.querySelectorAll(".brief-count");
  countBadges.forEach((el) => {
    el.textContent = String(items.length);
  });

  const drawerBody = document.getElementById("briefDrawerBody");
  const drawerFooter = document.getElementById("briefDrawerFooter");
  if (!drawerBody || !drawerFooter) return;

  const lang = getCurrentLanguage();
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;

  if (items.length === 0) {
    drawerBody.innerHTML = `
      <div class="glass-card" style="text-align:center;padding:32px 20px;">
        <p style="margin-bottom:18px;">${dict.drawer_empty}</p>
        <a href="services.html" class="btn btn-outline-gold btn-sm">${dict.hero_cta_primary}</a>
      </div>
    `;
    drawerFooter.innerHTML = `
      <div style="font-size:0.83rem;color:var(--text-muted);text-align:center;">
        No upfront payment required. Every quote is tailored after reviewing your book.
      </div>
    `;
    return;
  }

  drawerBody.innerHTML = items
    .map((item) => {
      const service = getServiceById(item.serviceId);
      const turnaround = service ? service.tiers[item.tier]?.turnaround : item.turnaround;
      return `
        <div class="brief-item-card">
          <div style="flex:1;">
            <div style="font-weight:600;color:var(--text-primary);font-size:0.95rem;margin-bottom:6px;">${item.title}</div>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px;">
              <select class="form-control brief-tier-select" data-service-id="${item.serviceId}" style="width:auto;padding:5px 10px;font-size:0.8rem;">
                <option value="basic" ${item.tier === "basic" ? "selected" : ""}>Basic Tier</option>
                <option value="standard" ${item.tier === "standard" ? "selected" : ""}>Standard Tier</option>
                <option value="premium" ${item.tier === "premium" ? "selected" : ""}>Premium Tier</option>
              </select>
              <span class="badge badge-sky">${turnaround}</span>
            </div>
            <div style="font-size:0.8rem;color:var(--text-muted);">Pricing: Custom Quote After Review</div>
          </div>
          <button type="button" class="brief-remove-btn" data-service-id="${item.serviceId}" aria-label="Remove service" style="color:var(--text-muted);font-size:0.82rem;padding:4px 8px;">Remove</button>
        </div>
      `;
    })
    .join("");

  drawerBody.querySelectorAll(".brief-tier-select").forEach((select) => {
    select.addEventListener("change", (e) => {
      updateBriefItemTier(e.target.dataset.serviceId, e.target.value);
    });
  });

  drawerBody.querySelectorAll(".brief-remove-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      removeFromQuoteBrief(e.currentTarget.dataset.serviceId);
    });
  });

  drawerFooter.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;font-size:0.86rem;">
      <span style="color:var(--text-secondary);">Selected Scope:</span>
      <strong style="color:var(--accent-primary);">${items.length} Service${items.length > 1 ? "s" : ""} &bull; Custom Quote</strong>
    </div>
    <a href="checkout.html" class="btn btn-primary btn-full">${dict.drawer_cta}</a>
  `;
}

export function getCurrentLanguage() {
  const saved = localStorage.getItem(LANG_STORAGE_KEY);
  return TRANSLATIONS[saved] ? saved : "en";
}

export function applyLanguage(langCode) {
  const code = TRANSLATIONS[langCode] ? langCode : "en";
  localStorage.setItem(LANG_STORAGE_KEY, code);
  document.documentElement.lang = code;

  document.querySelectorAll(".lang-select").forEach((sel) => {
    sel.value = code;
  });

  const dict = TRANSLATIONS[code];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) {
      el.textContent = dict[key];
    }
  });

  updateBriefUI();
}

function initNavigationAndDrawers() {
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const closeMobileDrawerBtn = document.getElementById("closeMobileDrawerBtn");

  mobileMenuBtn?.addEventListener("click", () => {
    mobileDrawer?.classList.add("open");
    document.body.style.overflow = "hidden";
  });

  const closeMobile = () => {
    mobileDrawer?.classList.remove("open");
    document.body.style.overflow = "";
  };

  closeMobileDrawerBtn?.addEventListener("click", closeMobile);
  mobileDrawer?.addEventListener("click", (e) => {
    if (e.target === mobileDrawer) closeMobile();
  });

  document.querySelectorAll(".open-brief-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeMobile();
      openBriefDrawer();
    });
  });

  document.getElementById("closeBriefDrawerBtn")?.addEventListener("click", closeBriefDrawer);
  document.getElementById("briefDrawerBackdrop")?.addEventListener("click", closeBriefDrawer);

  document.getElementById("anatomyModalBackdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "anatomyModalBackdrop") closeAnatomyModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeBriefDrawer();
      closeAnatomyModal();
      closeMobile();
    }
  });

  document.querySelectorAll(".lang-select").forEach((select) => {
    select.addEventListener("change", (e) => {
      applyLanguage(e.target.value);
    });
  });
}

function initScrollReveal() {
  const elements = document.querySelectorAll(".reveal");
  if (!elements.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  elements.forEach((el) => observer.observe(el));
}

function initVisibilityMatcher() {
  const matcherRoot = document.getElementById("visibilityMatcher");
  if (!matcherRoot) return;

  const state = {
    role: "fiction",
    stage: "published",
    goal: "trust"
  };

  const resultPanel = document.getElementById("matcherResultPanel");

  function renderMatcherRecommendations() {
    if (!resultPanel) return;

    const scored = SERVICES_DATA.map((service) => {
      let score = 0;
      if (service.idealFor.includes(state.role)) score += 2;
      if (service.idealFor.includes(state.stage)) score += 2;
      if (service.idealFor.includes(state.goal)) score += 3;
      return { service, score };
    })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const recommendedTier = state.stage === "backlist" ? "premium" : "standard";

    resultPanel.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px;">
        <div>
          <span class="badge badge-gold">Tailored Discovery Blueprint</span>
          <h3 style="margin-top:8px;">Recommended Services for Your Book</h3>
        </div>
        <button type="button" id="matcherAddAllBtn" class="btn btn-primary btn-sm">Add All 3 to Quote Brief</button>
      </div>
      <div class="grid-3">
        ${scored
          .map(
            ({ service }) => `
          <div class="glass-card" style="display:flex;flex-direction:column;justify-content:space-between;padding:22px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
                <span class="badge badge-sky">${service.tiers[recommendedTier].turnaround}</span>
                <span style="font-size:0.78rem;color:var(--accent-primary);font-weight:600;text-transform:uppercase;">${recommendedTier} Tier</span>
              </div>
              <h3 style="font-size:1.25rem;margin-bottom:8px;">${service.title}</h3>
              <p style="font-size:0.9rem;margin-bottom:16px;">${service.tagline}</p>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;padding-top:14px;border-top:1px solid var(--border-subtle);">
              <button type="button" class="btn btn-primary btn-sm matcher-add-single" data-service-id="${service.id}" data-tier="${recommendedTier}">Add to Quote Brief</button>
              <button type="button" class="btn btn-secondary btn-sm matcher-anatomy-btn" data-service-id="${service.id}">Inspect Deliverable Anatomy</button>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;

    resultPanel.querySelectorAll(".matcher-add-single").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        addToQuoteBrief(e.currentTarget.dataset.serviceId, e.currentTarget.dataset.tier, true);
      });
    });

    resultPanel.querySelectorAll(".matcher-anatomy-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        openAnatomyModal(e.currentTarget.dataset.serviceId);
      });
    });

    document.getElementById("matcherAddAllBtn")?.addEventListener("click", () => {
      scored.forEach(({ service }, index) => {
        addToQuoteBrief(service.id, recommendedTier, index === scored.length - 1);
      });
    });
  }

  matcherRoot.querySelectorAll(".matcher-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const group = chip.dataset.group;
      const value = chip.dataset.value;
      if (!group || !value) return;

      state[group] = value;
      matcherRoot.querySelectorAll(`.matcher-chip[data-group="${group}"]`).forEach((btn) => {
        btn.classList.toggle("selected", btn === chip);
      });
      renderMatcherRecommendations();
    });
  });

  renderMatcherRecommendations();
}

function initDiscoveryFunnel() {
  const funnelTabs = document.getElementById("funnelTabs");
  const funnelContent = document.getElementById("funnelContent");
  if (!funnelTabs || !funnelContent) return;

  function renderStage(stageId) {
    const stage = FUNNEL_STAGES.find((item) => item.id === stageId) || FUNNEL_STAGES[0];

    funnelTabs.querySelectorAll(".funnel-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.stage === stage.id);
    });

    const relatedServices = stage.serviceIds
      .map((id) => getServiceById(id))
      .filter(Boolean);

    funnelContent.innerHTML = `
      <div class="glass-card" style="padding:32px;">
        <div class="grid-2" style="align-items:start;">
          <div>
            <span class="badge badge-gold" style="margin-bottom:12px;">${stage.step}</span>
            <h3 style="margin-bottom:12px;">${stage.title}</h3>
            <p style="margin-bottom:18px;">${stage.summary}</p>
            <div style="font-size:0.85rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-primary);margin-bottom:10px;">Key Discoverability Outcomes</div>
            <ul class="deliverable-list">
              ${stage.metrics
                .map(
                  (metric) => `
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  <span>${metric}</span>
                </li>
              `
                )
                .join("")}
            </ul>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div style="font-size:0.85rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--accent-primary);">Core Services for This Stage</div>
            ${relatedServices
              .map(
                (service) => `
              <div style="padding:18px;border-radius:var(--radius-sm);background:var(--bg-primary);border:1px solid var(--border-subtle);">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
                  <strong style="color:var(--text-primary);font-size:1rem;">${service.title}</strong>
                  <span class="badge badge-sky">${service.tiers.standard.turnaround}</span>
                </div>
                <p style="font-size:0.88rem;margin-bottom:12px;">${service.shortDesc}</p>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                  <button type="button" class="btn btn-primary btn-sm funnel-add-btn" data-service-id="${service.id}">Add to Quote Brief</button>
                  <button type="button" class="btn btn-secondary btn-sm funnel-anatomy-btn" data-service-id="${service.id}">Preview Deliverable</button>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      </div>
    `;

    funnelContent.querySelectorAll(".funnel-add-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        addToQuoteBrief(e.currentTarget.dataset.serviceId, "standard", true);
      });
    });

    funnelContent.querySelectorAll(".funnel-anatomy-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        openAnatomyModal(e.currentTarget.dataset.serviceId);
      });
    });
  }

  funnelTabs.querySelectorAll(".funnel-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      renderStage(tab.dataset.stage);
    });
  });

  renderStage("discovery");
}

window.LumenApp = {
  addToQuoteBrief,
  openBriefDrawer,
  closeBriefDrawer,
  openAnatomyModal,
  closeAnatomyModal,
  getQuoteBrief,
  clearQuoteBrief
};

document.addEventListener("DOMContentLoaded", () => {
  initNavigationAndDrawers();
  applyLanguage(getCurrentLanguage());
  initScrollReveal();
  initVisibilityMatcher();
  initDiscoveryFunnel();
});