import mongoose from 'mongoose';
import { TRACKS } from '@/lib/constants';

const SkillSchema = new mongoose.Schema(
  {
    track: {
      type: String,
      enum: TRACKS,
      required: true,
      index: true
    },
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SkillGroup',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    proficiency: {
      type: String,
      trim: true,
      default: ''
    },
    tags: {
      type: [String],
      default: []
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

SkillSchema.index({ track: 1, groupId: 1, order: 1 });

export default mongoose.models.Skill || mongoose.model('Skill', SkillSchema);
