import mongoose from 'mongoose';

const GlobalSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'global'
    },
    identity: {
      name: { type: String, default: 'Ulio' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      location: { type: String, default: '' },
      tagline: { type: String, default: '' }
    },
    contact: {
      website: { type: String, default: '' },
      github: { type: String, default: '' },
      linkedin: { type: String, default: '' }
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.models.GlobalSettings || mongoose.model('GlobalSettings', GlobalSettingsSchema);
