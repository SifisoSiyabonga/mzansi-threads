/**
 * The web address of the script that emails customers their order (see email/README.md).
 * It is safe to be public: the script only emails people about their own orders.
 * Leave it empty to switch order emails off.
 */
const LIVE_URL = 'https://script.google.com/macros/s/AKfycbyQRC3hRo-VIdf8TSqWVs6gDA3Fk4tEp4wCJ0WwxWw1IEyoO1l1pw3MYPQ9uYi7uaMU/exec';

// On your own computer, use the local test copy (node scripts/local-email.cjs). It never sends real email.
export const ORDER_EMAIL_URL = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://127.0.0.1:5055/' : LIVE_URL;
