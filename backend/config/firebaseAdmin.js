const { cert, initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

let firebaseApp;

function getAdmin() {
  if (!firebaseApp) {
    const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!rawServiceAccount || !process.env.FIREBASE_PROJECT_ID) {
      throw new Error(
        "Firebase Admin is not configured. Set FIREBASE_SERVICE_ACCOUNT_JSON and FIREBASE_PROJECT_ID in the project root .env file."
      );
    }

    let serviceAccount;
    try {
      serviceAccount = JSON.parse(rawServiceAccount);
    } catch {
      throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must be valid JSON.");
    }
    if (serviceAccount.project_id !== process.env.FIREBASE_PROJECT_ID) {
      throw new Error("FIREBASE_PROJECT_ID must match project_id in the service-account JSON.");
    }

    firebaseApp = initializeApp({
      credential: cert(serviceAccount),
      projectId: process.env.FIREBASE_PROJECT_ID
    });
  }
  return firebaseApp;
}

function getAuthClient() {
  return getAuth(getAdmin());
}

function getDb() {
  return getFirestore(getAdmin());
}

module.exports = { getAdmin, getAuthClient, getDb };
