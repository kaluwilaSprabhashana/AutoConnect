import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC0Nd0xaYaVrnM7orqIp8k4QpMAEAtHm2o",
  authDomain: "autoconnect-2fbf3.firebaseapp.com",
  projectId: "autoconnect-2fbf3",
  storageBucket: "autoconnect-2fbf3.firebasestorage.app",
  messagingSenderId: "795451842684",
  appId: "1:795451842684:web:fc8f14bad39e742300e9f9"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);