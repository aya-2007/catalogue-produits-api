const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: Number.isInteger
    },
    comment: {
      type: String,
      maxlength: 500,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Un seul avis par utilisateur et par produit
reviewSchema.index(
  { product: 1, user: 1 },
  { unique: true }
);

// Index pour la pagination par curseur
reviewSchema.index({ product: 1, _id: -1 });

module.exports = mongoose.model('Review', reviewSchema);