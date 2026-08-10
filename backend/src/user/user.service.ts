import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { EditUserInput, RegisterInput } from 'src/types/graphql';
import * as bcrypt from 'bcrypt';
import { User } from '@prisma/client';
import { FileResourceEnum, FileService } from 'src/file/file.service';

const USER_PUBLIC_SELECT = {
    id: true,
    login: true,
    name: true,
    surname: true,
    patronymic: true,
    about_me: true,
    email: true,
    place_work: true,
    birthday: true,
    phone: true,
    created_at: true,
    bg: true,
    img: true,
    is_onlite: true,
    on_call: true,
    gallery: true,
} as const;

@Injectable()
export class UserService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly fileService: FileService,
    ) {}

    async createUser(registerInput: RegisterInput) {
        try {
            registerInput.password = bcrypt.hashSync(registerInput.password, 6);
            await this.prisma.user.create({
                data: registerInput,
            });
            return { success: true };
        } catch {
            return { success: false };
        }
    }

    async findOneField(value: string, property: keyof User) {
        return await this.prisma.user.findFirst({
            where: { [property]: value },
        });
    }

    async findId(id: string) {
        return await this.prisma.user.findFirst({
            where: { id },
            select: {
                ...USER_PUBLIC_SELECT,
                message_notifications: {
                    include: {
                        chat: true,
                    },
                },
                chats: {
                    include: {
                        users: {
                            where: {
                                NOT: {
                                    id,
                                },
                            },
                        },
                    },
                },
            },
        });
    }

    async getUsers(id: string, search: string | null, paginIter: number) {
        if (!search)
            return await this.prisma
                .$queryRaw`SELECT id, login, name, surname, patronymic, about_me, email, place_work, birthday, phone, created_at, bg, img, is_onlite, on_call, gallery FROM public."User" WHERE id != ${id} OFFSET ${
                paginIter * 10
            } LIMIT 10`;
        else {
            search += '%';
            return await this.prisma
                .$queryRaw`SELECT id, login, name, surname, patronymic, about_me, email, place_work, birthday, phone, created_at, bg, img, is_onlite, on_call, gallery
                FROM public."User" WHERE id != ${id} AND 
                (login LIKE ${search} OR name Like ${search} 
                OR surname LIKE ${search} OR patronymic 
                LIKE ${search} OR phone LIKE ${search}) OFFSET ${paginIter * 10} LIMIT 10`;
        }
    }

    async setAvatar(userId: string, avatar: string) {
        const fileName = this.fileService.saveFile(avatar, FileResourceEnum.AVATAR);

        await this.prisma.user.update({
            where: {
                id: userId,
            },
            data: {
                img: fileName,
            },
        });

        return fileName;
    }

    async setBg(userId: string, avatar: string) {
        const fileName = this.fileService.saveFile(avatar, FileResourceEnum.BG);

        await this.prisma.user.update({
            where: {
                id: userId,
            },
            data: {
                bg: fileName,
            },
        });

        return fileName;
    }

    async updateOnlineStatus(userId: string, online: boolean) {
        return await this.prisma.user.update({
            where: {
                id: userId,
            },
            data: {
                is_onlite: online,
            },
        });
    }

    async editUser(id: string, editUser: EditUserInput) {
        const { birthday, ...data } = editUser;
        const date = new Date(birthday);

        return await this.prisma.user.update({
            where: {
                id,
            },
            data: {
                ...data,
                birthday: birthday && date,
            },
        });
    }

    async addGallery(userId: string, filesName: string[]) {
        await this.prisma.user.update({
            where: {
                id: userId,
            },
            data: {
                gallery: {
                    push: filesName,
                },
            },
        });
    }

    async deleteGallery(userId: string, fileName: string) {
        await this.prisma
            .$queryRaw`update "User" set gallery = array_remove(gallery, ${fileName}) WHERE id = ${userId}`;
    }
}
