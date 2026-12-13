import { getCurrentUser } from "./session.js";
import { apiRequest } from "./api.js";
import { escapeHtml, notify, setLoading } from "./script.js";

const form = document.querySelector("#booking-form");

if (form) {
  const serviceSelect = form.elements.serviceId;
  const dateField = form.elements.bookingDate;
  const now = new Date();
  dateField.min = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const selectedId = new URLSearchParams(location.search).get("service");
  const user = await getCurrentUser();

  if (!user) {
    window.location.href = `login.html?next=${encodeURIComponent(`booking.html${location.search}`)}`;
  } else {
    form.elements.customerName.value = user.name || user.displayName || user.email || user.username || "";
    form.elements.customerName.readOnly = true;
    await loadServices();
  }

  async function loadServices() {
    try {
      const { services } = await apiRequest("/api/services");
      serviceSelect.innerHTML = '<option value="">Select a service</option>' + services.map((service) =>
        `<option value="${escapeHtml(service.id)}" ${service.id === selectedId ? "selected" : ""}>${escapeHtml(service.serviceName)} — ${escapeHtml(service.providerName)}</option>`
      ).join("");
      if (!services.length) {
        serviceSelect.innerHTML = '<option value="">No services are currently available</option>';
      }
    } catch (error) {
      serviceSelect.innerHTML = '<option value="">Services could not be loaded</option>';
      notify(error.message, "error");
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button[type=submit]");
    const values = new FormData(form);
    setLoading(button, true, "Confirming booking…");
    try {
      await apiRequest("/api/bookings", {
        method: "POST",
        body: {
          serviceId: String(values.get("serviceId")),
          bookingDate: String(values.get("bookingDate")),
          bookingTime: String(values.get("bookingTime")),
          address: String(values.get("address")).trim(),
          description: String(values.get("description")).trim()
        }
      });
      sessionStorage.setItem("locallyWelcomeMessage", "Your booking has been saved. You can view it in My bookings.");
      window.location.href = "my-bookings.html";
    } catch (error) {
      notify(error.message, "error");
      setLoading(button, false);
    }
  });
}
