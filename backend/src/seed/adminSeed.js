import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Admin from '../models/Admin.js';

export const REQUIRED_ADMIN_EMAILS = [
  'deepak1006.dev@gmail.com',
  'sangeethadeepak05@gmail.com',
];

export async function seedAdminAccounts({ emails, initialPassword }) {
  const targetEmails = [...new Set(emails.map((email) => email.trim().toLowerCase()).filter(Boolean))];
  if (targetEmails.length === 0) {
    throw new Error('No admin email addresses were configured.');
  }
  if (!initialPassword) {
    throw new Error('INITIAL_ADMIN_PASSWORD is not configured.');
  }

  const created = [];
  const unchanged = [];

  for (const email of targetEmails) {
    // eslint-disable-next-line no-await-in-loop
    const existing = await Admin.findOne({ email });
    if (existing) {
      unchanged.push(email);
      continue;
    }

    const admin = new Admin({
      email,
      mustChangePassword: true,
      isActive: true,
    });
    // Password hashing is delegated to the existing model method.
    // eslint-disable-next-line no-await-in-loop
    await admin.setPassword(initialPassword);

    try {
      // eslint-disable-next-line no-await-in-loop
      await admin.save();
      created.push(email);
    } catch (error) {
      if (error.code !== 11000) throw error;

      // A concurrent seed may have inserted this email after our initial lookup.
      // eslint-disable-next-line no-await-in-loop
      const racedAdmin = await Admin.findOne({ email });
      if (!racedAdmin) throw error;
      unchanged.push(email);
    }
  }

  const verifiedAdmins = await Admin.find({ email: { $in: targetEmails } })
    .select('email isActive')
    .lean();
  const verifiedByEmail = new Map(verifiedAdmins.map((admin) => [admin.email, admin]));
  const notActive = targetEmails.filter((email) => !verifiedByEmail.get(email)?.isActive);

  if (notActive.length > 0) {
    throw new Error(`Admin verification failed; missing or inactive account(s): ${notActive.join(', ')}`);
  }

  return { created, unchanged, verified: targetEmails };
}

async function run() {
  if (!env.initialAdminPassword) {
    throw new Error('INITIAL_ADMIN_PASSWORD is not configured.');
  }

  const missingAllowlistEmails = REQUIRED_ADMIN_EMAILS.filter((email) => !env.adminEmails.includes(email));
  if (missingAllowlistEmails.length > 0) {
    throw new Error(`ADMIN_EMAILS must include: ${missingAllowlistEmails.join(', ')}`);
  }

  await connectDB();
  try {
    const result = await seedAdminAccounts({
      emails: REQUIRED_ADMIN_EMAILS,
      initialPassword: env.initialAdminPassword,
    });
    result.created.forEach((email) => console.log(`[admin-seed] Created account: ${email}`));
    result.unchanged.forEach((email) => console.log(`[admin-seed] Existing account left unchanged: ${email}`));
    console.log(`[admin-seed] Verified ${result.verified.length} active admin account(s).`);
  } finally {
    await disconnectDB();
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  run().catch((error) => {
    console.error(`[admin-seed] Failed: ${error.message}`);
    process.exitCode = 1;
  });
}
