export function createContext() {
  return {
    // We'll add dependencies here.
  }
}

export type GraphQLContext = ReturnType<
  typeof createContext
>