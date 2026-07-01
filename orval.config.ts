import { defineConfig } from "orval"

export default defineConfig({
  slab: {
    input: {
      target: "./openapi.yaml",
    },
    output: {
      target: "./src/api/generated/endpoints",
      schemas: "./src/api/generated/models",
      client: "react-query",
      mode: "tags-split",
      httpClient: "fetch",
      baseUrl: false,
      override: {
        mutator: {
          path: "./src/lib/orval-fetch.ts",
          name: "customFetch",
        },
        query: {
          useQuery: true,
          useMutation: true,
          signal: true,
        },
      },
    },
  },
})
