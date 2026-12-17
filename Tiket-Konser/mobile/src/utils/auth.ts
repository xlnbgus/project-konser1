export type UserRole = 'user' | 'admin' | 'super_admin';

export interface RegisteredAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role?: UserRole;
  createdAt: string;
}

export interface AuthSession {
  userId: string;
  email: string;
  name: string;
  phone?: string;
  role: UserRole;
  token?: string;
  loggedInAt: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export type LoginFieldErrors = Partial<Record<'email' | 'password', string>>;
export type RegisterFieldErrors = Partial<
  Record<'name' | 'email' | 'phone' | 'password' | 'confirmPassword', string>
>;

export const DEFAULT_DEMO_ACCOUNT: RegisteredAccount = {
  id: 'demo-alya',
  name: 'Alya Nadhira',
  email: 'alya.nadhira@sonata.id',
  phone: '081234567890',
  password: 'sonata123',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function mergeAccountsWithDefault(
  persisted?: RegisteredAccount[] | null
): RegisteredAccount[] {
  const list = Array.isArray(persisted)
    ? persisted.filter(
        (acc) =>
          acc &&
          typeof acc.email === 'string' &&
          typeof acc.password === 'string' &&
          typeof acc.name === 'string'
      )
    : [];

  const hasDemo = list.some(
    (acc) => normalizeEmail(acc.email) === normalizeEmail(DEFAULT_DEMO_ACCOUNT.email)
  );

  return hasDemo ? list : [DEFAULT_DEMO_ACCOUNT, ...list];
}

export function validateLoginInput(input: LoginInput): {
  valid: boolean;
  errors: LoginFieldErrors;
} {
  const errors: LoginFieldErrors = {};
  const email = normalizeEmail(input.email);

  if (!email) {
    errors.email = 'Alamat email wajib diisi.';
  } else if (!EMAIL_RE.test(email)) {
    errors.email = 'Format alamat email tidak valid.';
  }

  if (!input.password) {
    errors.password = 'Kata sandi wajib diisi.';
  } else if (input.password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateRegisterInput(input: RegisterInput): {
  valid: boolean;
  errors: RegisterFieldErrors;
} {
  const errors: RegisterFieldErrors = {};
  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  const phoneDigits = input.phone.replace(/\D/g, '');

  if (name.length < 2) {
    errors.name = 'Nama lengkap minimal 2 karakter.';
  }

  if (!email) {
    errors.email = 'Alamat email wajib diisi.';
  } else if (!EMAIL_RE.test(email)) {
    errors.email = 'Masukkan alamat email yang valid.';
  }

  if (phoneDigits.length < 9 || phoneDigits.length > 15) {
    errors.phone = 'Nomor WhatsApp/HP harus 9–15 digit angka.';
  }

  if (!input.password || input.password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter.';
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = 'Konfirmasi kata sandi wajib diisi.';
  } else if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function authenticateAccount(
  accounts: RegisteredAccount[],
  rawEmail: string,
  password: string
): { ok: true; account: RegisteredAccount } | { ok: false; error: string } {
  const email = normalizeEmail(rawEmail);
  const matched = accounts.find((acc) => normalizeEmail(acc.email) === email);

  if (!matched || matched.password !== password) {
    return {
      ok: false,
      error: 'Email atau kata sandi salah. Periksa kembali atau daftar akun baru.',
    };
  }

  return { ok: true, account: matched };
}

export function registerNewAccount(
  accounts: RegisteredAccount[],
  input: Omit<RegisterInput, 'confirmPassword'>
):
  | { ok: true; account: RegisteredAccount; nextAccounts: RegisteredAccount[] }
  | { ok: false; field?: 'email'; error: string } {
  const email = normalizeEmail(input.email);
  const exists = accounts.some((acc) => normalizeEmail(acc.email) === email);

  if (exists) {
    return {
      ok: false,
      field: 'email',
      error: 'Email ini sudah terdaftar. Silakan masuk melalui halaman Login.',
    };
  }

  const account: RegisteredAccount = {
    id: `usr-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
    name: input.name.trim(),
    email,
    phone: input.phone.replace(/\D/g, ''),
    password: input.password,
    createdAt: new Date().toISOString(),
  };

  return {
    ok: true,
    account,
    nextAccounts: [account, ...accounts],
  };
}
