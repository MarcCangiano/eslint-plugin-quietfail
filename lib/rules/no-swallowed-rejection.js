/**
 * `.catch(() => {})` is the promise-flavoured version of an empty catch, and it
 * is more common because it silences a warning the runtime would otherwise
 * print. The unhandled rejection was the only signal you had.
 */
'use strict';

function isNoop(node) {
  if (!node) return false;
  if (node.type === 'ArrowFunctionExpression') {
    if (node.body.type === 'BlockStatement') return node.body.body.length === 0;
    // `.catch(() => undefined)` and `.catch(() => null)` are no-ops too.
    return (
      (node.body.type === 'Identifier' && node.body.name === 'undefined') ||
      (node.body.type === 'Literal' && node.body.value === null)
    );
  }
  if (node.type === 'FunctionExpression') return node.body.body.length === 0;
  return false;
}

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'disallow promise catch handlers that discard the rejection',
      recommended: true,
    },
    schema: [],
    messages: {
      swallowed:
        'This catch handler discards the rejection. The unhandled-rejection warning was the only thing telling you the promise failed.',
    },
  },

  create(context) {
    return {
      CallExpression(node) {
        const callee = node.callee;
        if (callee.type !== 'MemberExpression') return;
        if (callee.property.type !== 'Identifier' || callee.property.name !== 'catch') return;
        const handler = node.arguments[0];
        if (isNoop(handler)) {
          context.report({ node: handler, messageId: 'swallowed' });
        }
      },
    };
  },
};
