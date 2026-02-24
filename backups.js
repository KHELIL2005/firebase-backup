const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');
const cron = require('node-cron');

// ===== LOAD SERVICE ACCOUNT FROM ENV =====
const serviceAccount = JSON.parse(process.env.FIREBASE_KEY);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function backupFirestore() {
  try {
    console.log("Starting Firestore backup...");

    const collections = await db.listCollections();
    const backupData = {};

    for (const collection of collections) {
      const snapshot = await collection.get();
      backupData[collection.id] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    }

    const fileName = `backup-${new Date().toISOString().split('T')[0]}.json`;

    fs.writeFileSync(fileName, JSON.stringify(backupData, null, 2));

    console.log("Backup completed:", fileName);

  } catch (error) {
    console.error("Backup failed:", error);
  }
}

// Run immediately
backupFirestore();

// Schedule daily at 2 AM
cron.schedule('0 2 * * *', () => {
  backupFirestore();
});
