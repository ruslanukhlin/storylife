import { Test, TestingModule } from '@nestjs/testing';
import { FileResourceEnum, FileService } from 'src/file/file.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { PostService } from './post.service';

describe('PostService', () => {
    let service: PostService;
    let prisma: {
        post: {
            create: jest.Mock;
            findMany: jest.Mock;
            findFirst: jest.Mock;
            delete: jest.Mock;
            update: jest.Mock;
        };
        like: { create: jest.Mock };
        comment: { create: jest.Mock };
    };
    let fileService: { saveFile: jest.Mock };

    const currentUser = { id: 'user-1', phone: '79000000000' };

    beforeEach(async () => {
        prisma = {
            post: {
                create: jest.fn(),
                findMany: jest.fn(),
                findFirst: jest.fn(),
                delete: jest.fn(),
                update: jest.fn(),
            },
            like: { create: jest.fn() },
            comment: { create: jest.fn() },
        };
        fileService = { saveFile: jest.fn() };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PostService,
                { provide: PrismaService, useValue: prisma },
                { provide: FileService, useValue: fileService },
            ],
        }).compile();

        service = module.get<PostService>(PostService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createPost', () => {
        it('saves the image and connects the post to its author', async () => {
            fileService.saveFile.mockReturnValue('post.png');

            await service.createPost(currentUser, {
                txt: 'hello',
                img: 'base64',
            } as any);

            expect(fileService.saveFile).toHaveBeenCalledWith('base64', FileResourceEnum.POST);
            const data = prisma.post.create.mock.calls[0][0].data;
            expect(data.img).toBe('post.png');
            expect(data.user).toEqual({ connect: { id: 'user-1' } });
        });

        it('stores no image when none is provided', async () => {
            await service.createPost(currentUser, { txt: 'hello', img: null } as any);

            expect(fileService.saveFile).not.toHaveBeenCalled();
            expect(prisma.post.create.mock.calls[0][0].data.img).toBeNull();
        });
    });

    describe('getPosts', () => {
        it('sorts by like count', () => {
            service.getPosts('like', 2);

            const args = prisma.post.findMany.mock.calls[0][0];
            expect(args.skip).toBe(18);
            expect(args.take).toBe(9);
            expect(args.orderBy).toEqual({ likes: { _count: 'desc' } });
        });

        it('sorts by creation time', () => {
            service.getPosts('time', 1);

            const args = prisma.post.findMany.mock.calls[0][0];
            expect(args.skip).toBe(9);
            expect(args.orderBy).toEqual({ created_at: 'desc' });
        });
    });

    describe('getUserPosts', () => {
        it('filters by the author', () => {
            service.getUserPosts('user-1');

            expect(prisma.post.findMany.mock.calls[0][0].where).toEqual({
                user_id: 'user-1',
            });
        });
    });

    describe('getPost', () => {
        it('looks the post up by id', () => {
            service.getPost('post-1');

            expect(prisma.post.findFirst.mock.calls[0][0].where).toEqual({
                id: 'post-1',
            });
        });
    });

    describe('addLike', () => {
        it('connects the like to the post and the user', async () => {
            await service.addLike('user-1', 'post-1');

            expect(prisma.like.create.mock.calls[0][0].data).toEqual({
                post: { connect: { id: 'post-1' } },
                user: { connect: { id: 'user-1' } },
            });
        });
    });

    describe('addComment', () => {
        it('connects the comment to the post and the user', async () => {
            await service.addComment('user-1', {
                txt: 'nice',
                postId: 'post-1',
            } as any);

            expect(prisma.comment.create.mock.calls[0][0].data).toEqual({
                txt: 'nice',
                post: { connect: { id: 'post-1' } },
                user: { connect: { id: 'user-1' } },
            });
        });
    });

    describe('deletePost', () => {
        it('deletes by id', async () => {
            await service.deletePost('post-1');

            expect(prisma.post.delete).toHaveBeenCalledWith({
                where: { id: 'post-1' },
            });
        });
    });

    describe('editPost', () => {
        it('keeps the current photo when changePhoto is false', async () => {
            await service.editPost('post-1', {
                txt: 'updated',
                img: 'base64',
                changePhoto: false,
            } as any);

            expect(fileService.saveFile).not.toHaveBeenCalled();
            expect(prisma.post.update).toHaveBeenCalledWith({
                where: { id: 'post-1' },
                data: { txt: 'updated' },
            });
        });

        it('saves a new photo when changePhoto is true', async () => {
            fileService.saveFile.mockReturnValue('new.png');

            await service.editPost('post-1', {
                txt: 'updated',
                img: 'base64',
                changePhoto: true,
            } as any);

            expect(fileService.saveFile).toHaveBeenCalledWith('base64', FileResourceEnum.POST);
            expect(prisma.post.update).toHaveBeenCalledWith({
                where: { id: 'post-1' },
                data: { txt: 'updated', img: 'new.png' },
            });
        });

        it('clears the photo when changePhoto is true without an image', async () => {
            await service.editPost('post-1', {
                txt: 'updated',
                img: null,
                changePhoto: true,
            } as any);

            expect(prisma.post.update.mock.calls[0][0].data.img).toBeNull();
        });
    });
});
