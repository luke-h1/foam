module.exports = {
  meta: { name: 'local' },
  rules: {
    'blank-line-after-block': require('./blank-line-after-block.cjs'),
    'blank-line-between-top-level': require('./blank-line-between-top-level.cjs'),
    'no-hardcoded-color': require('./no-hardcoded-color.cjs'),
    'prefer-alias-imports': require('./prefer-alias-imports.cjs'),
    'require-memoized-component-export': require('./require-memoized-component-export.cjs'),
  },
};
