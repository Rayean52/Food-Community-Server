const fs = require('fs');
const key = fs.readFileSync('./food-community-52-firebase-admin.json', 'utf-8');
const base64 = Buffer.from(key).toString('base64');
console.log(base64)