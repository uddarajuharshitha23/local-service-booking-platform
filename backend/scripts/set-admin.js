require("dotenv").config();
const { getAuthClient, getDb } = require("../config/firebaseAdmin");

async function promote() {
  const uid = process.argv[2];
  if (!uid) throw new Error("Usage: npm run set-admin -- <Firebase-Auth-UID>");
  const db = getDb();
  const demoAccount = await db.collection("demoUsers").doc(uid).get();
  if (demoAccount.exists) {
    throw new Error("Demo accounts cannot be promoted. Use a dedicated Firebase Authentication account.");
  }
  const auth = getAuthClient();
  const user = await auth.getUser(uid);
  const userRef = db.collection("users").doc(uid);
  const existingProfile = await userRef.get();
  const existingData = existingProfile.exists ? existingProfile.data() : {};
  const now = new Date().toISOString();
  await auth.setCustomUserClaims(uid, { ...(user.customClaims || {}), admin: true });
  await userRef.set({
    name: user.displayName || existingData.name || "",
    email: user.email || existingData.email || "",
    role: "admin",
    createdAt: existingData.createdAt || user.metadata.creationTime || now,
    updatedAt: now
  }, { merge: true });
  console.log(`Administrator access granted to ${user.email || uid}. Ask them to sign out and back in.`);
}

promote().catch((error) => {
  console.error("Could not grant administrator access:", error.message);
  process.exitCode = 1;
});
