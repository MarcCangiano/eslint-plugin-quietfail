/**
 * A catch block that does nothing is the most direct way to make a failure
 * invisible. The error was constructed, thrown, and caught, and then thrown
 * away by hand.
 */
'use strict';

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'disallow catch blocks that discard the error',
      recommended: true,
    },
    schema: [
      {
        type: 'object',
        properties: {
          // A comment inside an otherwise empty catch is a deliberate decision
          // and is left alone by default. Silence on purpose is fine; silence
          // by accident is the target.
          allowWithComment: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      empty:
        'This catch discards the error. Nothing raises, nothing logs, and nothing goes red. Log it, re-throw it, or handle it.',
    },
  },

  create(context) {
    const allowWithComment = context.options[0]?.allowWithComment !== false;
    const source = context.sourceCode ?? context.getSourceCode();

    return {
      CatchClause(node) {
        if (node.body.body.length > 0) return;
        if (allowWithComment && source.getCommentsInside(node.body).length > 0) return;
        context.report({ node, messageId: 'empty' });
      },
    };
  },
};
