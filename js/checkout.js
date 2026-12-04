import { db } from "./firebase-config.js";
import {
  collection,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { SERVICES_DATA, getServiceById } from "./services-data.js";
import {
  getQuoteBrief,
  saveQuoteBrief,
  addToQuoteBrief,
  clearQuoteBrief,
  getCurrentLanguage
} from "./main.js";

const EMAILJS_SERVICE_ID = "service_x40r39l";
const EMAILJS_TEMPLATE_ID = "template_sl13n8t";
const EMAILJS_PUBLIC_KEY = "HGJFV2h03rl7QwDWI";

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getCombinedTurnaround(items) {
  if (!items.length) return "5–14 business days";
  const tiers = items.map((item) => item.tier);
  if (tiers.includes("premium")) return "10–14 business days";
  if (tiers.includes("standard")) return "7–10 business days";
  return "5–7 business days";
}

function renderQuickAddSelector() {
  const select = document.getElementById("quickAddServiceSelect");
  if (!select) return;

  const existingIds = new Set(getQuoteBrief().map((item) => item.serviceId));
  const available = SERVICES_DATA.filter((service) => !existingIds.has(service.id));

  if (available.length === 0) {
    select.innerHTML = `<option value="">All 7 services added</option>`;
    select.disabled = true;
    return;
  }

  select.disabled = false;
  select.innerHTML =
    `<option value="">+ Add another service to brief...</option>` +
    available
      .map((service) => `<option value="${service.id}">${service.title}</option>`)
      .join("");
}

function renderCheckoutSummary() {
  const container = document.getElementById("checkoutItemsContainer");
  const roadmapContainer = document.getElementById("deliveryRoadmapContainer");
  const countBadge = document.getElementById("checkoutScopeCount");
  if (!container || !roadmapContainer) return;

  const items = getQuoteBrief();
  if (countBadge) {
    countBadge.textContent = `${items.length} / 7 Selected`;
  }

  renderQuickAddSelector();

  if (items.length === 0) {
    container.innerHTML = `
      <div style="padding:22px;border-radius:var(--radius-sm);background:rgba(11,15,23,0.68);border:1px dashed var(--border-accent);text-align:center;">
        <p style="font-size:0.92rem;margin-bottom:12px;">No services selected yet. Choose one from the dropdown above or browse our catalog.</p>
        <a href="services.html" class="btn btn-outline-gold btn-sm">Browse Services &amp; Tiers</a>
      </div>
    `;
    roadmapContainer.innerHTML = `
      <div style="font-size:0.84rem;color:var(--text-muted);">
        Add at least one service to generate your estimated delivery roadmap.
      </div>
    `;
    updateReadinessBar();
    return;
  }

  container.innerHTML = items
    .map((item) => {
      const service = getServiceById(item.serviceId);
      const turnaround = service ? service.tiers[item.tier]?.turnaround : item.turnaround;
      return `
        <div class="brief-item-card" style="margin-bottom:12px;">
          <div style="flex:1;">
            <div style="font-weight:600;color:var(--text-primary);font-size:0.95rem;margin-bottom:8px;">${item.title}</div>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
              <select class="form-control checkout-tier-select" data-service-id="${item.serviceId}" style="width:auto;padding:5px 10px;font-size:0.8rem;">
                <option value="basic" ${item.tier === "basic" ? "selected" : ""}>Basic Tier</option>
                <option value="standard" ${item.tier === "standard" ? "selected" : ""}>Standard Tier</option>
                <option value="premium" ${item.tier === "premium" ? "selected" : ""}>Premium Tier</option>
              </select>
              <span class="badge badge-sky">${turnaround}</span>
            </div>
          </div>
          <button type="button" class="checkout-remove-btn" data-service-id="${item.serviceId}" style="color:var(--text-muted);font-size:0.82rem;padding:4px 8px;">Remove</button>
        </div>
      `;
    })
    .join("");

  container.querySelectorAll(".checkout-tier-select").forEach((select) => {
    select.addEventListener("change", (e) => {
      const serviceId = e.target.dataset.serviceId;
      const newTier = e.target.value;
      const service = getServiceById(serviceId);
      if (!service || !service.tiers[newTier]) return;

      const updated = getQuoteBrief().map((item) =>
        item.serviceId === serviceId
          ? { ...item, tier: newTier, turnaround: service.tiers[newTier].turnaround }
          : item
      );
      saveQuoteBrief(updated);
      renderCheckoutSummary();
    });
  });

  container.querySelectorAll(".checkout-remove-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const serviceId = e.currentTarget.dataset.serviceId;
      const updated = getQuoteBrief().filter((item) => item.serviceId !== serviceId);
      saveQuoteBrief(updated);
      renderCheckoutSummary();
    });
  });

  const estimatedWindow = getCombinedTurnaround(items);
  roadmapContainer.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
      <strong style="font-size:0.9rem;color:var(--text-primary);">Estimated Delivery Roadmap</strong>
      <span class="badge badge-gold">${estimatedWindow}</span>
    </div>
    <div class="roadmap-timeline" style="margin-top:0;padding-top:12px;">
      <div class="roadmap-milestone">
        <span class="roadmap-dot"></span>
        <div>
          <strong style="font-size:0.86rem;color:var(--text-primary);display:block;">Milestone 1 &bull; Custom Quote &amp; Storefront Audit</strong>
          <span style="font-size:0.82rem;color:var(--text-secondary);">Written scope review and tailored proposal sent within 1–2 business days.</span>
        </div>
      </div>
      <div class="roadmap-milestone">
        <span class="roadmap-dot"></span>
        <div>
          <strong style="font-size:0.86rem;color:var(--text-primary);display:block;">Milestone 2 &bull; Research, Metadata &amp; Copy Drafting</strong>
          <span style="font-size:0.82rem;color:var(--text-secondary);">Deep genre benchmarking, keyword matrices, and directory compilation after approval.</span>
        </div>
      </div>
      <div class="roadmap-milestone">
        <span class="roadmap-dot"></span>
        <div>
          <strong style="font-size:0.86rem;color:var(--text-primary);display:block;">Milestone 3 &bull; Final Dossier Handover (${estimatedWindow})</strong>
          <span style="font-size:0.82rem;color:var(--text-secondary);">Complete PDF, DOCX, and XLSX deliverables packaged for immediate deployment.</span>
        </div>
      </div>
    </div>
  `;

  updateReadinessBar();
}

function updateReadinessBar() {
  const items = getQuoteBrief();
  const clientName = document.getElementById("clientName")?.value.trim() || "";
  const clientEmail = document.getElementById("clientEmail")?.value.trim() || "";
  const bookTitle = document.getElementById("bookTitle")?.value.trim() || "";
  const genre = document.getElementById("genre")?.value.trim() || "";

  const servicesOk = items.length >= 1 && items.length <= 7;
  const contactOk = clientName.length >= 2 && clientName.length <= 100 && isValidEmail(clientEmail) && clientEmail.length <= 150;
  const bookOk = bookTitle.length >= 1 && bookTitle.length <= 200 && genre.length >= 2 && genre.length <= 150;
  const readyOk = servicesOk && contactOk && bookOk;

  document.getElementById("stepServices")?.classList.toggle("complete", servicesOk);
  document.getElementById("stepContact")?.classList.toggle("complete", contactOk);
  document.getElementById("stepBook")?.classList.toggle("complete", bookOk);
  document.getElementById("stepReady")?.classList.toggle("complete", readyOk);
}

function initQuickAddControls() {
  const addBtn = document.getElementById("quickAddServiceBtn");
  const select = document.getElementById("quickAddServiceSelect");
  addBtn?.addEventListener("click", () => {
    const serviceId = select?.value;
    if (!serviceId) return;
    if (getQuoteBrief().length >= 7) return;
    addToQuoteBrief(serviceId, "standard", false);
    renderCheckoutSummary();
  });
}

function initPromptChips() {
  const notesField = document.getElementById("projectNotes");
  if (!notesField) return;

  document.querySelectorAll(".prompt-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const promptText = chip.dataset.prompt || chip.textContent.trim();
      const current = notesField.value.trim();
      if (!current.includes(promptText)) {
        notesField.value = current ? `${current}\n• ${promptText}` : `• ${promptText}`;
      }
      notesField.focus();
    });
  });
}

function showAlert(message, isError = true) {
  const box = document.getElementById("checkoutAlert");
  if (!box) return;
  box.style.display = "block";
  box.style.padding = "14px 16px";
  box.style.borderRadius = "var(--radius-sm)";
  box.style.marginBottom = "18px";
  box.style.fontSize = "0.9rem";
  box.style.background = isError ? "var(--status-danger-bg)" : "var(--status-success-bg)";
  box.style.color = isError ? "var(--status-danger)" : "var(--status-success)";
  box.style.border = isError
    ? "1px solid rgba(248, 113, 113, 0.35)"
    : "1px solid rgba(52, 211, 153, 0.35)";
  box.textContent = message;
}

async function sendEmailNotification(payload, referenceId) {
  if (!window.emailjs) return;

  const formattedServices = payload.selectedItems
    .map((item, idx) => `${idx + 1}. ${item.title} — ${item.tier.toUpperCase()} Tier (${item.turnaround})`)
    .join("\n");

  const templateParams = {
    book_title: payload.bookTitle,
    client_name: payload.clientName,
    client_email: payload.clientEmail,
    creator_role: payload.creatorRole,
    preferred_language: payload.preferredLanguage,
    book_status: payload.bookStatus,
    book_url: payload.bookUrl || "Not provided",
    genre: payload.genre,
    selected_services: formattedServices,
    project_notes: `${payload.projectNotes || "No additional notes provided."}\n\nFirestore Reference ID: ${referenceId}`
  };

  try {
    await window.emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      templateParams,
      { publicKey: EMAILJS_PUBLIC_KEY }
    );
  } catch (err) {
    console.warn("EmailJS alert skipped:", err);
  }
}

function renderSuccessState(referenceId, payload) {
  const wrapper = document.getElementById("checkoutMainSection");
  if (!wrapper) return;

  const itemsListHtml = payload.selectedItems
    .map(
      (item) => `
      <li>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"></polyline></svg>
        <span><strong>${item.title}</strong> &mdash; ${item.tier.toUpperCase()} Tier (${item.turnaround})</span>
      </li>
    `
    )
    .join("");

  wrapper.innerHTML = `
    <div class="glass-card" style="max-width:740px;margin:0 auto;padding:42px;border-color:var(--border-accent);">
      <span class="badge badge-success" style="margin-bottom:14px;">Quote Brief Received</span>
      <h2 style="margin-bottom:12px;">Thank You, ${payload.clientName}. Your Brief Is Under Review.</h2>
      <p style="margin-bottom:20px;">
        We have logged your custom quote request for <strong>${payload.bookTitle}</strong>. Our editorial strategy team will review your title and send a tailored scope proposal to <strong>${payload.clientEmail}</strong> within 1–2 business days.
      </p>

      <div style="padding:16px 18px;border-radius:var(--radius-sm);background:var(--bg-primary);border:1px solid var(--border-subtle);margin-bottom:22px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
        <span style="font-size:0.86rem;color:var(--text-secondary);">Reference ID:</span>
        <code style="color:var(--accent-primary);font-weight:700;font-size:0.95rem;">${referenceId}</code>
      </div>

      <div style="font-size:0.85rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-primary);margin-bottom:10px;">Submitted Services &amp; Tiers</div>
      <ul class="deliverable-list" style="margin-bottom:28px;">
        ${itemsListHtml}
      </ul>

      <div style="display:flex;flex-wrap:wrap;gap:12px;">
        <a href="index.html" class="btn btn-primary">Return to Homepage</a>
        <a href="services.html" class="btn btn-secondary">Explore More Services</a>
      </div>
    </div>
  `;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function initCheckoutForm() {
  const form = document.getElementById("quoteRequestForm");
  if (!form) return;

  ["clientName", "clientEmail", "bookTitle", "genre"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", updateReadinessBar);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const honeypotVal = document.getElementById("websiteTrap")?.value || "";
    if (honeypotVal !== "") {
      renderSuccessState("REF-VERIFIED", {
        clientName: "Creator",
        clientEmail: "your inbox",
        bookTitle: "Your Title",
        selectedItems: []
      });
      return;
    }

    const items = getQuoteBrief();
    if (items.length < 1 || items.length > 7) {
      showAlert("Please select between 1 and 7 services in your Quote Brief before submitting.");
      return;
    }

    const clientName = document.getElementById("clientName")?.value.trim() || "";
    const clientEmail = document.getElementById("clientEmail")?.value.trim() || "";
    const creatorRole = document.getElementById("creatorRole")?.value || "Fiction Author";
    const bookTitle = document.getElementById("bookTitle")?.value.trim() || "";
    const bookStatus = document.getElementById("bookStatus")?.value || "Newly Published";
    const genre = document.getElementById("genre")?.value.trim() || "";
    const bookUrl = document.getElementById("bookUrl")?.value.trim() || "";
    const projectNotes = document.getElementById("projectNotes")?.value.trim() || "";
    const gdprAccepted = document.getElementById("gdprConsent")?.checked || false;

    if (clientName.length < 2 || clientName.length > 100) {
      showAlert("Please enter your name or pen name (2 to 100 characters).");
      return;
    }

    if (!isValidEmail(clientEmail) || clientEmail.length < 5 || clientEmail.length > 150) {
      showAlert("Please enter a valid email address so we can send your custom quote.");
      return;
    }

    if (bookTitle.length < 1 || bookTitle.length > 200) {
      showAlert("Please enter your book or project title (1 to 200 characters).");
      return;
    }

    if (genre.length < 2 || genre.length > 150) {
      showAlert("Please specify your primary genre or creative category (2 to 150 characters).");
      return;
    }

    if (!gdprAccepted) {
      showAlert("Please confirm consent to process your brief in accordance with our Privacy Policy.");
      return;
    }

    const submitBtn = document.getElementById("submitQuoteBtn");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting Quote Brief...";
    }

    const payload = {
      status: "quote_requested",
      clientName,
      clientEmail,
      creatorRole,
      preferredLanguage: getCurrentLanguage().toUpperCase(),
      bookTitle,
      bookStatus,
      bookUrl,
      genre,
      selectedItems: items.map((item) => ({
        serviceId: item.serviceId,
        title: item.title,
        tier: item.tier,
        turnaround: item.turnaround
      })),
      projectNotes,
      honeypot: "",
      createdAt: serverTimestamp()
    };

    try {
      const docRef = await addDoc(collection(db, "quote_requests"), payload);
      await sendEmailNotification(payload, docRef.id);
      clearQuoteBrief();
      renderSuccessState(docRef.id, payload);
    } catch (error) {
      console.error("Quote submission error:", error);
      showAlert("Unable to submit your brief right now. Please verify your internet connection and try again.");
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Custom Quote Brief";
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initQuickAddControls();
  initPromptChips();
  renderCheckoutSummary();
  initCheckoutForm();
});