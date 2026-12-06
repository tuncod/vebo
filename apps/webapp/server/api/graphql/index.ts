import { createSchema, createYoga } from 'graphql-yoga'
import { toWebRequest } from 'h3'

const schema = createSchema({
  typeDefs: /* GraphQL */ `
    type Query {
      hello: String!
    }
  `,
  resolvers: {
    Query: {
      hello: () => 'Hello from VEBO!'
    }
  }
})

const yoga = createYoga({
  schema,
  graphqlEndpoint: '/api/graphql'
})

export default defineEventHandler((event) => {
  return yoga.fetch(toWebRequest(event))
})
