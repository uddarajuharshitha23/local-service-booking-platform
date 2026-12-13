const { getDb } = require("../config/firebaseAdmin");

const fields = ["serviceName", "providerName", "category", "description", "location", "price", "contact"];
const categories = ["Electricians", "Plumbers", "Tutors"];

function validateService(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Provide service details.";
  const service = {};
  for (const field of fields) {
    const value = body[field];
    if (typeof value !== "string" || !value.trim()) return `Please provide ${field}.`;
    service[field] = value.trim();
  }
  if (!categories.includes(service.category)) return "Choose a valid service category.";
  if (service.serviceName.length > 120 || service.description.length > 1000) {
    return "Service name or description is too long.";
  }
  if (!Number.isFinite(Number(service.price)) || Number(service.price) < 0) {
    return "Price must be a non-negative number.";
  }
  service.price = Number(service.price);
  return service;
}

async function list(req, res, next) {
  try {
    const snapshot = await getDb().collection("services").orderBy("serviceName").get();
    return res.json({ services: snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) });
  } catch (error) {
    return next(error);
  }
}

async function getById(req, res, next) {
  try {
    const doc = await getDb().collection("services").doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: "Service not found." });
    return res.json({ service: { id: doc.id, ...doc.data() } });
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const service = validateService(req.body);
    if (typeof service === "string") return res.status(400).json({ error: service });
    const ref = await getDb().collection("services").add({ ...service, createdAt: new Date().toISOString() });
    return res.status(201).json({ service: { id: ref.id, ...service } });
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const service = validateService(req.body);
    if (typeof service === "string") return res.status(400).json({ error: service });
    const ref = getDb().collection("services").doc(req.params.id);
    if (!(await ref.get()).exists) return res.status(404).json({ error: "Service not found." });
    await ref.update({ ...service, updatedAt: new Date().toISOString() });
    return res.json({ service: { id: ref.id, ...service } });
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    const ref = getDb().collection("services").doc(req.params.id);
    if (!(await ref.get()).exists) return res.status(404).json({ error: "Service not found." });
    await ref.delete();
    return res.json({ message: "Service deleted." });
  } catch (error) {
    return next(error);
  }
}

module.exports = { list, getById, create, update, remove };
