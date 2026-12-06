import { createSchema } from 'graphql-yoga'
import { queryResolvers } from './resolvers/query'

export const schema = createSchema({
  typeDefs: /* GraphQL */ `
    type Query {
      hello: String!
    }
  `,

  resolvers: {
    Query: queryResolvers
  }
})