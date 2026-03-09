import mongoose from 'mongoose';
import { TRACKS } from '@/lib/constants';

const AssetSchema = new mongoose.Schema(
  {
    track: {
      type: String,
      enum: [...TRACKS, 'global'],
      default: 'global'
    },
    title: {
      type: String,
      trim: true
    },
    kind: {
      type: String,
      enum: ['image', 'video', 'file', 'resume'],
      default: 'file'
    },
    url: {
      type: String,
      required: true
    },
    publicId: {
      type: String,
      required: true
    },
    format: String,
    bytes: Number,
    mimeType: String,
    resourceType: String,
    originalFilename: String,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AdminUser'
    }
  },
  {
    timestamps: true
  }
);

AssetSchema.index({ track: 1, createdAt: -1 });

export default mongoose.models.Asset || mongoose.model('Asset', AssetSchema);
