import { SERVICES_DATA, getServiceById } from "./services-data.js";
import { addToQuoteBrief, openAnatomyModal } from "./main.js";

const tierSelections = {};
SERVICES_DATA.forEach((service) => {
  tierSelections[service.id] = "standard";
});

let activeCategory = "all";

const CATEGORY_MAP = {
  all: () => true,
  goodreads: (s) =>
    s.id === "goodreads-profile-optimization" || s.id === "goodreads-listopia-placement",
  search: (s) =>
    s.id === "amazon-book-page-seo" || s.id === "pinterest-visual-book-seo",
  community: (s) =>
    s.id === "book-club-outreach-architecture" ||
    s.id === "author-newsletter-reader-funnel" ||
    s.id === "community-seeding-reddit-quora-social"
};

const COMPARISON_DATA = {
  strategic: {
    badge: "Lumen Literary Methodology",
    badgeClass: "badge-gold",
    title: "Strategic Reader Discoverability & Search Alignment",
    subtitle: "Built around platform search signals, reader psychology, and durable literary proof.",
    points: [
      {
        label: "Metadata & Search Intent",
        detail: "Maps exact Amazon KDP backend phrases, BISAC paths, and Pinterest keywords readers actively search before purchasing."
      },
      {
        label: "Curated Social Proof",
        detail: "Consolidates Goodreads editions, aligns comparable-title shelves, and targets authentic Listopia reading lists."
      },
      {
        label: "Owned Reader Relationships",
        detail: "Converts book finishers into direct newsletter subscribers and equips book clubs with turn-key discussion kits."
      },
      {
        label: "100% Platform Compliant",
        detail: "Zero bots, zero paid review schemes, and strict adherence to Amazon, Goodreads, and Reddit community guidelines."
      }
    ]
  },
  generic: {
    badge: "Typical Mass-Blast Promotion",
    badgeClass: "badge-danger",
    title: "Generic Link Drops & Vanity Metric Packages",
    subtitle: "Short-lived noise that ignores how readers actually discover and evaluate books.",
    points: [
      {
        label: "Untargeted Link Spam",
        detail: "Drops book links into disengaged promo feeds where readers scroll past without genre context or trust signals."
      },
      {
        label: "Broken Storefront Foundations",
        detail: "Drives traffic to unoptimized book pages with split Goodreads editions, weak retail HTML blurbs, and mismatched categories."
      },
      {
        label: "Rented Attention Only",
        detail: "Leaves the author with zero email subscribers, zero book club kits, and zero compounding search assets once the post fades."
      },
      {
        label: "Account & Reputation Risk",
        detail: "Relies on aggressive self-promotion or artificial voting spikes that trigger subreddit bans and platform penalties."
      }
    ]
  }
};

function renderServicesGrid() {
  const grid = document.getElementById("servicesCatalogGrid");
  if (!grid) return;

  const filterFn = CATEGORY_MAP[activeCategory] || CATEGORY_MAP.all;
  const filteredServices = SERVICES_DATA.filter(filterFn);

  grid.innerHTML = filteredServices
    .map((service) => {
      const selectedTierKey = tierSelections[service.id] || "standard";
      const tierObj = service.tiers[selectedTierKey];

      const deliverablesHtml = tierObj.deliverables
        .map(
          (item) => `
          <li>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${item}</span>
          </li>
        `
        )
        .join("");

      return `
        <article class="glass-card" data-service-card="${service.id}" style="display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
              <span class="badge badge-gold">${service.category}</span>
              <span class="badge badge-sky" data-turnaround-badge>${tierObj.turnaround}</span>
            </div>

            <h3 style="margin-bottom:8px;">${service.title}</h3>
            <p style="font-size:0.93rem;margin-bottom:14px;">${service.tagline}</p>

            <div class="tier-tabs" role="tablist" aria-label="Select Tier for ${service.title}">
              <button type="button" class="tier-tab-btn ${selectedTierKey === "basic" ? "active" : ""}" data-service-id="${service.id}" data-tier="basic">Basic</button>
              <button type="button" class="tier-tab-btn ${selectedTierKey === "standard" ? "active" : ""}" data-service-id="${service.id}" data-tier="standard">Standard</button>
              <button type="button" class="tier-tab-btn ${selectedTierKey === "premium" ? "active" : ""}" data-service-id="${service.id}" data-tier="premium">Premium</button>
            </div>

            <div class="service-card-meta">
              <span>Selected Scope: <strong style="color:var(--text-primary);text-transform:capitalize;" data-tier-label>${tierObj.name} Tier</strong></span>
              <span style="color:var(--accent-primary);font-weight:600;">Custom Quote After Review</span>
            </div>

            <ul class="deliverable-list" data-deliverable-list>
              ${deliverablesHtml}
            </ul>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;padding-top:16px;border-top:1px solid var(--border-subtle);">
            <button type="button" class="btn btn-primary btn-full add-service-brief-btn" data-service-id="${service.id}">
              Add ${tierObj.name} Tier to Quote Brief
            </button>
            <button type="button" class="btn btn-secondary btn-full inspect-anatomy-btn" data-service-id="${service.id}">
              Inspect Deliverable Anatomy
            </button>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll(".tier-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const serviceId = btn.dataset.serviceId;
      const tier = btn.dataset.tier;
      if (!serviceId || !tier) return;
      tierSelections[serviceId] = tier;
      renderServicesGrid();
    });
  });

  grid.querySelectorAll(".add-service-brief-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const serviceId = btn.dataset.serviceId;
      const chosenTier = tierSelections[serviceId] || "standard";
      addToQuoteBrief(serviceId, chosenTier, true);
    });
  });

  grid.querySelectorAll(".inspect-anatomy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      openAnatomyModal(btn.dataset.serviceId);
    });
  });
}

function initCategoryFilters() {
  const filterBar = document.getElementById("serviceFilterBar");
  if (!filterBar) return;

  filterBar.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.filter || "all";
      filterBar.querySelectorAll("[data-filter]").forEach((el) => {
        const isSelected = el === btn;
        el.classList.toggle("btn-primary", isSelected);
        el.classList.toggle("btn-secondary", !isSelected);
      });
      renderServicesGrid();
    });
  });
}

function initPositioningToggle() {
  const toggleBar = document.getElementById("positioningToggleBar");
  const panel = document.getElementById("positioningComparisonPanel");
  if (!toggleBar || !panel) return;

  function renderComparison(mode) {
    const data = COMPARISON_DATA[mode] || COMPARISON_DATA.strategic;
    toggleBar.querySelectorAll(".comparison-toggle-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === mode);
    });

    panel.innerHTML = `
      <div class="glass-card" style="padding:32px;">
        <span class="badge ${data.badgeClass}" style="margin-bottom:12px;">${data.badge}</span>
        <h3 style="margin-bottom:8px;">${data.title}</h3>
        <p style="margin-bottom:24px;">${data.subtitle}</p>
        <div class="grid-2">
          ${data.points
            .map(
              (point) => `
            <div style="padding:18px;border-radius:var(--radius-sm);background:var(--bg-primary);border:1px solid var(--border-subtle);">
              <strong style="display:block;color:var(--text-primary);margin-bottom:6px;font-size:0.98rem;">${point.label}</strong>
              <p style="font-size:0.9rem;">${point.detail}</p>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  toggleBar.querySelectorAll(".comparison-toggle-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      renderComparison(btn.dataset.mode);
    });
  });

  renderComparison("strategic");
}

function initFaqAccordion() {
  document.querySelectorAll(".faq-item").forEach((item) => {
    const trigger = item.querySelector(".faq-question");
    trigger?.addEventListener("click", () => {
      const wasOpen = item.classList.contains("open");
      document.querySelectorAll(".faq-item").forEach((el) => el.classList.remove("open"));
      if (!wasOpen) {
        item.classList.add("open");
      }
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initCategoryFilters();
  renderServicesGrid();
  initPositioningToggle();
  initFaqAccordion();
});