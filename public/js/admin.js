import { getCurrentUser } from "./session.js";
import { apiRequest } from "./api.js";
import { escapeHtml, notify, setLoading } from "./script.js";

const bookingsRoot = document.querySelector("#admin-bookings");
const servicesRoot = document.querySelector("#admin-services");
const usersRoot = document.querySelector("#admin-users");
const serviceForm = document.querySelector("#admin-service-form");
const refreshButton = document.querySelector("#refresh-admin");
const statuses = ["Pending", "Confirmed", "Completed", "Cancelled"];
const summaryRoot = document.createElement("div");
summaryRoot.className = "admin-summary";
summaryRoot.setAttribute("aria-live", "polite");

if (bookingsRoot && servicesRoot && usersRoot && serviceForm) {
  const user = await getCurrentUser();
  if (!user) {
    window.location.href = `login.html?next=${encodeURIComponent("admin.html")}`;
  } else {
    if (user.role !== "admin") {
      bookingsRoot.innerHTML = '<p class="empty-state error-text">Administrator access is required. Ask the project administrator to grant the Firebase admin custom claim.</p>';
      serviceForm.hidden = true;
      servicesRoot.hidden = true;
      usersRoot.hidden = true;
      refreshButton.disabled = true;
    } else {
      document.querySelector(".admin-layout > .admin-heading")?.before(summaryRoot);
      await refresh();
    }
  }

  async function refresh() {
    refreshButton.disabled = true;
    try {
      await Promise.all([loadSummary(), loadBookings(), loadServices(), loadUsers()]);
    } catch (error) {
      notify(error.message, "error");
    } finally {
      refreshButton.disabled = false;
    }
  }

  async function loadSummary() {
    const { summary } = await apiRequest("/api/admin/summary");
    const stats = [
      ["Total users", summary.totalUsers],
      ["Total bookings", summary.totalBookings],
      ...statuses.map((status) => [status, summary.bookingStatuses[status]])
    ];
    summaryRoot.innerHTML = stats.map(([label, count]) =>
      `<article class="admin-stat"><span>${escapeHtml(label)}</span><strong>${Number(count) || 0}</strong></article>`
    ).join("");
  }

  async function loadBookings() {
    const { bookings } = await apiRequest("/api/bookings");
    if (!bookings.length) {
      bookingsRoot.innerHTML = '<p class="empty-state">No bookings yet.</p>';
      return;
    }
    bookingsRoot.innerHTML = `<table><thead><tr><th>Customer / service</th><th>Appointment</th><th>Address</th><th>Status</th></tr></thead><tbody>${bookings.map((item) => `<tr>
      <td><strong>${escapeHtml(item.customerName || "Customer")}</strong><small>${escapeHtml(item.serviceName)} · ${escapeHtml(item.providerName)}</small></td>
      <td>${escapeHtml(item.bookingDate)}<small>${escapeHtml(item.bookingTime)}</small></td><td>${escapeHtml(item.address)}</td>
      <td><select data-status-id="${escapeHtml(item.id)}" aria-label="Status for ${escapeHtml(item.serviceName)}">${statuses.map((status) => `<option ${status === item.status ? "selected" : ""}>${status}</option>`).join("")}</select></td>
    </tr>`).join("")}</tbody></table>`;
  }

  async function loadServices() {
    const { services } = await apiRequest("/api/services");
    if (!services.length) {
      servicesRoot.innerHTML = '<p class="empty-state">No services listed.</p>';
      return;
    }
    servicesRoot.innerHTML = `<table><thead><tr><th>Service</th><th>Category</th><th>Provider</th><th>Price</th><th></th></tr></thead><tbody>${services.map((item) => `<tr><td><strong>${escapeHtml(item.serviceName)}</strong><small>${escapeHtml(item.location)}</small></td><td>${escapeHtml(item.category)}</td><td>${escapeHtml(item.providerName)}</td><td>₹${Number(item.price).toLocaleString("en-IN")}</td><td><button class="link-button danger-link" data-delete-service="${escapeHtml(item.id)}">Delete</button></td></tr>`).join("")}</tbody></table>`;
  }

  async function loadUsers() {
    const { users } = await apiRequest("/api/admin/users");
    if (!users.length) {
      usersRoot.innerHTML = '<p class="empty-state">No registered users yet.</p>';
      return;
    }
    usersRoot.innerHTML = `<table><thead><tr><th>Name</th><th>Email / username</th><th>Account type</th><th>Role</th><th>Joined</th></tr></thead><tbody>${users.map((account) => `<tr><td>${escapeHtml(account.name || "—")}</td><td>${escapeHtml(account.username || account.email || "—")}</td><td>${escapeHtml(account.authType === "demo" ? "Username and password" : "Firebase Authentication")}</td><td>${escapeHtml(account.role)}</td><td>${escapeHtml(String(account.createdAt || "").slice(0, 10))}</td></tr>`).join("")}</tbody></table>`;
  }

  refreshButton?.addEventListener("click", refresh);

  bookingsRoot.addEventListener("change", async (event) => {
    const select = event.target.closest("[data-status-id]");
    if (!select) return;
    select.disabled = true;
    try {
      await apiRequest(`/api/bookings/${encodeURIComponent(select.dataset.statusId)}/status`, {
        method: "PUT",
        body: { status: select.value }
      });
      await Promise.all([loadBookings(), loadSummary()]);
      notify("Booking status updated.");
    } catch (error) {
      notify(error.message, "error");
      await loadBookings().catch((loadError) => notify(loadError.message, "error"));
    }
  });

  serviceForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = serviceForm.querySelector("button[type=submit]");
    setLoading(button, true, "Adding service…");
    try {
      await apiRequest("/api/services", {
        method: "POST",
        body: Object.fromEntries(new FormData(serviceForm).entries())
      });
      serviceForm.reset();
      notify("Service added to Firestore.");
      await loadServices();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setLoading(button, false);
    }
  });

  servicesRoot.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-delete-service]");
    if (!button || !confirm("Delete this service listing?")) return;
    button.disabled = true;
    try {
      await apiRequest(`/api/services/${encodeURIComponent(button.dataset.deleteService)}`, { method: "DELETE" });
      notify("Service deleted.");
      await loadServices();
    } catch (error) {
      notify(error.message, "error");
      button.disabled = false;
    }
  });
}
