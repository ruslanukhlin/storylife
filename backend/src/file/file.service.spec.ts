import { Test, TestingModule } from '@nestjs/testing';
import * as fs from 'fs';
import * as path from 'path';
import { v4 } from 'uuid';
import {
    FileResourceEnum,
    FilesNameMessages,
    FileService,
    FilesResourceEnum,
} from './file.service';

jest.mock('fs');
jest.mock('uuid', () => ({ v4: jest.fn() }));

const mockedFs = fs as jest.Mocked<typeof fs>;
const mockedV4 = v4 as jest.MockedFunction<typeof v4>;

describe('FileService', () => {
    let service: FileService;

    beforeEach(async () => {
        jest.clearAllMocks();
        mockedV4.mockReturnValue('uuid' as any);
        mockedFs.existsSync.mockReturnValue(true);

        const module: TestingModule = await Test.createTestingModule({
            providers: [FileService],
        }).compile();

        service = module.get<FileService>(FileService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('saveFile', () => {
        const img = 'data:image/png;base64,QUJD';

        it('writes the decoded image under the resource directory', () => {
            const fileName = service.saveFile(img, FileResourceEnum.AVATAR);

            expect(fileName).toBe('uuid.png');
            const [writtenPath, content, options] = mockedFs.writeFileSync.mock.calls[0];
            expect(path.basename(writtenPath as string)).toBe('uuid.png');
            expect(path.dirname(writtenPath as string).endsWith(path.join('img', 'avatar'))).toBe(
                true,
            );
            expect(content).toBe('QUJD');
            expect(options).toEqual({ encoding: 'base64' });
        });

        it('creates the resource directory when it is missing', () => {
            mockedFs.existsSync.mockReturnValue(false);

            service.saveFile(img, FileResourceEnum.POST);

            expect(mockedFs.mkdirSync).toHaveBeenCalledTimes(1);
            expect(mockedFs.mkdirSync.mock.calls[0][1]).toEqual({ recursive: true });
        });

        it('does not create the directory when it already exists', () => {
            service.saveFile(img, FileResourceEnum.BG);

            expect(mockedFs.mkdirSync).not.toHaveBeenCalled();
        });
    });

    describe('saveFiles', () => {
        const makeFile = (originalname: string): Express.Multer.File =>
            ({ originalname, buffer: Buffer.from('data') } as Express.Multer.File);

        it('keeps the original names for message files', () => {
            const result = service.saveFiles(
                [makeFile('report.pdf'), makeFile('photo.jpeg')],
                FilesResourceEnum.MESSAGES_FILE,
            ) as FilesNameMessages;

            expect(result).toEqual([
                { basicName: 'report.pdf', generateName: 'uuid.pdf' },
                { basicName: 'photo.jpeg', generateName: 'uuid.jpeg' },
            ]);
            expect(mockedFs.writeFileSync).toHaveBeenCalledTimes(2);
        });

        it('returns plain generated names for gallery files', () => {
            const result = service.saveFiles(
                [makeFile('photo.png')],
                FilesResourceEnum.IMAGES_GALLERY,
            );

            expect(result).toEqual(['uuid.png']);
            const [writtenPath, content] = mockedFs.writeFileSync.mock.calls[0];
            expect(
                path.dirname(writtenPath as string).endsWith(path.join('img', 'images_gallery')),
            ).toBe(true);
            expect(content).toEqual(Buffer.from('data'));
        });

        it('returns an empty list when there are no files', () => {
            expect(service.saveFiles([], FilesResourceEnum.IMAGES_GALLERY)).toEqual([]);
            expect(mockedFs.writeFileSync).not.toHaveBeenCalled();
        });
    });
});
