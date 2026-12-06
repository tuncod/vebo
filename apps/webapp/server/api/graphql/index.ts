import { createYoga } from 'graphql-yoga'
import { toWebRequest } from 'h3'
import { schema } from '../../graphql/schema'

const yoga = createYoga({
  schema,
  graphqlEndpoint: '/api/graphql'
})

export default defineEventHandler((event) => {
  return yoga.fetch(toWebRequest(event))
})