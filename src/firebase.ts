import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// Initialize Firestore with the specific custom database ID from the config
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');

export { doc, getDoc, setDoc };
