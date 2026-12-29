const COLOR = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\(.*\))$/i;
const CSS_COLOR = /:\s*#[0-9a-f]{3,8}(?![\w-])|(rgb|hsl)a?\(\s*\d/i;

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
      TemplateElement(node) {
        const text = node.value.raw;

        if (COLOR.test(text) || CSS_COLOR.test(text)) {
          context.report({ node, messageId: 'hardcodedColor' });
        }
      },
    };
  },
};
