const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

function loadEnvFile(filename) {
  const filePath = path.join(process.cwd(), filename);

  if (!fs.existsSync(filePath)) {
    return;
  }

  const lines = fs.readFileSync(filePath, 'utf8').split('\n');

  lines.forEach((line) => {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith('#')) {
      return;
    }

    const separatorIndex = trimmed.indexOf('=');

    if (separatorIndex === -1) {
      return;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();

    if (!process.env[key]) {
      process.env[key] = value;
    }
  });
}

async function main() {
  loadEnvFile('.env.local');
  loadEnvFile('.env');

  const mongoUri = process.env.MONGODB_URI;
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!mongoUri) {
    console.error('Missing MONGODB_URI. Set it in your environment before running the seed script.');
    process.exit(1);
  }

  if (!adminEmail || !adminPassword) {
    console.error('Missing ADMIN_EMAIL or ADMIN_PASSWORD. Set both before running the seed script.');
    process.exit(1);
  }

  await mongoose.connect(mongoUri, {
    bufferCommands: false,
    maxPoolSize: 5
  });

  const adminUserSchema = new mongoose.Schema(
    {
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
      },
      passwordHash: {
        type: String,
        required: true
      },
      passwordChangedAt: {
        type: Date,
        default: null
      }
    },
    {
      timestamps: true,
      collection: 'adminusers'
    }
  );

  const AdminUser = mongoose.models.AdminUser || mongoose.model('AdminUser', adminUserSchema);
  const existingAdmin = await AdminUser.findOne({}).lean();

  if (existingAdmin) {
    console.log(`Admin user already exists (${existingAdmin.email}). No changes made.`);
    await mongoose.disconnect();
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await AdminUser.create({
    email: adminEmail.toLowerCase(),
    passwordHash,
    passwordChangedAt: null
  });

  console.log(`Seeded admin user ${adminEmail.toLowerCase()}.`);
  await mongoose.disconnect();
  process.exit(0);
}

main().catch(async (error) => {
  console.error('Failed to seed admin user.');
  console.error(error instanceof Error ? error.message : error);

  try {
    await mongoose.disconnect();
  } catch {}

  process.exit(1);
});
