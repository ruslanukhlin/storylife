import { Test, TestingModule } from '@nestjs/testing';
import { FileService, FilesResourceEnum } from 'src/file/file.service';
import { ChatController } from './chat.controller';
import { ChatResolver } from './chat.resolver';
import { ChatService } from './chat.service';

// The pubsub module opens a Redis connection as soon as it is imported,
// and ChatResolver pulls it in transitively.
jest.mock('src/pubsub/pubsub.module', () => ({ PUB_SUB: 'PUB_SUB' }));

describe('ChatController', () => {
    let controller: ChatController;
    let chatService: { createMessage: jest.Mock };
    let chatResolver: { messagePublishApi: jest.Mock };
    let fileService: { saveFiles: jest.Mock };

    beforeEach(async () => {
        chatService = { createMessage: jest.fn() };
        chatResolver = { messagePublishApi: jest.fn() };
        fileService = { saveFiles: jest.fn() };

        const module: TestingModule = await Test.createTestingModule({
            controllers: [ChatController],
            providers: [
                { provide: ChatService, useValue: chatService },
                { provide: ChatResolver, useValue: chatResolver },
                { provide: FileService, useValue: fileService },
            ],
        }).compile();

        controller = module.get<ChatController>(ChatController);
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    describe('createMessage', () => {
        it('saves the attachments and publishes the created message', async () => {
            const files = [{ originalname: 'a.png' }] as Array<Express.Multer.File>;
            const fileNames = [{ basicName: 'a.png', generateName: 'uuid.png' }];
            const message = { id: 'msg-1' };
            const notification = { id: 'notif-1' };
            fileService.saveFiles.mockReturnValue(fileNames);
            chatService.createMessage.mockResolvedValue({ message, notification });
            const chatBody = { txt: 'hi', roomId: 'room-1', userId: 'user-2' } as any;

            await controller.createMessage({ user: { id: 'user-1' } }, chatBody, files);

            expect(fileService.saveFiles).toHaveBeenCalledWith(
                files,
                FilesResourceEnum.MESSAGES_FILE,
            );
            expect(chatService.createMessage).toHaveBeenCalledWith('user-1', chatBody, fileNames);
            expect(chatResolver.messagePublishApi).toHaveBeenCalledWith(
                message,
                notification,
                'room-1',
                'user-2',
            );
        });
    });
});
