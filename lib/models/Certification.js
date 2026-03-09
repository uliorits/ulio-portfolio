import mongoose from 'mongoose';

const CertificationSchema = new mongoose.Schema(
  {
    track: {
      type: String,
      enum: ['sc'],
      default: 'sc',
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    issuer: {
      type: String,
      required: true,
      trim: true
    },
    issuedOn: Date,
    expiresOn: Date,
    credentialUrl: String,
    order: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published'
    },
    badgeAsset: {
      assetId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Asset'
      },
      url: String
    }
  },
  {
    timestamps: true
  }
);

CertificationSchema.index({ track: 1, status: 1, order: 1 });

export default mongoose.models.Certification || mongoose.model('Certification', CertificationSchema);
