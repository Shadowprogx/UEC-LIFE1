import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FACULTY_NAME,
  findRegisteredAccount,
  normalizeUniversityId,
  validateRegistrationForm,
  verifyRegisteredPassword,
} from './authAccounts';

test('validateRegistrationForm rejects empty or short full name', () => {
  const result = validateRegistrationForm({
    role: 'Student',
    fullName: 'Al',
    universityId: '26109999',
    email: 'ali@uec.edu.eg',
    faculty: DEFAULT_FACULTY_NAME,
    password: 'password123',
    confirmPassword: 'password123',
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.field, 'fullName');
  }
});

test('validateRegistrationForm enforces numeric-only student university ID', () => {
  const result = validateRegistrationForm({
    role: 'Student',
    fullName: 'Nour Hassan',
    universityId: '123',
    email: 'nour@uec.edu.eg',
    faculty: DEFAULT_FACULTY_NAME,
    password: 'password123',
    confirmPassword: 'password123',
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.field, 'universityId');
  }
});

test('validateRegistrationForm rejects invalid email and mismatched passwords', () => {
  const badEmail = validateRegistrationForm({
    role: 'Student',
    fullName: 'Nour Hassan',
    universityId: '26109999',
    email: 'not-an-email',
    faculty: DEFAULT_FACULTY_NAME,
    password: 'password123',
    confirmPassword: 'password123',
  });
  assert.equal(badEmail.ok, false);
  if (!badEmail.ok) {
    assert.equal(badEmail.field, 'email');
  }

  const mismatch = validateRegistrationForm({
    role: 'Student',
    fullName: 'Nour Hassan',
    universityId: '26109999',
    email: 'nour@uec.edu.eg',
    faculty: DEFAULT_FACULTY_NAME,
    password: 'password123',
    confirmPassword: 'password456',
  });
  assert.equal(mismatch.ok, false);
  if (!mismatch.ok) {
    assert.equal(mismatch.field, 'confirmPassword');
  }
});

test('validateRegistrationForm creates normalized account, verifies password, and blocks duplicates', () => {
  const created = validateRegistrationForm({
    role: 'Student',
    fullName: '  Nour   Hassan  ',
    universityId: '26109999',
    email: 'Nour.Hassan@UEC.EDU.EG ',
    faculty: DEFAULT_FACULTY_NAME,
    password: 'uec2026!',
    confirmPassword: 'uec2026!',
  });

  assert.equal(created.ok, true);
  if (!created.ok) return;

  assert.equal(created.account.fullName, 'Nour Hassan');
  assert.equal(created.account.universityId, '26109999');
  assert.equal(created.account.email, 'nour.hassan@uec.edu.eg');
  assert.equal(created.account.faculty, 'Computer Science & AI');
  assert.notEqual(created.account.passwordHash, 'uec2026!');

  assert.equal(verifyRegisteredPassword(created.account, 'uec2026!'), true);
  assert.equal(verifyRegisteredPassword(created.account, 'wrongpass'), false);

  const found = findRegisteredAccount([created.account], 'Student', '26109999');
  assert.equal(found?.fullName, 'Nour Hassan');

  const duplicate = validateRegistrationForm(
    {
      role: 'Student',
      fullName: 'Another User',
      universityId: '26109999',
      email: 'other@uec.edu.eg',
      faculty: DEFAULT_FACULTY_NAME,
      password: 'password123',
      confirmPassword: 'password123',
    },
    [created.account]
  );
  assert.equal(duplicate.ok, false);
  if (!duplicate.ok) {
    assert.equal(duplicate.field, 'universityId');
  }
});

test('normalizeUniversityId strips non-digits for Student and uppercases Faculty IDs', () => {
  assert.equal(normalizeUniversityId('Student', '26a10-0477'), '26100477');
  assert.equal(normalizeUniversityId('Doctor', ' dr-109 '), 'DR-109');
  assert.equal(normalizeUniversityId('Teaching Assistant', 'ta-209'), 'TA-209');
});
