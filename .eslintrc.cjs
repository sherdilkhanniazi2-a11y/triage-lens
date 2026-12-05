module.exports = {
  env: { browser: true, es2021: true },
  extends: ['eslint:recommended', 'plugin:react-hooks/recommended'],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
  plugins: ['react', 'react-hooks'],
  settings: {
    react: { version: 'detect' },
  },
  rules: {
    // eslint-plugin-react marks JSX identifiers as used; without these two
    // rules core no-unused-vars wrongly flags every UI Kit component.
    'react/jsx-uses-react': 'error',
    'react/jsx-uses-vars': 'error',
  },
};
