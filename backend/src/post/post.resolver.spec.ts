import { Test, TestingModule } from '@nestjs/testing';
import { PostResolver } from './post.resolver';
import { PostService } from './post.service';

// The pubsub module opens a Redis connection as soon as it is imported.
jest.mock('src/pubsub/pubsub.module', () => ({ PUB_SUB: 'PUB_SUB' }));

describe('PostResolver', () => {
    let resolver: PostResolver;
    let postService: {
        getUserPosts: jest.Mock;
        getPosts: jest.Mock;
        getPost: jest.Mock;
        createPost: jest.Mock;
        addLike: jest.Mock;
        addComment: jest.Mock;
        deletePost: jest.Mock;
        editPost: jest.Mock;
    };
    let pubSub: { publish: jest.Mock; asyncIterator: jest.Mock };

    const currentUser = { id: 'user-1', phone: '79000000000' };

    beforeEach(async () => {
        postService = {
            getUserPosts: jest.fn(),
            getPosts: jest.fn(),
            getPost: jest.fn(),
            createPost: jest.fn(),
            addLike: jest.fn(),
            addComment: jest.fn(),
            deletePost: jest.fn(),
            editPost: jest.fn(),
        };
        pubSub = { publish: jest.fn(), asyncIterator: jest.fn() };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PostResolver,
                { provide: PostService, useValue: postService },
                { provide: 'PUB_SUB', useValue: pubSub },
            ],
        }).compile();

        resolver = module.get<PostResolver>(PostResolver);
    });

    it('should be defined', () => {
        expect(resolver).toBeDefined();
    });

    describe('queries', () => {
        it('delegates getUserPosts to the service', () => {
            const posts = [{ id: 'post-1' }];
            postService.getUserPosts.mockReturnValue(posts);

            expect(resolver.getUserPosts('user-1')).toBe(posts);
            expect(postService.getUserPosts).toHaveBeenCalledWith('user-1');
        });

        it('delegates getPosts to the service', () => {
            resolver.getPosts('like', 3);

            expect(postService.getPosts).toHaveBeenCalledWith('like', 3);
        });

        it('delegates getPost to the service', () => {
            resolver.getPost('post-1');

            expect(postService.getPost).toHaveBeenCalledWith('post-1');
        });
    });

    describe('createPost', () => {
        it('publishes the new post to the author channel', async () => {
            const post = { id: 'post-1' };
            postService.createPost.mockResolvedValue(post);
            const input = { txt: 'hello' } as any;

            await expect(resolver.createPost(currentUser, input)).resolves.toBe('success');
            expect(postService.createPost).toHaveBeenCalledWith(currentUser, input);
            expect(pubSub.publish).toHaveBeenCalledWith('NEW_POSTuser-1', {
                newPost: post,
            });
        });
    });

    describe('addLike', () => {
        it('publishes the like to the post channel', async () => {
            const like = { id: 'like-1' };
            postService.addLike.mockResolvedValue(like);

            await expect(resolver.addLike(currentUser, 'post-1')).resolves.toBe('success');
            expect(postService.addLike).toHaveBeenCalledWith('user-1', 'post-1');
            expect(pubSub.publish).toHaveBeenCalledWith('ADD_LIKEpost-1', {
                newLike: like,
            });
        });
    });

    describe('addComment', () => {
        it('publishes the comment to the post channel', async () => {
            const comment = { id: 'comment-1' };
            postService.addComment.mockResolvedValue(comment);
            const input = { txt: 'nice', postId: 'post-1' } as any;

            await expect(resolver.addComment(currentUser, input)).resolves.toBe('success');
            expect(postService.addComment).toHaveBeenCalledWith('user-1', input);
            expect(pubSub.publish).toHaveBeenCalledWith('ADD_COMMENTpost-1', {
                newComment: comment,
            });
        });
    });

    describe('deletePost', () => {
        it('publishes the deletion to the post channel', async () => {
            await expect(resolver.deletePost('post-1')).resolves.toBe('success');
            expect(postService.deletePost).toHaveBeenCalledWith('post-1');
            expect(pubSub.publish).toHaveBeenCalledWith('DELETE_POSTpost-1', {
                newDeletePost: 'success',
            });
        });
    });

    describe('editPost', () => {
        it('publishes the updated post to the post channel', async () => {
            const updated = { id: 'post-1', txt: 'updated' };
            postService.editPost.mockResolvedValue(updated);
            const input = { txt: 'updated' } as any;

            await resolver.editPost('post-1', input);

            expect(postService.editPost).toHaveBeenCalledWith('post-1', input);
            expect(pubSub.publish).toHaveBeenCalledWith('EDIT_POSTpost-1', {
                newEditPost: updated,
            });
        });
    });

    describe('subscriptions', () => {
        it.each([
            ['newPost', 'NEW_POSTuser-1', 'user-1'],
            ['newLike', 'ADD_LIKEpost-1', 'post-1'],
            ['newComment', 'ADD_COMMENTpost-1', 'post-1'],
            ['newDeletePost', 'DELETE_POSTpost-1', 'post-1'],
            ['newEditPost', 'EDIT_POSTpost-1', 'post-1'],
        ])('%s listens on the %s channel', (method, channel, id) => {
            const iterator = {};
            pubSub.asyncIterator.mockReturnValue(iterator);

            expect(resolver[method](id)).toBe(iterator);
            expect(pubSub.asyncIterator).toHaveBeenCalledWith(channel);
        });
    });
});
