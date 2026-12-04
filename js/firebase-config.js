import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDD_3Dh60hkCud14YMrL3pI9Z6TB0xcylU",
  authDomain: "claire-delmont-platform.firebaseapp.com",
  projectId: "claire-delmont-platform",
  storageBucket: "claire-delmont-platform.firebasestorage.app",
  messagingSenderId: "999339657002",
  appId: "1:999339657002:web:c6afb14ee05680a71b8053"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);