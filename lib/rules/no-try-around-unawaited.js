/**
 * A try/catch around a call you forgot to await catches nothing.
 *
 *   try {
 *     save(record);          // async, not awaited
 *   } catch (err) {
 *     rollback();            // unreachable, always
 *   }
 *
 * The call returns a promise immediately, the try block completes successfully,
 * and the rejection surfaces later as an unhandled rejection with no connection
 * to the handler written for it. The code reads as careful and is not.
 *
 * Only calls to functions declared async in the same file are reported, so this
 * does not guess about arbitrary identifiers.
 */
'use strict';

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'disallow un-awaited async calls inside a try block',
      recommended: true,
    },
    schema: [],
    messages: {
      unawaited:
        '"{{name}}" is async but is not awaited, so this try/catch can never catch its rejection. Await it, or attach a .catch.',
    },
  },

  create(context) {
    const asyncFns = new Set();

    return {
      // Collect async declarations first; ESLint traverses in source order, so
      // a function declared after its use still needs to be known. Both passes
      // run before Program:exit, where the reports are made.
      'FunctionDeclaration[async=true]'(node) {
        if (node.id) asyncFns.add(node.id.name);
      },
      'VariableDeclarator[init.async=true]'(node) {
        if (node.id.type === 'Identifier') asyncFns.add(node.id.name);
      },

      'TryStatement:exit'(node) {
        for (const statement of node.block.body) {
          if (statement.type !== 'ExpressionStatement') continue;
          const expr = statement.expression;
          if (expr.type !== 'CallExpression') continue;
          if (expr.callee.type !== 'Identifier') continue;
          if (!asyncFns.has(expr.callee.name)) continue;
          context.report({
            node: expr,
            messageId: 'unawaited',
            data: { name: expr.callee.name },
          });
        }
      },
    };
  },
};
