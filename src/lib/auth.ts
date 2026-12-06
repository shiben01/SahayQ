import bcrypt from 'bcryptjs';

export async function verifyAdminCredentials(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredHash = process.env.ADMIN_PASSWORD_HASH?.trim();

  if (!configuredEmail || !configuredHash) {
    return { ok: false, error: 'Admin authentication is not configured' };
  }

  if (email.trim().toLowerCase() !== configuredEmail) {
    return { ok: false, error: 'Invalid credentials' };
  }

  const passwordValid = await bcrypt.compare(password, configuredHash);
  if (!passwordValid) {
    return { ok: false, error: 'Invalid credentials' };
  }

  return { ok: true };
}
