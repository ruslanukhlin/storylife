export const POST_WITH_RELATIONS_INCLUDE = {
  user: true,
  likes: {
    include: {
      user: true,
    },
  },
  comments: {
    include: {
      user: true,
    },
  },
};
