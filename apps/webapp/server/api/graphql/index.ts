import { createYoga } from 'graphql-yoga'
import { toWebRequest } from 'h3'
import { schema } from '../../graphql/schema'
import { createContext } from '../../graphql/context'

const yoga = createYoga({
  schema,
  graphqlEndpoint: '/api/graphql',
  context: async () => createContext()
})

export default defineEventHandler((event) => {
  return yoga.fetch(toWebRequest(event))
})