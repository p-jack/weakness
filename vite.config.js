import { defineConfig } from 'vite'

export default defineConfig({
  test: {
    environment: "node",
    poolOptions: {
      forks: {
        execArgv: ['--expose-gc'],
      },
    },
  },
})