/**
 * fetch() does not reject on 404 or 500. It resolves, happily, with a Response
 * whose ok is false.
 *
 * So this is not an error, and never throws:
 *
 *   const res = await fetch('/api/thing');
 *   const data = await res.json();
 *
 * On a 500 returning an HTML error page, res.json() throws a parse error that
 * gets reported as malformed JSON, and you go looking at the serialiser. On a
 * 404 returning `{}` you render an empty state and call it a day. Either way
 * the actual failure — the request did not succeed — is never surfaced.
 */
'use strict';

const BODY_READERS = new Set(['json', 'text', 'blob', 'arrayBuffer', 'formData']);
const STATUS_CHECKS = new Set(['ok', 'status', 'statusText']);

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'require checking response.ok before reading a fetch body',
      recommended: true,
    },
    schema: [],
    messages: {
      unchecked:
        'fetch() resolves on 404 and 500, so "{{name}}" may hold a failed response. Check {{name}}.ok before reading the body, or the failure is invisible.',
    },
  },

  create(context) {
    const source = context.sourceCode ?? context.getSourceCode();

    return {
      VariableDeclarator(node) {
        // Only `const x = await fetch(...)`. A bare `fetch()` promise passed
        // around is a different shape and out of scope for this rule.
        if (!node.init || node.init.type !== 'AwaitExpression') return;
        const call = node.init.argument;
        if (!call || call.type !== 'CallExpression') return;
        if (call.callee.type !== 'Identifier' || call.callee.name !== 'fetch') return;
        if (node.id.type !== 'Identifier') return;

        const [variable] = source.getDeclaredVariables(node);
        if (!variable) return;

        let readsBody = false;
        let checksStatus = false;

        for (const ref of variable.references) {
          const parent = ref.identifier.parent;
          if (!parent || parent.type !== 'MemberExpression') continue;
          if (parent.property.type !== 'Identifier') continue;
          const prop = parent.property.name;
          if (STATUS_CHECKS.has(prop)) checksStatus = true;
          if (BODY_READERS.has(prop)) readsBody = true;
        }

        // Reading the body without ever consulting the status is the bug. A
        // response that is fetched and never read is somebody else's problem.
        if (readsBody && !checksStatus) {
          context.report({
            node: node.id,
            messageId: 'unchecked',
            data: { name: node.id.name },
          });
        }
      },
    };
  },
};
