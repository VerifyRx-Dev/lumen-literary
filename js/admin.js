import { db, auth } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

let allRequests = [];
let activeStatusFilter = "all";
let searchQuery = "";
let unsubscribeSnapshot = null;
let pendingDeleteId = null;

const STATUS_META = {
  quote_requested: { label: "Awaiting Quote", badgeClass: "badge-warning" },
  quoted: { label: "Quote Sent", badgeClass: "badge-sky" },
  in_progress: { label: "In Progress", badgeClass: "badge-gold" },
  completed: { label: "Completed", badgeClass: "badge-success" }
};

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTimestamp(ts) {
  if (!ts || typeof ts.toDate !== "function") return "Just now";
  return ts.toDate().toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function renderStats() {
  const statsGrid = document.getElementById("adminStatsGrid");
  if (!statsGrid) return;

  const total = allRequests.length;
  const awaiting = allRequests.filter((r) => r.status === "quote_requested").length;
  const active = allRequests.filter(
    (r) => r.status === "quoted" || r.status === "in_progress"
  ).length;
  const completed = allRequests.filter((r) => r.status === "completed").length;

  statsGrid.innerHTML = `
    <div class="glass-card" style="padding:22px;">
      <div style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-secondary);margin-bottom:6px;">Total Quote Briefs</div>
      <div style="font-family:var(--font-serif);font-size:2.2rem;font-weight:700;color:var(--text-primary);">${total}</div>
    </div>
    <div class="glass-card" style="padding:22px;">
      <div style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--status-warning);margin-bottom:6px;">Awaiting Quote</div>
      <div style="font-family:var(--font-serif);font-size:2.2rem;font-weight:700;color:var(--text-primary);">${awaiting}</div>
    </div>
    <div class="glass-card" style="padding:22px;">
      <div style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--accent-primary);margin-bottom:6px;">Quoted &amp; Active</div>
      <div style="font-family:var(--font-serif);font-size:2.2rem;font-weight:700;color:var(--text-primary);">${active}</div>
    </div>
    <div class="glass-card" style="padding:22px;">
      <div style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--status-success);margin-bottom:6px;">Completed</div>
      <div style="font-family:var(--font-serif);font-size:2.2rem;font-weight:700;color:var(--text-primary);">${completed}</div>
    </div>
  `;
}

function buildReplyDraft(req) {
  const items = Array.isArray(req.selectedItems) ? req.selectedItems : [];
  const scopeLines = items
    .map(
      (item, i) =>
        `${i + 1}. ${item.title} (${String(item.tier || "standard").toUpperCase()} Tier — Est. ${item.turnaround || "7–10 business days"})`
    )
    .join("\n");

  const subject = `Custom Discoverability Proposal for "${req.bookTitle}" — Lumen Literary`;
  const body = `Hello ${req.clientName},

Thank you for submitting your Quote Brief for "${req.bookTitle}" (${req.genre}). We have reviewed your publishing stage (${req.bookStatus}) and your selected scope below:

${scopeLines}

Based on our initial audit of your title's positioning and category landscape, here is our tailored proposal and timeline:

- Recommended Scope & Custom Quote: [INSERT QUOTE & CURRENCY]
- Estimated Turnaround: [INSERT CONFIRMED TIMELINE]
- Deliverable Formats: Editorial Strategy Dossier (PDF), Copy-Paste Manuscript Sheet (DOCX), and Research Matrix (XLSX)

Please reply to this email if you would like to confirm this scope or adjust any tier before we begin.

Warm regards,
Editorial Strategy Desk
Lumen Literary`;

  return { subject, body };
}

function openReplyModal(requestId) {
  const req = allRequests.find((item) => item.id === requestId);
  const backdrop = document.getElementById("replyModalBackdrop");
  const content = document.getElementById("replyModalContent");
  if (!req || !backdrop || !content) return;

  const { subject, body } = buildReplyDraft(req);
  const mailtoHref = `mailto:${encodeURIComponent(req.clientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;margin-bottom:18px;">
      <div>
        <span class="badge badge-gold" style="margin-bottom:8px;">Quick Quote Reply Generator</span>
        <h3 style="margin-bottom:4px;">Proposal Draft for ${escapeHtml(req.clientName)}</h3>
        <span style="font-size:0.85rem;color:var(--text-secondary);">Recipient: ${escapeHtml(req.clientEmail)}</span>
      </div>
      <button type="button" id="closeReplyModalBtn" class="btn btn-secondary btn-sm">Close</button>
    </div>

    <div class="form-group" style="margin-bottom:14px;">
      <label class="form-label" for="replySubjectField">Email Subject</label>
      <input type="text" id="replySubjectField" class="form-control" value="${escapeHtml(subject)}">
    </div>

    <div class="form-group" style="margin-bottom:18px;">
      <label class="form-label" for="replyBodyField">Message Body (Edit pricing &amp; notes before sending)</label>
      <textarea id="replyBodyField" class="form-control" rows="12" style="line-height:1.55;">${escapeHtml(body)}</textarea>
    </div>

    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
      <span id="copyReplyStatus" style="font-size:0.84rem;color:var(--status-success);"></span>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button type="button" id="copyReplyBtn" class="btn btn-secondary btn-sm">Copy Email Text</button>
        <a href="${mailtoHref}" class="btn btn-primary btn-sm">Open in Default Mail App</a>
      </div>
    </div>
  `;

  backdrop.classList.add("open");

  document.getElementById("closeReplyModalBtn")?.addEventListener("click", () => {
    backdrop.classList.remove("open");
  });

  document.getElementById("copyReplyBtn")?.addEventListener("click", async () => {
    const subjVal = document.getElementById("replySubjectField")?.value || "";
    const bodyVal = document.getElementById("replyBodyField")?.value || "";
    try {
      await navigator.clipboard.writeText(`Subject: ${subjVal}\n\n${bodyVal}`);
      const statusEl = document.getElementById("copyReplyStatus");
      if (statusEl) statusEl.textContent = "Copied proposal draft to clipboard.";
    } catch {
      const statusEl = document.getElementById("copyReplyStatus");
      if (statusEl) statusEl.textContent = "Select the text above and press Ctrl+C to copy.";
    }
  });
}

function renderOrdersList() {
  const listEl = document.getElementById("adminOrdersList");
  if (!listEl) return;

  const filtered = allRequests.filter((req) => {
    const matchesStatus =
      activeStatusFilter === "all" || req.status === activeStatusFilter;
    if (!matchesStatus) return false;

    if (!searchQuery) return true;
    const haystack = [
      req.clientName,
      req.clientEmail,
      req.bookTitle,
      req.genre,
      req.creatorRole
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(searchQuery);
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div class="glass-card" style="text-align:center;padding:42px 24px;">
        <h3 style="margin-bottom:8px;">No Matching Quote Requests</h3>
        <p>Submitted client briefs from checkout.html will appear here automatically in real time.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered
    .map((req) => {
      const meta = STATUS_META[req.status] || STATUS_META.quote_requested;
      const items = Array.isArray(req.selectedItems) ? req.selectedItems : [];
      const isConfirmingDelete = pendingDeleteId === req.id;

      const servicesHtml = items
        .map(
          (item) => `
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg-primary);border:1px solid var(--border-subtle);font-size:0.86rem;">
            <span style="color:var(--text-primary);font-weight:500;">${escapeHtml(item.title)}</span>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="badge badge-gold" style="text-transform:uppercase;">${escapeHtml(item.tier)}</span>
              <span class="badge badge-sky">${escapeHtml(item.turnaround)}</span>
            </div>
          </div>
        `
        )
        .join("");

      const bookLinkHtml = req.bookUrl
        ? `<a href="${escapeHtml(req.bookUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-primary);text-decoration:underline;word-break:break-all;">${escapeHtml(req.bookUrl)}</a>`
        : `<span style="color:var(--text-muted);">Not provided (Pre-launch / offline)</span>`;

      return `
        <article class="admin-order-card">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:14px;padding-bottom:16px;border-bottom:1px solid var(--border-subtle);margin-bottom:16px;">
            <div>
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:6px;">
                <h3 style="font-size:1.4rem;margin:0;">${escapeHtml(req.bookTitle)}</h3>
                <span class="badge ${meta.badgeClass}">${meta.label}</span>
                <span class="badge badge-sky">${escapeHtml(req.preferredLanguage || "EN")}</span>
              </div>
              <div style="font-size:0.84rem;color:var(--text-secondary);">
                Submitted ${formatTimestamp(req.createdAt)} &bull; Ref: <code>${escapeHtml(req.id)}</code>
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
              <select class="form-control admin-status-select" data-id="${escapeHtml(req.id)}" style="width:auto;padding:7px 12px;font-size:0.84rem;" aria-label="Update Request Status">
                <option value="quote_requested" ${req.status === "quote_requested" ? "selected" : ""}>Awaiting Quote</option>
                <option value="quoted" ${req.status === "quoted" ? "selected" : ""}>Quote Sent</option>
                <option value="in_progress" ${req.status === "in_progress" ? "selected" : ""}>In Progress</option>
                <option value="completed" ${req.status === "completed" ? "selected" : ""}>Completed</option>
              </select>

              <button type="button" class="btn btn-primary btn-sm admin-reply-btn" data-id="${escapeHtml(req.id)}">Draft Quote Reply</button>
            </div>
          </div>

          <div class="grid-2" style="gap:20px;margin-bottom:16px;">
            <div style="display:flex;flex-direction:column;gap:8px;font-size:0.9rem;">
              <div><strong style="color:var(--text-primary);">Client:</strong> ${escapeHtml(req.clientName)} (<a href="mailto:${escapeHtml(req.clientEmail)}" style="color:var(--accent-primary);">${escapeHtml(req.clientEmail)}</a>)</div>
              <div><strong style="color:var(--text-primary);">Role &amp; Stage:</strong> ${escapeHtml(req.creatorRole)} &bull; ${escapeHtml(req.bookStatus)}</div>
              <div><strong style="color:var(--text-primary);">Genre &amp; Audience:</strong> ${escapeHtml(req.genre)}</div>
              <div><strong style="color:var(--text-primary);">Book / Portfolio Link:</strong> ${bookLinkHtml}</div>
            </div>

            <div>
              <div style="font-size:0.8rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-secondary);margin-bottom:8px;">Requested Services (${items.length})</div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${servicesHtml}
              </div>
            </div>
          </div>

          <div style="padding:12px 14px;border-radius:var(--radius-sm);background:rgba(11,15,23,0.65);border:1px solid var(--border-subtle);font-size:0.88rem;margin-bottom:14px;">
            <strong style="color:var(--text-primary);display:block;margin-bottom:4px;">Discovery Goals &amp; Notes:</strong>
            <span style="color:var(--text-secondary);white-space:pre-line;">${escapeHtml(req.projectNotes || "No additional notes submitted.")}</span>
          </div>

          <div style="display:flex;justify-content:flex-end;align-items:center;gap:10px;">
            ${
              isConfirmingDelete
                ? `
                  <span style="font-size:0.84rem;color:var(--status-danger);">Permanently delete this brief?</span>
                  <button type="button" class="btn btn-sm admin-confirm-delete-btn" data-id="${escapeHtml(req.id)}" style="background:var(--status-danger);color:#0B0F17;">Yes, Delete</button>
                  <button type="button" class="btn btn-secondary btn-sm admin-cancel-delete-btn">Cancel</button>
                `
                : `
                  <button type="button" class="btn btn-secondary btn-sm admin-delete-btn" data-id="${escapeHtml(req.id)}">Delete Record</button>
                `
            }
          </div>
        </article>
      `;
    })
    .join("");

  listEl.querySelectorAll(".admin-status-select").forEach((select) => {
    select.addEventListener("change", async (e) => {
      const id = e.target.dataset.id;
      const newStatus = e.target.value;
      if (!id || !newStatus) return;
      try {
        await updateDoc(doc(db, "quote_requests", id), { status: newStatus });
      } catch (err) {
        console.error("Failed to update status:", err);
      }
    });
  });

  listEl.querySelectorAll(".admin-reply-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      openReplyModal(btn.dataset.id);
    });
  });

  listEl.querySelectorAll(".admin-delete-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      pendingDeleteId = btn.dataset.id;
      renderOrdersList();
    });
  });

  listEl.querySelectorAll(".admin-cancel-delete-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      pendingDeleteId = null;
      renderOrdersList();
    });
  });

  listEl.querySelectorAll(".admin-confirm-delete-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      if (!id) return;
      try {
        await deleteDoc(doc(db, "quote_requests", id));
        pendingDeleteId = null;
      } catch (err) {
        console.error("Failed to delete record:", err);
      }
    });
  });
}

function subscribeToQuoteRequests() {
  if (unsubscribeSnapshot) {
    unsubscribeSnapshot();
  }

  unsubscribeSnapshot = onSnapshot(
    collection(db, "quote_requests"),
    (snapshot) => {
      allRequests = snapshot.docs
        .map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data()
        }))
        .sort((a, b) => {
          const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return timeB - timeA;
        });

      renderStats();
      renderOrdersList();
    },
    (error) => {
      const listEl = document.getElementById("adminOrdersList");
      if (listEl) {
        listEl.innerHTML = `
          <div class="glass-card" style="border-color:rgba(248,113,113,0.4);padding:28px;">
            <h3 style="color:var(--status-danger);margin-bottom:8px;">Firestore Access Denied</h3>
            <p>Confirm that your signed-in Authentication User UID matches the UID inside your Firestore Security Rules.</p>
          </div>
        `;
      }
      console.error("Firestore subscription error:", error);
    }
  );
}

function initAdminControls() {
  const loginForm = document.getElementById("adminLoginForm");
  const loginError = document.getElementById("adminLoginError");
  const logoutBtn = document.getElementById("adminLogoutBtn");

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("adminEmail")?.value.trim() || "";
    const password = document.getElementById("adminPassword")?.value || "";
    const submitBtn = document.getElementById("adminLoginBtn");

    if (loginError) loginError.style.display = "none";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Signing In...";
    }

    try {
      await signInWithEmailAndPassword(auth, email, password);
      loginForm.reset();
    } catch {
      if (loginError) {
        loginError.style.display = "block";
        loginError.textContent = "Invalid admin email or password. Please verify your Firebase Authentication credentials.";
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Sign In to Admin Desk";
      }
    }
  });

  logoutBtn?.addEventListener("click", async () => {
    await signOut(auth);
  });

  document.querySelectorAll("[data-status-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeStatusFilter = btn.dataset.statusFilter || "all";
      document.querySelectorAll("[data-status-filter]").forEach((el) => {
        const isSelected = el === btn;
        el.classList.toggle("btn-primary", isSelected);
        el.classList.toggle("btn-secondary", !isSelected);
      });
      renderOrdersList();
    });
  });

  document.getElementById("adminSearchInput")?.addEventListener("input", (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderOrdersList();
  });

  document.getElementById("replyModalBackdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "replyModalBackdrop") {
      e.currentTarget.classList.remove("open");
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initAdminControls();

  onAuthStateChanged(auth, (user) => {
    const loginView = document.getElementById("adminLoginView");
    const dashboardView = document.getElementById("adminDashboardView");
    const logoutBtn = document.getElementById("adminLogoutBtn");
    const userBadge = document.getElementById("adminUserEmail");

    if (user) {
      if (loginView) loginView.style.display = "none";
      if (dashboardView) dashboardView.style.display = "block";
      if (logoutBtn) logoutBtn.style.display = "inline-flex";
      if (userBadge) userBadge.textContent = user.email || "Authorized Admin";
      subscribeToQuoteRequests();
    } else {
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }
      allRequests = [];
      if (loginView) loginView.style.display = "block";
      if (dashboardView) dashboardView.style.display = "none";
      if (logoutBtn) logoutBtn.style.display = "none";
    }
  });
});