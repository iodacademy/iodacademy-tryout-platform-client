'use client';

import { getApp, getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, browserLocalPersistence, getAuth, setPersistence } from 'firebase/auth';
import { collection, getDocs, getFirestore, limit, query, where } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? '',
};

export const isGoogleSSOConfigured = Object.values(firebaseConfig).every(Boolean);

const parseCsvEnv = (value: string | undefined, fallback: string[]) => {
  const parsed = (value ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  return parsed.length ? parsed : fallback;
};

const registeredEmailCollections = parseCsvEnv(process.env.NEXT_PUBLIC_FIREBASE_REGISTERED_EMAIL_COLLECTIONS, ['users']);
const registeredEmailFields = parseCsvEnv(process.env.NEXT_PUBLIC_FIREBASE_REGISTERED_EMAIL_FIELDS, ['email']);

let hasInitializedPersistence = false;

export const getFirebaseApp = () => {
  if (!isGoogleSSOConfigured) {
    return null;
  }

  if (getApps().length) {
    return getApp();
  }

  return initializeApp(firebaseConfig);
};

let dbInstance: any = null;
let authInstance: any = null;

export const getFirestoreClient = () => {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!dbInstance) {
    dbInstance = getFirestore(app);
  }
  return dbInstance;
};

export const getAuthClient = () => {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!authInstance) {
    authInstance = getAuth(app);
  }
  return authInstance;
};

export const getGoogleSSOClient = async () => {
  const app = getFirebaseApp();

  if (!app) {
    return null;
  }

  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  if (!hasInitializedPersistence) {
    hasInitializedPersistence = true;
    await setPersistence(auth, browserLocalPersistence);
  }

  return { auth, provider };
};

export const isEmailRegisteredInFirestore = async (email: string) => {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail) {
    return false;
  }

  const db = getFirestoreClient();

  if (!db) {
    return false;
  }

  const valuesToCheck = Array.from(new Set([normalizedEmail, email.trim()])).filter(Boolean);

  for (const collectionName of registeredEmailCollections) {
    for (const fieldName of registeredEmailFields) {
      for (const value of valuesToCheck) {
        const snapshot = await getDocs(query(collection(db, collectionName), where(fieldName, '==', value), limit(1)));

        if (!snapshot.empty) {
          return true;
        }
      }
    }
  }

  return false;
};