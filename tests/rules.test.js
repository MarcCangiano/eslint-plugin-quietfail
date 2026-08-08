import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import noEmptyCatch from '../lib/rules/no-empty-catch.js';
import noSwallowedRejection from '../lib/rules/no-swallowed-rejection.js';
import noUncheckedFetchResponse from '../lib/rules/no-unchecked-fetch-response.js';
import noTryAroundUnawaited from '../lib/rules/no-try-around-unawaited.js';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
});

// Every rule carries valid cases as well as invalid ones. A rule that fires on
// correct code gets switched off within a week, and a switched-off rule is
// worse than no rule because the config still lists it.

ruleTester.run('no-empty-catch', noEmptyCatch, {
  valid: [
    'try { risky(); } catch (err) { log(err); }',
    'try { risky(); } catch (err) { throw err; }',
    // Silence on purpose is fine. Silence by accident is the target.
    'try { risky(); } catch { /* the parse is optional here */ }',
  ],
  invalid: [
    { code: 'try { risky(); } catch (err) {}', errors: [{ messageId: 'empty' }] },
    { code: 'try { risky(); } catch {}', errors: [{ messageId: 'empty' }] },
    {
      code: 'try { risky(); } catch { /* nope */ }',
      options: [{ allowWithComment: false }],
      errors: [{ messageId: 'empty' }],
    },
  ],
});

ruleTester.run('no-swallowed-rejection', noSwallowedRejection, {
  valid: [
    'save().catch((err) => log(err));',
    'save().catch(handleError);',
    'save().catch(function (err) { report(err); });',
    // Not a promise catch at all.
    'const x = obj.catch;',
  ],
  invalid: [
    { code: 'save().catch(() => {});', errors: [{ messageId: 'swallowed' }] },
    { code: 'save().catch(function () {});', errors: [{ messageId: 'swallowed' }] },
    { code: 'save().catch(() => undefined);', errors: [{ messageId: 'swallowed' }] },
    { code: 'save().catch(() => null);', errors: [{ messageId: 'swallowed' }] },
  ],
});

ruleTester.run('no-unchecked-fetch-response', noUncheckedFetchResponse, {
  valid: [
    // The correct shape.
    `async function load() {
       const res = await fetch('/api');
       if (!res.ok) throw new Error(res.status);
       return res.json();
     }`,
    // Checking status instead of ok is equally fine.
    `async function load() {
       const res = await fetch('/api');
       if (res.status !== 200) return null;
       return res.text();
     }`,
    // Fetched but never read: not this rule's business.
    `async function ping() {
       const res = await fetch('/api');
       return res;
     }`,
    // Not a fetch.
    `async function load() {
       const res = await getThing();
       return res.json();
     }`,
  ],
  invalid: [
    {
      code: `async function load() {
        const res = await fetch('/api');
        return res.json();
      }`,
      errors: [{ messageId: 'unchecked' }],
    },
    {
      code: `async function load() {
        const res = await fetch('/api');
        const body = await res.text();
        return body;
      }`,
      errors: [{ messageId: 'unchecked' }],
    },
  ],
});

ruleTester.run('no-try-around-unawaited', noTryAroundUnawaited, {
  valid: [
    // Awaited, so the catch can actually catch.
    `async function save() {}
     async function run() {
       try { await save(); } catch (err) { rollback(err); }
     }`,
    // Sync function: the try/catch works normally.
    `function save() {}
     function run() {
       try { save(); } catch (err) { rollback(err); }
     }`,
    // Unknown identifier, so no guessing.
    `function run() {
       try { save(); } catch (err) { rollback(err); }
     }`,
  ],
  invalid: [
    {
      code: `async function save() {}
        async function run() {
          try { save(); } catch (err) { rollback(err); }
        }`,
      errors: [{ messageId: 'unawaited' }],
    },
    {
      // Declared as an async arrow, same trap.
      code: `const save = async () => {};
        async function run() {
          try { save(); } catch (err) { rollback(err); }
        }`,
      errors: [{ messageId: 'unawaited' }],
    },
  ],
});
