const crypto = require('crypto');
const mongoose = require('mongoose');

// A person's private namespace is derived from their license key, so the same
// key always maps to the same accounts (this matches the migrated data).
function ownerIdFor(key) {
  return crypto.createHash('sha256').update(String(key)).digest('hex').slice(0, 24);
}

// The licenses live in the `jules-licensing` database on the same cluster, and
// are managed in the Jules admin panel. We read them directly so disabling or
// expiring a license there takes effect here immediately.
function licenses() {
  return mongoose.connection.useDb('jules-licensing', { useCache: true }).collection('licenses');
}

// Decide whether a key may unlock the app.
//   { ok:false, reason:'invalid'|'disabled'|'expired' }
//   { ok:true, ownerId, isOwner }
// Owner licenses (isOwner===true) bypass the active/expiry checks entirely, so
// the app owner can never be locked out — even by their own revocations.
async function validateLicense(key) {
  const lic = await licenses().findOne({ key: String(key) });
  if (!lic) return { ok: false, reason: 'invalid' };

  const ownerId = ownerIdFor(key);
  if (lic.isOwner === true) return { ok: true, ownerId, isOwner: true };

  if (lic.isActive === false) return { ok: false, reason: 'disabled' };
  if (lic.expiresAt && new Date(lic.expiresAt).getTime() < Date.now()) {
    return { ok: false, reason: 'expired' };
  }
  return { ok: true, ownerId, isOwner: false };
}

module.exports = { validateLicense, ownerIdFor, licenses };
