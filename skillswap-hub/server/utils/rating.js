const mongoose = require('mongoose');
const Review = require('../models/Review');
const User = require('../models/User');

/** Recalculate a user's average rating + count from their Review documents. */
async function recalcUserRating(userId) {
  const [agg] = await Review.aggregate([
    { $match: { reviewee: new mongoose.Types.ObjectId(String(userId)) } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const rating = agg ? Math.round(agg.avg * 10) / 10 : 0;
  const ratingCount = agg ? agg.count : 0;
  await User.findByIdAndUpdate(userId, { rating, ratingCount });
  return { rating, ratingCount };
}

module.exports = { recalcUserRating };
