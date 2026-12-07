// Escape user input before using it inside a RegExp (prevents regex injection / ReDoS)
module.exports = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
