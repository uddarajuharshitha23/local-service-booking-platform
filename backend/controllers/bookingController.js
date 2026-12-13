const { getDb } = require("../config/firebaseAdmin");

const statuses = ["Pending", "Confirmed", "Completed", "Cancelled"];
const allowedTimes = /^(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)$/i;

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return !Number.isNaN(date.getTime()) && date >= today;
}

async function create(req, res, next) {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Provide booking details." });
    }
    const { serviceId, bookingDate, bookingTime, address, description } = req.body;
    if (![serviceId, bookingDate, bookingTime, address, description].every((v) => typeof v === "string" && v.trim())) {
      return res.status(400).json({ error: "Complete all booking fields." });
    }
    if (!validDate(bookingDate)) return res.status(400).json({ error: "Choose a valid date that is today or later." });
    if (!allowedTimes.test(bookingTime.trim())) return res.status(400).json({ error: "Choose a valid preferred time." });
    if (address.trim().length > 500 || description.trim().length > 1000) {
      return res.status(400).json({ error: "Address or problem description is too long." });
    }

    const db = getDb();
    const serviceDoc = await db.collection("services").doc(serviceId.trim()).get();
    if (!serviceDoc.exists) return res.status(404).json({ error: "Selected service is no longer available." });
    const service = serviceDoc.data();
    let customerName = req.user.name || req.user.email || "Customer";
    if (!req.user.demo) {
      const userDoc = await db.collection("users").doc(req.user.uid).get();
      if (userDoc.exists && userDoc.data().name) customerName = userDoc.data().name;
    }
    const booking = {
      userId: req.user.uid,
      customerName,
      serviceId: serviceDoc.id,
      serviceName: service.serviceName,
      providerName: service.providerName,
      bookingDate,
      bookingTime: bookingTime.trim(),
      address: address.trim(),
      description: description.trim(),
      status: "Pending",
      createdAt: new Date().toISOString()
    };
    const ref = await db.collection("bookings").add(booking);
    return res.status(201).json({ booking: { id: ref.id, ...booking } });
  } catch (error) {
    return next(error);
  }
}

async function listMine(req, res, next) {
  try {
    const snapshot = await getDb().collection("bookings").where("userId", "==", req.user.uid).get();
    const bookings = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    bookings.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json({ bookings });
  } catch (error) {
    return next(error);
  }
}

async function listAll(req, res, next) {
  try {
    const snapshot = await getDb().collection("bookings").get();
    const bookings = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    bookings.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json({ bookings });
  } catch (error) {
    return next(error);
  }
}

async function updateStatus(req, res, next) {
  try {
    const status = req.body && req.body.status;
    if (!statuses.includes(status)) return res.status(400).json({ error: "Choose a valid booking status." });
    const ref = getDb().collection("bookings").doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists) return res.status(404).json({ error: "Booking not found." });
    await ref.update({ status, updatedAt: new Date().toISOString() });
    return res.json({ booking: { id: doc.id, ...doc.data(), status } });
  } catch (error) {
    return next(error);
  }
}

async function cancel(req, res, next) {
  try {
    const ref = getDb().collection("bookings").doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists) return res.status(404).json({ error: "Booking not found." });
    const booking = doc.data();
    if (req.user.admin !== true && booking.userId !== req.user.uid) {
      return res.status(403).json({ error: "You can only cancel your own bookings." });
    }
    if (!["Pending", "Confirmed"].includes(booking.status)) {
      return res.status(400).json({ error: "This booking can no longer be cancelled." });
    }
    await ref.update({ status: "Cancelled", updatedAt: new Date().toISOString() });
    return res.json({ message: "Booking cancelled." });
  } catch (error) {
    return next(error);
  }
}

module.exports = { create, listMine, listAll, updateStatus, cancel };
