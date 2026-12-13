
require("dotenv").config();

const express = require("express");
const cors = require("cors"); 
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/authRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(helmet({
  crossOriginOpenerPolicy: {
    policy: "same-origin-allow-popups"
  },
  contentSecurityPolicy: {
    directives: {
      scriptSrc: ["'self'", "https://www.gstatic.com"],
      connectSrc: [
        "'self'",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://identitytoolkit.googleapis.com",
        "https://securetoken.googleapis.com",
        "https://www.googleapis.com",
        "https://firestore.googleapis.com"
      ],
      frameSrc: ["'self'", "https://*.firebaseapp.com"],
      imgSrc: ["'self'", "data:", "https://images.unsplash.com"]
    }
  }
}));

app.use(cors({
  origin: process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(",").map((origin) => origin.trim())
    : false
}));

app.use(express.json({ limit: "20kb" }));

app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false
}));

app.get("/api/health", (req, res) => res.json({
  status: "ok",
  firebaseConfigured: Boolean(
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON &&
    process.env.FIREBASE_PROJECT_ID
  ),
  demoAuthConfigured: Buffer.byteLength(
    process.env.DEMO_JWT_SECRET || "",
    "utf8"
  ) >= 32
}));

app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

app.use((error, req, res, next) => {
  if (
    error.status === 503 ||
    (error.message && error.message.includes("Firebase Admin is not configured"))
  ) {
    return res.status(503).json({ error: error.message });
  }

  console.error(error);
  return res.status(500).json({
    error: "An unexpected server error occurred."
  });
});

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;

  app.listen(port, () => {
    console.log(
      `Local Service Booking API listening on http://localhost:${port}`
    );

    if (
      !process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
      !process.env.FIREBASE_PROJECT_ID
    ) {
      console.warn(
        "Firebase is not configured; database and authentication API calls will fail until .env is completed."
      );
    }
  });
}

module.exports = app;
