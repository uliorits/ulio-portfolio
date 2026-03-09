import bcrypt from 'bcryptjs';

export async function hashPassword(rawPassword) {
  return bcrypt.hash(rawPassword, 12);
}

export async function verifyPassword(rawPassword, hash) {
  return bcrypt.compare(rawPassword, hash);
}
