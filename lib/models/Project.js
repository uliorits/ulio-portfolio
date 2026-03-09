import mongoose from 'mongoose';
import { BLOCK_TYPES, TRACKS } from '@/lib/constants';

const BlockSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: BLOCK_TYPES,
      required: true
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  { _id: false }
);

const ProjectSchema = new mongoose.Schema(
  {
    track: {
      type: String,
      enum: TRACKS,
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    summary: {
      type: String,
      trim: true,
      maxlength: 600
    },
    tags: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true
    },
    featured: {
      type: Boolean,
      default: false,
      index: true
    },
    coverImage: {
      assetId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Asset'
      },
      url: String
    },
    blocks: {
      type: [BlockSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

ProjectSchema.index({ track: 1, slug: 1 }, { unique: true });
ProjectSchema.index({ track: 1, featured: 1, status: 1, updatedAt: -1 });

export default mongoose.models.Project || mongoose.model('Project', ProjectSchema);
