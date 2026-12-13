const bcrypt = require("bcryptjs");
const { getDb } = require("../config/firebaseAdmin");
const { createDemoToken, DEMO_TOKEN_EXPIRES_SECONDS } = require("../config/demoAuth");

const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,30}$/;
const BCRYPT_ROUNDS = 12;

function getUsername(body) {
  if (!body || typeof body.username !== "string") return null;
  const username = body.username.trim();
  if (!USERNAME_PATTERN.test(username)) return null;
  return { username, normalized: username.toLowerCase() };
}

function validPassword(password) {
  return typeof password === "string" &&
    password.length >= 8 &&
    Buffer.byteLength(password, "utf8") <= 72;
}

function authResponse(user, token) {
  return {
    token,
    tokenType: "Bearer",
    expiresIn: DEMO_TOKEN_EXPIRES_SECONDS,
    user: {
      uid: user.uid,
      name: user.name,
      username: user.username,
      role: "user"
    }
  };
}

async function register(req, res, next) {
  try {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ error: "Provide account details." });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const usernameInfo = getUsername(body);
    const password = body.password;
    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({ error: "Full name must be between 2 and 100 characters." });
    }
    if (!usernameInfo) {
      return res.status(400).json({ error: "Username must be 3–30 characters using letters, numbers, periods, underscores, or hyphens." });
    }
    if (!validPassword(password)) {
      return res.status(400).json({ error: "Password must be at least 8 characters and no more than 72 UTF-8 bytes." });
    }
    if (password !== body.confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match." });
    }

    const uid = `demo_${usernameInfo.normalized}`;
    const user = {
      uid,
      name,
      username: usernameInfo.username,
      usernameNormalized: usernameInfo.normalized
    };
    const token = createDemoToken(user);
    const account = {
      ...user,
      passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
      role: "user",
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    };

    try {
      await getDb().collection("demoUsers").doc(uid).create(account);
    } catch (error) {
      if (error.code === 6 || error.code === "already-exists") {
        return res.status(409).json({ error: "That username is already taken. Choose another one." });
      }
      throw error;
    }

    return res.status(201).json(authResponse(user, token));
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const body = req.body;
    const usernameInfo = getUsername(body);
    const password = body && body.password;
    if (!usernameInfo || typeof password !== "string" || !password ||
        Buffer.byteLength(password, "utf8") > 72) {
      return res.status(401).json({ error: "Incorrect username or password." });
    }

    const uid = `demo_${usernameInfo.normalized}`;
    const accountRef = getDb().collection("demoUsers").doc(uid);
    const snapshot = await accountRef.get();
    const account = snapshot.exists ? snapshot.data() : null;
    const passwordMatches = account && typeof account.passwordHash === "string"
      ? await bcrypt.compare(password, account.passwordHash)
      : false;
    if (!passwordMatches) {
      return res.status(401).json({ error: "Incorrect username or password." });
    }

    const user = {
      uid: account.uid,
      name: account.name,
      username: account.username
    };
    const token = createDemoToken(user);
    await accountRef.update({ lastLoginAt: new Date().toISOString() });
    return res.json(authResponse(user, token));
  } catch (error) {
    return next(error);
  }
}

module.exports = { login, register };
