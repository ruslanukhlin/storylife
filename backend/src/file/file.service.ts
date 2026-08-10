import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import { v4 } from 'uuid';
import * as path from 'path';

export enum FileResourceEnum {
    POST = 'POST',
    AVATAR = 'AVATAR',
    BG = 'BG',
}

export enum FilesResourceEnum {
    MESSAGES_FILE = 'MESSAGES_FILE',
    IMAGES_GALLERY = 'IMAGES_GALLERY',
}

export type FilesNameMessages = Array<{ basicName: string; generateName: string }>;

type FilesName = FilesNameMessages | string[];

const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'];
const DEFAULT_EXTENSION = 'bin';

function normalizeExtension(rawExtension: string, allowed?: string[]) {
    const extension = (rawExtension ?? '').toLowerCase();

    if (!/^[a-z0-9]{1,10}$/.test(extension)) return DEFAULT_EXTENSION;
    if (allowed && !allowed.includes(extension)) return DEFAULT_EXTENSION;

    return extension;
}

@Injectable()
export class FileService {
    saveFile(img: string, type: FileResourceEnum) {
        const fileExpansion = normalizeExtension(
            img.substring(img.indexOf('/') + 1, img.indexOf(';')),
            ALLOWED_IMAGE_EXTENSIONS,
        );

        const fileName = v4() + '.' + fileExpansion;
        const filePath = path.resolve(__dirname, '..', '..', 'public', 'img', type.toLowerCase());

        if (!fs.existsSync(filePath)) {
            fs.mkdirSync(filePath, { recursive: true });
        }

        const imageFormatBase64 = img.split(',', 2)[1];

        fs.writeFileSync(path.resolve(filePath, fileName), imageFormatBase64, {
            encoding: 'base64',
        });

        return fileName;
    }

    saveFiles(files: Array<Express.Multer.File>, type: FilesResourceEnum): FilesName {
        const fileNames: FilesName = [];
        (files ?? []).forEach((file) => {
            const fileExpansion = normalizeExtension(file.originalname.split('.').pop());

            const fileName = v4() + '.' + fileExpansion;

            const filePath = path.resolve(
                __dirname,
                '..',
                '..',
                'public',
                'img',
                type.toLowerCase(),
            );

            if (!fs.existsSync(filePath)) {
                fs.mkdirSync(filePath, { recursive: true });
            }

            fs.writeFileSync(path.resolve(filePath, fileName), file.buffer);
            if (type === FilesResourceEnum.MESSAGES_FILE)
                (fileNames as FilesNameMessages).push({
                    basicName: path.basename(file.originalname),
                    generateName: fileName,
                });
            else (fileNames as string[]).push(fileName);
        });
        return fileNames;
    }
}
