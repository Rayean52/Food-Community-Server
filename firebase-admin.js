const admin = require("firebase-admin");

const serviceAccount = require("./food-community-52-firebase-admin.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

module.exports = admin;