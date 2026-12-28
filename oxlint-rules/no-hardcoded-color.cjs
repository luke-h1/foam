const COLOR = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\(.*\))$/i;

module.exports = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      hardcodedColor:
        'Use a colour token from src/styles/themes.ts (for example theme.color.surface or theme.color.accent).',
    },
  },
  create(context) {
    return {
      Literal(node) {
        if (COLOR.test(String(node.value))) {
          context.report({ node, messageId: 'hardcodedColor' });
        }
      },
    };
  },
};
