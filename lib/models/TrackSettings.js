import mongoose from 'mongoose';
import { TRACKS } from '@/lib/constants';

const LinkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const TrackSettingsSchema = new mongoose.Schema(
  {
    track: {
      type: String,
      enum: TRACKS,
      required: true,
      unique: true
    },
    hero: {
      name: { type: String, default: 'Ulio' },
      role: { type: String, default: '' },
      subtitle: { type: String, default: '' },
      ctas: {
        type: [LinkSchema],
        default: []
      }
    },
    sectionVisibility: {
      type: Map,
      of: Boolean,
      default: {}
    },
    sectionOrder: {
      type: [String],
      default: []
    },
    socialLinks: {
      type: [LinkSchema],
      default: []
    },
    resumeAsset: {
      assetId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Asset'
      },
      url: String,
      label: String
    },
    featuredProjectIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Project' }],
      default: []
    },
    theme: {
      accentColor: {
        type: String,
        default: '#33d07a'
      }
    },
    about: {
      heading: {
        type: String,
        default: 'About'
      },
      body: {
        type: String,
        default: ''
      }
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.models.TrackSettings || mongoose.model('TrackSettings', TrackSettingsSchema);
