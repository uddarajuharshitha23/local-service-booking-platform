const jwt = require("jsonwebtoken");

const DEMO_TOKEN_ISSUER = "locally-demo";
const DEMO_TOKEN_AUDIENCE = "locally-booking-api";
const DEMO_TOKEN_EXPIRES_SECONDS = 2 * 60 * 60;

function getDemoJwtSecret() {
  const secret = process.env.DEMO_JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    const error = new Error("Demo authentication is not configured. Set a random DEMO_JWT_SECRET in the root .env file.");
    error.status = 503;
    throw error;
  }
  return secret;
}

function createDemoToken(user) {
  return jwt.sign(
    { name: user.name, username: user.username },
    getDemoJwtSecret(),
    {
      algorithm: "HS256",
      audience: DEMO_TOKEN_AUDIENCE,
      expiresIn: DEMO_TOKEN_EXPIRES_SECONDS,
      issuer: DEMO_TOKEN_ISSUER,
      subject: user.uid
    }
  );
}

function isDemoToken(token) {
  const decoded = jwt.decode(token);
  return Boolean(decoded && typeof decoded === "object" && decoded.iss === DEMO_TOKEN_ISSUER);
}

function verifyDemoToken(token) {
  return jwt.verify(token, getDemoJwtSecret(), {
    algorithms: ["HS256"],
    audience: DEMO_TOKEN_AUDIENCE,
    issuer: DEMO_TOKEN_ISSUER
  });
}

module.exports = {
  createDemoToken,
  DEMO_TOKEN_EXPIRES_SECONDS,
  isDemoToken,
  verifyDemoToken
};
