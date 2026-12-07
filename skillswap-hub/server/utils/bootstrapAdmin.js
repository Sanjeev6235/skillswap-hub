const User = require('../models/User');

/**
 * Creates (or promotes) an admin account from ADMIN_EMAIL / ADMIN_PASSWORD.
 * The password is only used when the account is first created, never overwritten.
 */
module.exports = async function bootstrapAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email) return;

  const existing = await User.findOne({ email });
  if (existing) {
    if (!existing.isAdmin || existing.role !== 'admin') {
      existing.isAdmin = true;
      existing.role = 'admin';
      await existing.save();
      console.log(`👑 Promoted ${email} to admin`);
    }
    return;
  }
  if (password.length < 8) {
    console.warn('⚠️  ADMIN_EMAIL is set but ADMIN_PASSWORD is missing/too short (min 8) – admin not created');
    return;
  }
  await User.create({
    name: process.env.ADMIN_NAME || 'Admin', email, password,
    isAdmin: true, role: 'admin', bio: 'Platform administrator', lastActiveDate: new Date(),
  });
  console.log(`👑 Admin account created: ${email}`);
};
