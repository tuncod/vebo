import { createSchema } from 'graphql-yoga'
import { queryResolvers } from './resolvers/query'

export const schema = createSchema({
  typeDefs: /* GraphQL */ `
    type Movie {
      id: Int!
      title: String
      overview: String
      poster_path: String
      release_date: String
    }

    type Query {
      hello: String!
      trendingMovies: [Movie!]!
    }
  `,

  resolvers: {
    Query: queryResolvers
  }
})