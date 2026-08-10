import { RedisPubSub } from "graphql-redis-subscriptions";

const channel = (event: string, id: string) => event + id;

export const publishEvent = (
  pubSub: RedisPubSub,
  event: string,
  id: string,
  payload: Record<string, unknown>,
) => pubSub.publish(channel(event, id), payload);

export const subscribeToEvent = (
  pubSub: RedisPubSub,
  event: string,
  id: string,
) => pubSub.asyncIterator(channel(event, id));
