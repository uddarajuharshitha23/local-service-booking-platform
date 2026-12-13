import { getCurrentUser } from "./session.js";
import { apiRequest } from "./api.js";
import { escapeHtml, notify } from "./script.js";

const container = document.querySelector("#my-bookings-list");

if (container) {
  const user = await getCurrentUser();
  if (!user) {
    window.location.href = `login.html?next=${encodeURIComponent("my-bookings.html")}`;
  } else {
    await renderBookings();
  }

  async function renderBookings() {
    container.innerHTML = '<p class="empty-state">Loading your bookings…</p>';
    try {
      const { bookings } = await apiRequest("/api/bookings/my");
      if (!bookings.length) {
        container.innerHTML = '<div class="empty-state"><p>You have no bookings yet.</p><a class="button" href="services.html">Explore services</a></div>';
        return;
      }
      container.innerHTML = bookings.map((booking) => `<article class="booking-card">
        <div><span class="tag">${escapeHtml(booking.status)}</span><h3>${escapeHtml(booking.serviceName)}</h3><p>Provider: ${escapeHtml(booking.providerName)}</p></div>
        <div class="booking-details"><span>📅 ${escapeHtml(booking.bookingDate)} at ${escapeHtml(booking.bookingTime)}</span><span>📍 ${escapeHtml(booking.address)}</span><p>${escapeHtml(booking.description)}</p></div>
        ${["Pending", "Confirmed"].includes(booking.status) ? `<button class="button button-outline" data-cancel="${escapeHtml(booking.id)}">Cancel booking</button>` : ""}
      </article>`).join("");
    } catch (error) {
      container.innerHTML = `<p class="empty-state error-text">${escapeHtml(error.message)}</p>`;
    }
  }

  container.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-cancel]");
    if (!button || !confirm("Cancel this booking?")) return;
    button.disabled = true;
    try {
      await apiRequest(`/api/bookings/${encodeURIComponent(button.dataset.cancel)}`, { method: "DELETE" });
      notify("Booking cancelled.");
      await renderBookings();
    } catch (error) {
      notify(error.message, "error");
      button.disabled = false;
    }
  });
}
