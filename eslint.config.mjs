import { createRequire } from 'module'

const require = createRequire(import.meta.url)

/**
 * ESLint flat config。
 *
 * eslint-config-next 16 已原生导出扁平配置数组（含 React / hooks / a11y /
 * import / core-web-vitals 规则），直接展开使用，无需 FlatCompat 桥接。
 */
const nextConfig = require('eslint-config-next/core-web-vitals')

const eslintConfig = [
  ...nextConfig,
  {
    // react-hooks v7 的 set-state-in-effect 会误报合法的 localStorage/SSR 水合模式
    // （在 useEffect 中读取本地存储后 setState 以避免 hydration mismatch）。
    // 降为 warning：保留提示但不阻断 lint。
    rules: {
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  {
    ignores: ['.next/**', 'node_modules/**', 'coverage/**'],
  },
]

export default eslintConfig
