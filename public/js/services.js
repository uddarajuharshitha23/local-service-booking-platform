import { apiRequest } from "./api.js";
import { escapeHtml } from "./script.js";

const serviceImages = {
  Electricians: "https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=900&q=82",
  Plumbers: "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=900&q=82",
  Tutors: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=82"
};
const list = document.querySelector("#services-list");
const search = document.querySelector("#service-search");
const category = document.querySelector("#category-filter");
const homeSearch = document.querySelector("#home-search");
let services = [];

if (search) search.value = new URLSearchParams(location.search).get("q") || "";
if (category) {
  const selectedCategory = new URLSearchParams(location.search).get("category");
  if ([...category.options].some((option) => option.value === selectedCategory || option.textContent === selectedCategory)) {
    category.value = selectedCategory;
  }
}

homeSearch?.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = new FormData(homeSearch).get("query");
  window.location.href = `services.html?q=${encodeURIComponent(String(query || "").trim())}`;
});

function card(service) {
  const categoryIcon = { Electricians: "⚡", Plumbers: "🔧", Tutors: "📚" }[service.category] || "✦";
  return `<article class="service-card">
    <div class="service-image image-fallback"><img src="${serviceImages[service.category] || serviceImages.Electricians}" alt="${escapeHtml(service.category)} professional at work" loading="lazy"><span class="tag">${escapeHtml(service.category)}</span><span class="service-image-icon" aria-hidden="true">${categoryIcon}</span></div>
    <h3>${escapeHtml(service.serviceName)}</h3><p class="provider-name">by ${escapeHtml(service.providerName)}</p>
    ${service.seededExample ? '<span class="demo-listing-label">Sample listing · demonstration only</span>' : ""}
    <p>${escapeHtml(service.description)}</p><div class="service-meta"><span>📍 ${escapeHtml(service.location)}</span><span>☎ ${escapeHtml(service.contact)}</span></div>
    <div class="service-card-bottom"><strong>₹${Number(service.price).toLocaleString("en-IN")}<small> / visit</small></strong><a class="button button-small" href="booking.html?service=${encodeURIComponent(service.id)}">Book now</a></div>
  </article>`;
}

function render() {
  const query = (search?.value || "").trim().toLowerCase();
  const selectedCategory = category?.value || "";
  const visible = services.filter((service) =>
    (!selectedCategory || service.category === selectedCategory) &&
    [service.serviceName, service.providerName, service.description, service.location, service.category]
      .some((value) => String(value).toLowerCase().includes(query))
  );
  if (list) {
    list.innerHTML = visible.length
      ? visible.map(card).join("")
      : '<p class="empty-state">No services match your search. Try another category or keyword.</p>';
  }
}

export async function loadServices() {
  if (!list) return;
  list.innerHTML = '<p class="empty-state">Loading services…</p>';
  try {
    const result = await apiRequest("/api/services");
    services = result.services;
    render();
  } catch (error) {
    list.innerHTML = `<p class="empty-state error-text">Services could not be loaded: ${escapeHtml(error.message)}</p>`;
  }
}

search?.addEventListener("input", render);
category?.addEventListener("change", render);
loadServices();
