import type { GraphQLContext } from '../context'

export const queryResolvers = {
  hello: () => 'Hello from VEBO!',

  trendingMovies: async (
    _: unknown,
    __: unknown,
    ctx: GraphQLContext
  ) => {
    const response = await ctx.tmdb.trending.movies({
      time_window: 'week'
    })

    return response.results
  }
}