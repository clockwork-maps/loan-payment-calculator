import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/**
 * `src/...` imports resolve through the tsconfig paths alias; the regex keeps
 * it from matching unrelated bare specifiers. Vitest reads this same config.
 */
export default defineConfig({
    resolve: {
        alias: [
            {
                find: /^src\//,
                replacement: `${fileURLToPath(new URL('./src', import.meta.url))}/`,
            },
        ],
    },
})
