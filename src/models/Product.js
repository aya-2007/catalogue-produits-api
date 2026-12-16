const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Le titre est obligatoire'],
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    category: {
      type: String,
      required: [true, 'La categorie est obligatoire'],
      trim: true,
      index: true
    },
    price: {
      type: Number,
      required: [true, 'Le prix est obligatoire'],
      min: 0
    },
    stock: {
      type: Number,
      default: 0,
      min: 0
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0
    },
    thumbnail: {
  type: String,
  default: ''
},
isDeleted: {
  type: Boolean,
  default: false
},
deletedAt: {
  type: Date,
  default: null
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

productSchema.index({ category: 1, price: 1 });

productSchema.index(
  { title: 'text', description: 'text' },
  {
    name: 'title_text_description_text',
    weights: {
      title: 3,
      description: 1
    },
    default_language: 'english'
  }
);

module.exports = mongoose.model('Product', productSchema);