import admin from 'firebase-admin';
import serviceAccount from '../votaciones-firebase-adminsdk.json.json'; {type: "json" };

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
});

export const db = admin.firestore();
