import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const ts = require('../node_modules/typescript');

function loadTsModule(relPath, extraMocks = {}) {
  const fullPath = path.resolve(import.meta.dirname, relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const localRequire = (specifier) => {
    if (extraMocks[specifier]) return extraMocks[specifier];
    return require(specifier);
  };
  const fn = new vm.Script(`(function(exports, require, module) {\n${outputText}\n})`).runInThisContext();
  fn(mod.exports, localRequire, mod);
  return mod.exports;
}

const formatMod = loadTsModule('../src/utils/format.ts');
const txMod = loadTsModule('../src/utils/transaction.ts', {
  './format': formatMod,
});
const authMod = loadTsModule('../src/utils/auth.ts');

test('calculateTransactionPricing computes subtotal, early-bird 30%, and 5% admin fee', () => {
  const base = txMod.calculateTransactionPricing(500000, 2, []);
  assert.equal(base.subtotal, 1000000);
  assert.equal(base.earlyBirdDiscount, 0);
  assert.equal(base.adminFee, 50000);
  assert.equal(base.adminFeeWaived, false);
  assert.equal(base.total, 1050000);

  const early = txMod.calculateTransactionPricing(500000, 2, ['early-bird']);
  assert.equal(early.earlyBirdDiscount, 300000);
  assert.equal(early.adminFee, 35000); // 5% of 700.000
  assert.equal(early.total, 735000);

  const both = txMod.calculateTransactionPricing(500000, 2, ['early-bird', 'new-user']);
  assert.equal(both.earlyBirdDiscount, 300000);
  assert.equal(both.adminFee, 0);
  assert.equal(both.adminFeeWaived, true);
  assert.equal(both.total, 700000);
});

test('resolvePromoCode normalizes valid codes and rejects unknown ones', () => {
  const eb = txMod.resolvePromoCode('  earlybird30 ');
  assert.equal(eb?.promoId, 'early-bird');
  const nu = txMod.resolvePromoCode('NEWUSER2026');
  assert.equal(nu?.promoId, 'new-user');
  assert.equal(txMod.resolvePromoCode('INVALID'), null);
});

test('validateBuyerInput checks name, email, phone, and optional 16-digit NIK', () => {
  const invalid = txMod.validateBuyerInput({
    name: 'A',
    email: 'not-email',
    phone: '0812',
    nik: '123',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.nik);

  const valid = txMod.validateBuyerInput({
    name: 'Alya Nadhira',
    email: 'alya@sonata.id',
    phone: '081234567890',
    nik: '3174012345678901',
  });
  assert.equal(valid.valid, true);
});

test('validatePaymentInput enforces e-wallet phone and card fields', () => {
  assert.equal(txMod.validatePaymentInput({ channel: 'qris' }).valid, true);
  assert.equal(txMod.validatePaymentInput({ channel: 'va', bankId: 'BCA' }).valid, true);

  const badWallet = txMod.validatePaymentInput({
    channel: 'ewallet',
    ewalletId: 'GoPay',
    ewalletPhone: '0812',
  });
  assert.equal(badWallet.valid, false);

  const badCard = txMod.validatePaymentInput({
    channel: 'card',
    cardNumber: '4242',
    cardName: 'ALYA',
    cardExpiry: '13/28',
    cardCvv: '12',
  });
  assert.equal(badCard.valid, false);

  const okCard = txMod.validatePaymentInput({
    channel: 'card',
    cardNumber: '4242 4242 4242 4242',
    cardName: 'ALYA NADHIRA',
    cardExpiry: '12/28',
    cardCvv: '123',
  });
  assert.equal(okCard.valid, true);
});

test('VA generator, seat generator, timer, and receipt formatter produce expected outputs', () => {
  const va = txMod.generateVirtualAccount('BCA', 'seed-123');
  assert.match(va, /^88019 \d{4} \d{4}$/);

  assert.equal(txMod.generateSeatNumbers('festival', 3), 'Zona Berdiri 3x');
  assert.equal(txMod.generateSeatNumbers('vip', 2, 15), 'V-15, V-16');
  assert.equal(txMod.generateSeatNumbers('regular', 2, 20), 'R-20, R-21');

  assert.equal(txMod.formatRemainingTimer(125), '02:05');
  assert.equal(txMod.formatRemainingTimer(-5), '00:00');

  const receipt = txMod.buildReceiptShareText({
    orderCode: 'INV-SNT-123456',
    ticketCode: 'SNT-654321',
    concertTitle: 'Synchronize Festival 2026',
    concertDate: '2026-10-03',
    concertTime: '15:00 WIB',
    concertVenue: 'Gambir Expo Kemayoran',
    concertCity: 'Jakarta',
    tierName: 'VIP',
    quantity: 2,
    seatNumbers: 'V-15, V-16',
    buyerName: 'Alya Nadhira',
    paymentLabel: 'QRIS Instan',
    subtotal: 1620000,
    discountAmount: 486000,
    adminFee: 0,
    adminFeeWaived: true,
    total: 1134000,
    paidAt: '2026-12-02T16:50:00.000Z',
  });
  assert.ok(receipt.includes('INV-SNT-123456'));
  assert.ok(receipt.includes('SNT-654321'));
  assert.ok(receipt.includes('Rp 1.134.000'));
});

test('auth helpers validate login/register inputs, prevent duplicate email, and authenticate', () => {
  const accounts = authMod.mergeAccountsWithDefault(null);
  assert.equal(accounts.length, 1);

  const badLogin = authMod.validateLoginInput({ email: 'invalid', password: '123' });
  assert.equal(badLogin.valid, false);
  assert.ok(badLogin.errors.email);
  assert.ok(badLogin.errors.password);

  const demoAuth = authMod.authenticateAccount(accounts, '  ALYA.NADHIRA@SONATA.ID ', 'sonata123');
  assert.equal(demoAuth.ok, true);

  const wrongPw = authMod.authenticateAccount(accounts, 'alya.nadhira@sonata.id', 'wrongpass');
  assert.equal(wrongPw.ok, false);

  const badReg = authMod.validateRegisterInput({
    name: 'N',
    email: 'bad',
    phone: '081',
    password: '123',
    confirmPassword: '456',
  });
  assert.equal(badReg.valid, false);
  assert.ok(badReg.errors.name);
  assert.ok(badReg.errors.email);
  assert.ok(badReg.errors.phone);
  assert.ok(badReg.errors.password);
  assert.ok(badReg.errors.confirmPassword);

  const dupReg = authMod.registerNewAccount(accounts, {
    name: 'Alya Copy',
    email: 'ALYA.NADHIRA@sonata.id',
    phone: '081299998888',
    password: 'password123',
  });
  assert.equal(dupReg.ok, false);
  assert.equal(dupReg.field, 'email');

  const okReg = authMod.registerNewAccount(accounts, {
    name: 'Nabil Pratama',
    email: 'nabil@sonata.id',
    phone: '081234567899',
    password: 'Password123',
  });
  assert.equal(okReg.ok, true);
  assert.equal(
    authMod.authenticateAccount(okReg.nextAccounts, 'nabil@sonata.id', 'password123').ok,
    false
  );
  assert.equal(
    authMod.authenticateAccount(okReg.nextAccounts, 'other@sonata.id', 'Password123').ok,
    false
  );
  assert.equal(
    authMod.authenticateAccount(okReg.nextAccounts, 'nabil@sonata.id', 'Password123').ok,
    true
  );
});

test('all local assets, public web images, and Ionicons.ttf exist and are non-empty', () => {
  const rootDir = path.resolve(import.meta.dirname, '..');
  const concertsSource = fs.readFileSync(path.join(rootDir, 'src/data/concerts.ts'), 'utf8');

  const reqMatches = [...concertsSource.matchAll(/require\(['"]\.\.\/\.\.\/(assets\/[^'"]+)['"]\)/g)];
  assert.ok(reqMatches.length >= 10, 'Expected local asset requires in concerts.ts');
  for (const [, relAsset] of reqMatches) {
    const full = path.join(rootDir, relAsset);
    assert.ok(fs.existsSync(full), `Missing local asset: ${relAsset}`);
    assert.ok(fs.statSync(full).size > 1000, `Empty/corrupt local asset: ${relAsset}`);
  }

  const webMatches = [...concertsSource.matchAll(/['"](\/images\/[^'"]+)['"]/g)];
  assert.ok(webMatches.length >= 10, 'Expected webImage paths in concerts.ts');
  for (const [, webUri] of webMatches) {
    const full = path.join(rootDir, 'public', webUri);
    assert.ok(fs.existsSync(full), `Missing public web image: ${webUri}`);
    assert.ok(fs.statSync(full).size > 1000, `Empty/corrupt public web image: ${webUri}`);
  }

  const ioniconsFont = path.join(rootDir, 'public/fonts/Ionicons.ttf');
  assert.ok(fs.existsSync(ioniconsFont), 'Missing public/fonts/Ionicons.ttf');
  assert.ok(fs.statSync(ioniconsFont).size > 100000, 'Ionicons.ttf appears truncated');
});
