const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  swap: { type: mongoose.Schema.Types.ObjectId, ref: 'SwapRequest' },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, maxlength: 1000 },
  skillExchanged: String,
  isAnonymous: { type: Boolean, default: false },
}, { timestamps: true });

// One review per reviewer per swap (reviews without a swap are not constrained here)
reviewSchema.index({ reviewer: 1, swap: 1 }, { unique: true, partialFilterExpression: { swap: { $type: 'objectId' } } });
reviewSchema.index({ reviewee: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);
