const mongoose = require('mongoose');

/**
 * JWTs are stateless, so "logout" needs a blocklist: when a user logs out we
 * store their token here and the auth middleware rejects it from then on.
 * The TTL index (expires: 0) deletes each entry automatically once the
 * token's own expiry time passes, so the collection never grows forever.
 */
const blacklistedTokenSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('BlacklistedToken', blacklistedTokenSchema);
