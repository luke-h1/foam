const { useRef } = require('react');

const swiftUi = jest.requireActual('@expo/ui/swift-ui');

module.exports = {
  ...swiftUi,
  useNativeState: initial => useRef({ value: initial }).current,
};
