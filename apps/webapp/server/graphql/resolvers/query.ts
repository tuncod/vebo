import type { GraphQLContext } from '../context'

export const queryResolvers = {
  hello: () => 'Hello from VEBO!',

  trendingMovies: async (
    _: unknown,
    args: { time_window: 'day' | 'week' },
    ctx: GraphQLContext
  ) => {
    const response = await ctx.tmdb.trending.movies({
      time_window: args.time_window
    })

    return response.results
  }
}