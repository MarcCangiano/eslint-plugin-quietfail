'use strict';

const noEmptyCatch = require('./rules/no-empty-catch');
const noSwallowedRejection = require('./rules/no-swallowed-rejection');
const noUncheckedFetchResponse = require('./rules/no-unchecked-fetch-response');
const noTryAroundUnawaited = require('./rules/no-try-around-unawaited');

const rules = {
  'no-empty-catch': noEmptyCatch,
  'no-swallowed-rejection': noSwallowedRejection,
  'no-unchecked-fetch-response': noUncheckedFetchResponse,
  'no-try-around-unawaited': noTryAroundUnawaited,
};

const plugin = {
  meta: { name: 'eslint-plugin-quietfail', version: '0.1.0' },
  rules,
};

// Flat config (ESLint 9+). Every rule is an error, not a warning: a warning for
// a swallowed failure is itself a swallowed failure.
plugin.configs = {
  recommended: {
    plugins: { quietfail: plugin },
    rules: {
      'quietfail/no-empty-catch': 'error',
      'quietfail/no-swallowed-rejection': 'error',
      'quietfail/no-unchecked-fetch-response': 'error',
      'quietfail/no-try-around-unawaited': 'error',
    },
  },
};

module.exports = plugin;
