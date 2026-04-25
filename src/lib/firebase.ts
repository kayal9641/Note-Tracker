import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '@/firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);
export const auth = getAuth();

// Validate connection on boot
async function testConnection() {
  try {
    // Try to get a document. We don't care if it exists, just that we can talk to the server.
    await getDocFromServer(doc(db, 'stocks', 'connection-test-ping'));
    console.log('Firebase connected successfully');
  } catch (error) {
    // Only log error if it's a connection/config error, not a permission/missing error
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('offline') || msg.includes('configuration') || msg.includes('invalid') || msg.includes('network')) {
      console.error("Firebase Connection Warning:", error);
      // We don't show a toast here to avoid annoying the user on every refresh if they are just offline
    }
  }
}
testConnection();
