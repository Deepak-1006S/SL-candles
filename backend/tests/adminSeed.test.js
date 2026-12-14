import { startTestDB, stopTestDB, clearTestDB } from './setup.js';
import Admin from '../src/models/Admin.js';
import { REQUIRED_ADMIN_EMAILS, seedAdminAccounts } from '../src/seed/adminSeed.js';

const initialPassword = 'SeedOnlyTestPassword1!';

beforeAll(async () => {
  await startTestDB();
});

afterAll(async () => {
  await stopTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

describe('Admin account seeding', () => {
  test('creates active allowlisted accounts with hashed passwords and forced password changes', async () => {
    const result = await seedAdminAccounts({
      emails: REQUIRED_ADMIN_EMAILS,
      initialPassword,
    });

    expect(result.created).toEqual(REQUIRED_ADMIN_EMAILS);
    expect(result.verified).toEqual(REQUIRED_ADMIN_EMAILS);

    const admins = await Admin.find({ email: { $in: REQUIRED_ADMIN_EMAILS } }).select('+passwordHash');
    expect(admins).toHaveLength(2);
    for (const admin of admins) {
      expect(admin.isActive).toBe(true);
      expect(admin.mustChangePassword).toBe(true);
      expect(admin.passwordHash).not.toBe(initialPassword);
      await expect(admin.comparePassword(initialPassword)).resolves.toBe(true);
    }
  });

  test('is idempotent and does not overwrite existing admin state or password', async () => {
    await seedAdminAccounts({
      emails: REQUIRED_ADMIN_EMAILS,
      initialPassword,
    });

    const existing = await Admin.findOne({ email: REQUIRED_ADMIN_EMAILS[0] }).select('+passwordHash');
    existing.mustChangePassword = false;
    await existing.setPassword('ExistingAdminPassword1!');
    await existing.save();
    const existingHash = existing.passwordHash;

    const result = await seedAdminAccounts({
      emails: REQUIRED_ADMIN_EMAILS,
      initialPassword: 'DifferentSeedPassword2!',
    });

    expect(result.created).toEqual([]);
    expect(result.unchanged).toEqual(REQUIRED_ADMIN_EMAILS);
    const unchanged = await Admin.findOne({ email: REQUIRED_ADMIN_EMAILS[0] }).select('+passwordHash');
    expect(unchanged.passwordHash).toBe(existingHash);
    expect(unchanged.mustChangePassword).toBe(false);
    await expect(unchanged.comparePassword('ExistingAdminPassword1!')).resolves.toBe(true);
  });

  test('does not reactivate or otherwise modify an existing inactive account', async () => {
    const inactive = new Admin({
      email: REQUIRED_ADMIN_EMAILS[0],
      isActive: false,
      mustChangePassword: false,
    });
    await inactive.setPassword('ExistingAdminPassword1!');
    await inactive.save();

    await expect(
      seedAdminAccounts({
        emails: [REQUIRED_ADMIN_EMAILS[0]],
        initialPassword,
      })
    ).rejects.toThrow(/missing or inactive/i);

    const unchanged = await Admin.findOne({ email: REQUIRED_ADMIN_EMAILS[0] });
    expect(unchanged.isActive).toBe(false);
    expect(unchanged.mustChangePassword).toBe(false);
  });
});
