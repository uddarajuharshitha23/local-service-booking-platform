import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

export const firebaseConfig = {
  apiKey: "AIzaSyD0y_0voBM1SPs6aN1znelIApfXNdEpIGk",
  authDomain: "localservices-11346.firebaseapp.com",
  projectId: "localservices-11346",
  storageBucket: "localservices-11346.firebasestorage.app",
  appId: "1:1091978250548:web:e68d0eb1198a98666c7d61",
  messagingSenderId: "1091978250548",
  measurementId: "G-SLSWBK5D85"
};

export const firebaseConfigured = Object.values(firebaseConfig).every((value) =>
  typeof value === "string" && value.trim() && !value.startsWith("PASTE_")
);

export const app = firebaseConfigured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

export {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
};

export function getInitialUser() {
  if (!auth) return Promise.resolve(null);
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe();
      resolve(user);
    }, (error) => {
      unsubscribe();
      console.error("Firebase Authentication state could not be read.", error);
      resolve(null);
    });
  });
}
