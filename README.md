# eslint-plugin-quietfail

ESLint rules for JavaScript that fails without telling anyone.

[![CI](https://github.com/MarcCangiano/eslint-plugin-quietfail/actions/workflows/ci.yml/badge.svg)](https://github.com/MarcCangiano/eslint-plugin-quietfail/actions/workflows/ci.yml)

The JavaScript sibling of [quietfail](https://github.com/MarcCangiano/quietfail), which does the same job for Python.

## Why

JavaScript is unusually good at losing errors. A rejection with no handler becomes a warning nobody reads. A `try` around a call you forgot to `await` catches nothing at all and still looks careful. And `fetch` resolves happily on a 500.

None of these throw where you're looking. That's the whole category.

## Install

```bash
npm install --save-dev eslint-plugin-quietfail
```

```js
// eslint.config.js
import quietfail from 'eslint-plugin-quietfail';

export default [quietfail.configs.recommended];
```

## Rules

### `no-unchecked-fetch-response`

The one worth installing the plugin for.

```js
const res = await fetch('/api/thing');
const data = await res.json();          // ← reported
```

`fetch` does not reject on 404 or 500. It resolves with a `Response` whose `ok` is false. On a 500 returning an HTML error page, `res.json()` throws a parse error and you go looking at your serialiser. On a 404 returning `{}`, you render an empty state and never learn the request failed.

Reading the body without ever consulting `ok`, `status` or `statusText` is what gets reported. A response that's fetched and never read is left alone.

### `no-try-around-unawaited`

```js
try {
  save(record);                          // ← reported: save is async
} catch (err) {
  rollback();                            // unreachable, always
}
```

The call returns a promise immediately, the block completes successfully, and the rejection surfaces later as an unhandled rejection with no connection to the handler written for it. Only calls to functions declared `async` in the same file are reported, so it doesn't guess about arbitrary identifiers.

### `no-swallowed-rejection`

```js
save().catch(() => {});                  // ← reported
save().catch(() => undefined);           // ← reported
save().catch((err) => log(err));         // fine
```

### `no-empty-catch`

```js
try { risky(); } catch (err) {}          // ← reported
try { risky(); } catch { /* optional */ } // fine, the comment is the decision
```

A comment inside an otherwise empty catch is treated as a deliberate choice. Silence on purpose is fine; silence by accident is the target. Set `allowWithComment: false` if you disagree.

## Deliberate silence should be stated

There is no option to make `no-swallowed-rejection` accept a bare `.catch(() => {})`, and that's on purpose. When you genuinely want to discard a rejection, say so where the next person will read it:

```js
// Best-effort cleanup; a failure here must not mask the test's real result.
// eslint-disable-next-line quietfail/no-swallowed-rejection
await api.delete(url).catch(() => undefined);
```

That line is reviewable. A bare `.catch(() => {})` is indistinguishable from an oversight, which is precisely why it's so common.

## It found two in my own code

Run against the compiled output of [wp-e2e-kit](https://github.com/MarcCangiano/wp-e2e-kit), it reported two `.catch(() => undefined)` handlers, both mine, both deliberate: one after a `waitForURL` where the cookie is the real assertion, one in a canary cleanup that must not mask a failure.

The rule was right to flag both. Deliberate silence that isn't written down is only silence.

## Prior art

`no-empty` covers empty blocks generally but exempts nothing about intent, and `@typescript-eslint/no-floating-promises` catches un-awaited promises but needs type information and doesn't know about `try`. These rules are narrower, need no type checker, and are aimed at one failure mode rather than one syntax.

## License

MIT
