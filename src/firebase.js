import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAKFJ-ysb0VgknVTy9k6p23x3YbuPBJVFk",
  authDomain: "quiz-app-ee4e1.firebaseapp.com",
  projectId: "quiz-app-ee4e1",
  storageBucket: "quiz-app-ee4e1.firebasestorage.app",
  messagingSenderId: "66511885496",
  appId: "1:66511885496:web:b927490590ef4592cbd04d",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Long polling works on networks where the default Firestore connection times out.
function createDb() {
  try {
    return initializeFirestore(app, { experimentalForceLongPolling: true });
  } catch (e) {
    // Already initialised (happens after a fast refresh): reuse it.
    return getFirestore(app);
  }
}

export const db = createDb();
export const auth = getAuth(app);
