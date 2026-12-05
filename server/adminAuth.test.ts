import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPasswordWithSalt,
  validateNewPasswordStrength,
  verifyPasswordHash,
} from './adminAuth.ts';
import { resolveConfinedUploadPath } from './uploadValidator.ts';
import { verifyWhatsAppWebhookChallenge } from './whatsappCloudApi.ts';

test('hashPasswordWithSalt and verifyPasswordHash use unique salts and reject wrong passwords', () => {
  const first = hashPasswordWithSalt('Thote@2026');
  const second = hashPasswordWithSalt('Thote@2026');
  assert.notEqual(first.salt, second.salt);
  assert.notEqual(first.hash, second.hash);

  assert.equal(verifyPasswordHash('Thote@2026', first.hash, first.salt), true);
  assert.equal(verifyPasswordHash('wrong-pass', first.hash, first.salt), false);
});

test('validateNewPasswordStrength enforces minimum length, diversity, and difference from old password', () => {
  assert.ok(validateNewPasswordStrength('short1', 'thote7588'));
  assert.ok(validateNewPasswordStrength('onlyletters', 'thote7588'));
  assert.ok(validateNewPasswordStrength('12345678', 'thote7588'));
  assert.ok(validateNewPasswordStrength('thote7588', 'thote7588'));
  assert.equal(validateNewPasswordStrength('Sanstha2026!', 'thote7588'), null);
});

test('resolveConfinedUploadPath blocks directory traversal attempts', () => {
  assert.equal(resolveConfinedUploadPath('/tmp/uploads', '../etc/passwd'), null);
  assert.equal(resolveConfinedUploadPath('/tmp/uploads', 'sub/file.mp4'), null);
  assert.equal(resolveConfinedUploadPath('/tmp/uploads', ''), null);
  const valid = resolveConfinedUploadPath('/tmp/uploads', 'video-123.mp4');
  assert.equal(valid, '/tmp/uploads/video-123.mp4');
});

test('verifyWhatsAppWebhookChallenge validates mode and token strictly', () => {
  const prev = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
  process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN = 'test_verify_token_123';
  try {
    assert.equal(
      verifyWhatsAppWebhookChallenge('subscribe', 'test_verify_token_123', 'challenge-abc'),
      'challenge-abc'
    );
    assert.equal(
      verifyWhatsAppWebhookChallenge('subscribe', 'wrong-token', 'challenge-abc'),
      null
    );
    assert.equal(
      verifyWhatsAppWebhookChallenge('unsubscribe', 'test_verify_token_123', 'challenge-abc'),
      null
    );
  } finally {
    if (prev === undefined) {
      delete process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
    } else {
      process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN = prev;
    }
  }
});
