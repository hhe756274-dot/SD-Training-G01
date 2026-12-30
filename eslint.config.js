import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      'data/**',
      'coverage/**',
      // 课程包原样 vendor 进来的门禁脚本（gate-check / ac-coverage / trace-* 等）：
      // 由课程维护、由 node 直接跑，不属于本组应用源码；它们用 console/process 会被 no-undef 全量误报。
      'tools/**',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    // 浏览器端脚本：只有全局对象需要放行，其余规则照常
    files: ['public/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: {
        document: 'readonly',
        window: 'readonly',
        fetch: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        console: 'readonly',
      },
    },
  },
  {
    files: ['**/*.ts'],
    rules: {
      // TS 自己负责未定义标识符；eslint 的 no-undef 在 .ts 上会误报类型/全局
      'no-undef': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
);
