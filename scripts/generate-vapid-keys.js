// Genera las claves VAPID para Web Push.
// Uso: npm run vapid  →  copia los valores a tu .env
const webpush = require("web-push");

const keys = webpush.generateVAPIDKeys();
console.log("VAPID_PUBLIC_KEY=" + keys.publicKey);
console.log("VAPID_PRIVATE_KEY=" + keys.privateKey);
console.log("");
console.log("# Además, añade al .env del cliente (NEXT_PUBLIC_):");
console.log('NEXT_PUBLIC_VAPID_PUBLIC_KEY="' + keys.publicKey + '"');
