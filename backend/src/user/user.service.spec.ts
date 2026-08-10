import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { FileResourceEnum, FileService } from 'src/file/file.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { UserService } from './user.service';

describe('UserService', () => {
    let service: UserService;
    let prisma: {
        user: {
            create: jest.Mock;
            findFirst: jest.Mock;
            update: jest.Mock;
        };
        $queryRaw: jest.Mock;
    };
    let fileService: { saveFile: jest.Mock };

    beforeEach(async () => {
        prisma = {
            user: {
                create: jest.fn(),
                findFirst: jest.fn(),
                update: jest.fn(),
            },
            $queryRaw: jest.fn(),
        };
        fileService = { saveFile: jest.fn() };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                UserService,
                { provide: PrismaService, useValue: prisma },
                { provide: FileService, useValue: fileService },
            ],
        }).compile();

        service = module.get<UserService>(UserService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createUser', () => {
        it('hashes the password before saving and reports success', async () => {
            const registerInput = { phone: '79000000000', password: 'secret' } as any;

            const result = await service.createUser(registerInput);

            expect(result).toEqual({ success: true });
            expect(prisma.user.create).toHaveBeenCalledTimes(1);
            const savedData = prisma.user.create.mock.calls[0][0].data;
            expect(savedData.password).not.toBe('secret');
            expect(bcrypt.compareSync('secret', savedData.password)).toBe(true);
        });

        it('reports failure when prisma throws', async () => {
            prisma.user.create.mockRejectedValue(new Error('duplicate'));

            const result = await service.createUser({
                phone: '79000000000',
                password: 'secret',
            } as any);

            expect(result).toEqual({ success: false });
        });
    });

    describe('findOneField', () => {
        it('searches by the given property', async () => {
            const user = { id: '1' };
            prisma.user.findFirst.mockResolvedValue(user);

            await expect(service.findOneField('79000000000', 'phone')).resolves.toBe(user);
            expect(prisma.user.findFirst).toHaveBeenCalledWith({
                where: { phone: '79000000000' },
            });
        });
    });

    describe('findId', () => {
        it('loads the user with chats and notifications', async () => {
            const user = { id: '1' };
            prisma.user.findFirst.mockResolvedValue(user);

            await expect(service.findId('1')).resolves.toBe(user);
            const args = prisma.user.findFirst.mock.calls[0][0];
            expect(args.where).toEqual({ id: '1' });
            expect(args.include.message_notifications.include.chat).toBe(true);
            expect(args.include.chats.include.users.where).toEqual({
                NOT: { id: '1' },
            });
        });
    });

    describe('getUsers', () => {
        it('queries without a search filter', async () => {
            const users = [{ id: '2' }];
            prisma.$queryRaw.mockResolvedValue(users);

            await expect(service.getUsers('1', null, 2)).resolves.toBe(users);
            const [, ...params] = prisma.$queryRaw.mock.calls[0];
            expect(params).toEqual(['1', 20]);
        });

        it('appends a wildcard to the search term', async () => {
            prisma.$queryRaw.mockResolvedValue([]);

            await service.getUsers('1', 'iva', 0);

            const [, ...params] = prisma.$queryRaw.mock.calls[0];
            expect(params[0]).toBe('1');
            expect(params).toContain('iva%');
            expect(params[params.length - 1]).toBe(0);
        });
    });

    describe('setAvatar', () => {
        it('saves the file and stores its name', async () => {
            fileService.saveFile.mockReturnValue('avatar.png');

            await expect(service.setAvatar('1', 'base64')).resolves.toBe('avatar.png');
            expect(fileService.saveFile).toHaveBeenCalledWith('base64', FileResourceEnum.AVATAR);
            expect(prisma.user.update).toHaveBeenCalledWith({
                where: { id: '1' },
                data: { img: 'avatar.png' },
            });
        });
    });

    describe('setBg', () => {
        it('saves the file and stores its name', async () => {
            fileService.saveFile.mockReturnValue('bg.png');

            await expect(service.setBg('1', 'base64')).resolves.toBe('bg.png');
            expect(fileService.saveFile).toHaveBeenCalledWith('base64', FileResourceEnum.BG);
            expect(prisma.user.update).toHaveBeenCalledWith({
                where: { id: '1' },
                data: { bg: 'bg.png' },
            });
        });
    });

    describe('updateOnlineStatus', () => {
        it('updates the online flag', async () => {
            const updated = { id: '1', is_onlite: true };
            prisma.user.update.mockResolvedValue(updated);

            await expect(service.updateOnlineStatus('1', true)).resolves.toBe(updated);
            expect(prisma.user.update).toHaveBeenCalledWith({
                where: { id: '1' },
                data: { is_onlite: true },
            });
        });
    });

    describe('editUser', () => {
        it('converts the birthday to a Date', async () => {
            await service.editUser('1', {
                name: 'Ivan',
                birthday: '1990-05-01',
            } as any);

            expect(prisma.user.update).toHaveBeenCalledWith({
                where: { id: '1' },
                data: { name: 'Ivan', birthday: new Date('1990-05-01') },
            });
        });

        it('keeps the birthday empty when it is not provided', async () => {
            await service.editUser('1', { name: 'Ivan', birthday: null } as any);

            expect(prisma.user.update.mock.calls[0][0].data.birthday).toBeNull();
        });
    });

    describe('addGallery', () => {
        it('pushes the file names into the gallery', async () => {
            await service.addGallery('1', ['a.png', 'b.png']);

            expect(prisma.user.update).toHaveBeenCalledWith({
                where: { id: '1' },
                data: { gallery: { push: ['a.png', 'b.png'] } },
            });
        });
    });

    describe('deleteGallery', () => {
        it('removes the file name from the gallery', async () => {
            await service.deleteGallery('1', 'a.png');

            const [, ...params] = prisma.$queryRaw.mock.calls[0];
            expect(params).toEqual(['a.png', '1']);
        });
    });
});
