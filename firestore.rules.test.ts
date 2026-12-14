import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesSource = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules defines default-deny safety net and rules_version 2', () => {
  assert.match(rulesSource, /rules_version\s*=\s*'2'/);
  assert.match(rulesSource, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
});

test('every collection in firebase-blueprint.json has a corresponding match block', () => {
  const collections = Object.keys(blueprint.firestore || {});
  assert.ok(collections.length >= 10);
  for (const colPath of collections) {
    const baseName = colPath.split('/')[1];
    assert.ok(
      rulesSource.includes(`match /${baseName}/`),
      `Missing match block for collection ${baseName}`,
    );
  }
});

test('rules enforce SOS tripStatus == Started and email_verified checks', () => {
  assert.match(rulesSource, /tripStatus == 'Started'/);
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesSource, /isValidId\(/);
  assert.match(rulesSource, /affectedKeys\(\)\.hasOnly\(/);
});

test('rules have zero open reads or open writes', () => {
  assert.equal(/allow\s+(read|write)\s*:\s*if\s+true\s*;/.test(rulesSource), false);
});

test('rules enforce admin_activity_logs and accountStatus governance', () => {
  assert.match(rulesSource, /match \/admin_activity_logs\/\{logId\}/);
  assert.match(rulesSource, /isValidAdminActivityLog\(/);
  assert.match(rulesSource, /accountStatus/);
});
