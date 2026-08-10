import { Test, TestingModule } from '@nestjs/testing';
import { FileService, FilesResourceEnum } from 'src/file/file.service';
import { UserController } from './user.controller';
import { UserResolver } from './user.resolver';
import { UserService } from './user.service';

// The pubsub module opens a Redis connection as soon as it is imported,
// and UserResolver pulls it in transitively.
jest.mock('src/pubsub/pubsub.module', () => ({ PUB_SUB: 'PUB_SUB' }));

describe('UserController', () => {
    let controller: UserController;
    let fileService: { saveFiles: jest.Mock };
    let userService: { addGallery: jest.Mock };
    let userResolver: { startSubsctibeGallery: jest.Mock };

    beforeEach(async () => {
        fileService = { saveFiles: jest.fn() };
        userService = { addGallery: jest.fn() };
        userResolver = { startSubsctibeGallery: jest.fn() };

        const module: TestingModule = await Test.createTestingModule({
            controllers: [UserController],
            providers: [
                { provide: FileService, useValue: fileService },
                { provide: UserService, useValue: userService },
                { provide: UserResolver, useValue: userResolver },
            ],
        }).compile();

        controller = module.get<UserController>(UserController);
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    describe('downloadImagesGallery', () => {
        it('stores the uploaded files and publishes them to the gallery subscription', async () => {
            const files = [{ originalname: 'photo.png' }] as Array<Express.Multer.File>;
            fileService.saveFiles.mockReturnValue(['uuid.png']);

            await controller.downloadImagesGallery({ user: { id: 'user-1' } }, files);

            expect(fileService.saveFiles).toHaveBeenCalledWith(
                files,
                FilesResourceEnum.IMAGES_GALLERY,
            );
            expect(userService.addGallery).toHaveBeenCalledWith('user-1', ['uuid.png']);
            expect(userResolver.startSubsctibeGallery).toHaveBeenCalledWith('user-1', ['uuid.png']);
        });
    });
});
