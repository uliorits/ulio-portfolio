import mongoose from 'mongoose';
import { TRACKS } from '@/lib/constants';

const SkillGroupSchema = new mongoose.Schema(
  {
    track: {
      type: String,
      enum: TRACKS,
      required: true,
      index: true
    },
    sectionKey: {
      type: String,
      required: true,
      trim: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    order: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

SkillGroupSchema.index({ track: 1, sectionKey: 1, order: 1 });

export default mongoose.models.SkillGroup || mongoose.model('SkillGroup', SkillGroupSchema);
