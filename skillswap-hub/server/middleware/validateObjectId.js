const mongoose = require('mongoose');

// validateObjectId('id', 'userId') -> 400 instead of a 500 CastError for malformed ids
module.exports = (...params) => (req, res, next) => {
  const names = params.length ? params : ['id'];
  for (const name of names) {
    const value = req.params[name];
    if (value !== undefined && !mongoose.Types.ObjectId.isValid(value)) {
      return res.status(400).json({ message: `Invalid ${name}` });
    }
  }
  next();
};
