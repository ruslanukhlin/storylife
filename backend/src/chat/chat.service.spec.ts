import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChatService } from './chat.service';

describe('ChatService', () => {
    let service: ChatService;
    let prisma: {
        message: { findMany: jest.Mock; create: jest.Mock };
        chat: { create: jest.Mock };
        messageNotification: {
            findFirst: jest.Mock;
            update: jest.Mock;
            create: jest.Mock;
        };
        user: { updateMany: jest.Mock; findFirst: jest.Mock };
        $queryRaw: jest.Mock;
    };

    beforeEach(async () => {
        prisma = {
            message: { findMany: jest.fn(), create: jest.fn() },
            chat: { create: jest.fn() },
            messageNotification: {
                findFirst: jest.fn(),
                update: jest.fn(),
                create: jest.fn(),
            },
            user: { updateMany: jest.fn(), findFirst: jest.fn() },
            $queryRaw: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [ChatService, { provide: PrismaService, useValue: prisma }],
        }).compile();

        service = module.get<ChatService>(ChatService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('getMessages', () => {
        it('returns the room messages oldest first', () => {
            service.getMessages('room-1');

            expect(prisma.message.findMany).toHaveBeenCalledWith({
                where: { chat_id: 'room-1' },
                orderBy: { created_at: 'asc' },
            });
        });
    });

    describe('createRoom', () => {
        it('connects both participants', async () => {
            await service.createRoom('user-1', 'user-2');

            expect(prisma.chat.create.mock.calls[0][0].data).toEqual({
                users: { connect: [{ id: 'user-1' }, { id: 'user-2' }] },
            });
        });
    });

    describe('createMessage', () => {
        const messageInput = {
            txt: 'hi',
            roomId: 'room-1',
            userId: 'user-2',
        } as any;
        const message = { id: 'msg-1', chat_id: 'room-1' };

        beforeEach(() => {
            prisma.message.create.mockResolvedValue(message);
        });

        it('stores the message with its files', async () => {
            prisma.messageNotification.findFirst.mockResolvedValue(null);
            prisma.messageNotification.create.mockResolvedValue({ id: 'notif-1' });
            const files = [{ basicName: 'a.png', generateName: 'uuid.png' }];

            const result = await service.createMessage('user-1', messageInput, files);

            const data = prisma.message.create.mock.calls[0][0].data;
            expect(data.text).toBe('hi');
            expect(data.files).toBe(files);
            expect(data.user).toEqual({ connect: { id: 'user-1' } });
            expect(data.chat).toEqual({ connect: { id: 'room-1' } });
            expect(result.message).toBe(message);
        });

        it('creates a notification for the recipient when none exists', async () => {
            prisma.messageNotification.findFirst.mockResolvedValue(null);
            const notification = { id: 'notif-1' };
            prisma.messageNotification.create.mockResolvedValue(notification);

            const result = await service.createMessage('user-1', messageInput);

            expect(prisma.messageNotification.create.mock.calls[0][0].data).toEqual({
                messages_id: ['msg-1'],
                user: { connect: { id: 'user-2' } },
                chat: { connect: { id: 'room-1' } },
            });
            expect(prisma.messageNotification.update).not.toHaveBeenCalled();
            expect(result.notification).toBe(notification);
        });

        it('appends the message to an existing notification', async () => {
            prisma.messageNotification.findFirst.mockResolvedValue({
                id: 'notif-1',
                messages_id: ['msg-0'],
            });
            const updated = { id: 'notif-1', messages_id: ['msg-0', 'msg-1'] };
            prisma.messageNotification.update.mockResolvedValue(updated);

            const result = await service.createMessage('user-1', messageInput);

            expect(prisma.messageNotification.update.mock.calls[0][0]).toMatchObject({
                where: { id: 'notif-1' },
                data: { messages_id: ['msg-0', 'msg-1'] },
            });
            expect(prisma.messageNotification.create).not.toHaveBeenCalled();
            expect(result.notification).toBe(updated);
        });
    });

    describe('deleteNotification', () => {
        it('removes the message id from the notification', async () => {
            await service.deleteNotification({ messageId: 'msg-1' } as any);

            const [, ...params] = prisma.$queryRaw.mock.calls[0];
            expect(params).toEqual(['msg-1']);
        });
    });

    describe('changeStatusCalledUser', () => {
        it('updates both participants at once', async () => {
            await service.changeStatusCalledUser('user-1', 'user-2', true);

            expect(prisma.user.updateMany).toHaveBeenCalledWith({
                where: { OR: [{ id: 'user-1' }, { id: 'user-2' }] },
                data: { on_call: true },
            });
        });
    });

    describe('checkIsCalledUser', () => {
        it('returns the on_call flag of the user', async () => {
            prisma.user.findFirst.mockResolvedValue({ id: 'user-1', on_call: true });

            await expect(service.checkIsCalledUser('user-1')).resolves.toBe(true);
            expect(prisma.user.findFirst).toHaveBeenCalledWith({
                where: { id: 'user-1' },
            });
        });
    });
});
