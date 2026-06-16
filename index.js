const admin = require("firebase-admin");
const functions = require("firebase-functions");

admin.initializeApp();

const db = admin.firestore();

exports.checkVipExpiry = functions.pubsub
  .schedule("every 10 minutes")
  .onRun(async () => {
    const now = Date.now();

    const usersRef = db.collection("users");
    const snapshot = await usersRef.where("premium", "==", true).get();

    if (snapshot.empty) {
      console.log("No premium users found.");
      return null;
    }

    const batch = db.batch();
    let count = 0;

    snapshot.forEach((doc) => {
      const data = doc.data();

      if (data.premiumExpire && data.premiumExpire < now) {
        batch.update(doc.ref, {
          premium: false,
          premiumExpire: null,
        });
        count++;
      }
    });

    await batch.commit();

    console.log("Expired VIP users removed:", count);
    return null;
  });