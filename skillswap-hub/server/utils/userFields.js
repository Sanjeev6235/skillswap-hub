// Field projections so we never leak credentials, tokens or private data
const SENSITIVE = '-password -refreshToken -emailVerificationToken -passwordResetToken -passwordResetExpires -googleId -__v';

// What the logged-in user may see about themselves
const SELF_SELECT = SENSITIVE;

// What other users may see about someone (no email, bookmarks, xp log, etc.)
const PUBLIC_SELECT = `${SENSITIVE} -email -bookmarks -followers -following -xpHistory -emailVerified -isBanned -isActive -lastActiveDate`;

module.exports = { SELF_SELECT, PUBLIC_SELECT };
