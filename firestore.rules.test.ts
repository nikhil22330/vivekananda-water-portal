import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

/**
 * Static & Structural Verification of Firestore Rules against the "Dirty Dozen"
 * security specification in security_spec.md.
 */
const rulesContent = fs.readFileSync('firestore.rules', 'utf8');

test('Rule 1: Global default-deny safety net is present', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('Rule 2: Email spoofing blocked via email_verified == true check', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rulesContent, /nikhilthote39@gmail\.com/);
});

test('Rule 3: Applications PII reads and lists strictly restricted to isAdmin()', () => {
  assert.match(rulesContent, /match \/applications\/\{applicationId\}[\s\S]*?allow get: if isAdmin\(\)/);
  assert.match(rulesContent, /match \/applications\/\{applicationId\}[\s\S]*?allow list: if isAdmin\(\)/);
});

test('Rule 4: Shadow fields and status shortcutting blocked on application create', () => {
  assert.match(rulesContent, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesContent, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesContent, /incoming\(\)\.status == 'pending'/);
  assert.match(rulesContent, /data\.consentAccepted == true/);
});

test('Rule 5: Atomic receipt creation requires parent application existsAfter', () => {
  assert.match(rulesContent, /existsAfter\(\/databases\/\$\(database\)\/documents\/applications\/\$\(incoming\(\)\.applicationId\)\)/);
});

test('Rule 6: Admin privilege escalation blocked and settings protected', () => {
  assert.match(rulesContent, /match \/admins\/\{adminId\}[\s\S]*?allow create: if isAdmin\(\)/);
  assert.match(rulesContent, /match \/institution_settings\/\{settingId\}[\s\S]*?allow update: if isAdmin\(\)/);
});
