import { createSchema } from 'graphql-yoga'
import { queryResolvers } from './resolvers/query'

export const schema = createSchema({
  typeDefs: /* GraphQL */ `
    enum TimeWindow {
      day
      week
    }

    type Movie {
      id: Int!
      title: String
      overview: String
      poster_path: String
      release_date: String
    }

    type Query {
      hello: String!
      trendingMovies(time_window: TimeWindow = week): [Movie!]!
    }
  `,

  resolvers: {
    Query: queryResolvers
  }
})