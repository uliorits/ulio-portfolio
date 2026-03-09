import mongoose from 'mongoose';
import { TRACKS } from '@/lib/constants';

const FooterLinksSchema = new mongoose.Schema(
  {
    track: {
      type: String,
      enum: TRACKS,
      required: true,
      unique: true
    },
    links: [
      {
        label: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true }
      }
    ]
  },
  { timestamps: true }
);

export default mongoose.models.FooterLinks || mongoose.model('FooterLinks', FooterLinksSchema);
