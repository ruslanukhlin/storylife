import { Injectable } from "@nestjs/common";
import * as fs from "fs";
import { v4 } from "uuid";
import * as path from "path";

export enum FileResourceEnum {
  POST = "POST",
  AVATAR = "AVATAR",
  BG = "BG",
}

export enum FilesResourceEnum {
  MESSAGES_FILE = "MESSAGES_FILE",
  IMAGES_GALLERY = "IMAGES_GALLERY",
}

export type FilesNameMessages = Array<{
  basicName: string;
  generateName: string;
}>;

type FilesName = FilesNameMessages | string[];

@Injectable()
export class FileService {
  private write(
    type: FileResourceEnum | FilesResourceEnum,
    fileExpansion: string,
    content: string | Buffer,
    options?: fs.WriteFileOptions,
  ) {
    const fileName = v4() + "." + fileExpansion;
    const filePath = path.resolve(
      __dirname,
      "..",
      "..",
      "public",
      "img",
      type.toLowerCase(),
    );

    if (!fs.existsSync(filePath)) {
      fs.mkdirSync(filePath, { recursive: true });
    }

    fs.writeFileSync(path.resolve(filePath, fileName), content, options);

    return fileName;
  }

  saveFile(img: string, type: FileResourceEnum) {
    const fileExpansion = img.substring(img.indexOf("/") + 1, img.indexOf(";"));
    const imageFormatBase64 = img.split(",", 2)[1];

    return this.write(type, fileExpansion, imageFormatBase64, {
      encoding: "base64",
    });
  }

  saveFiles(
    files: Array<Express.Multer.File>,
    type: FilesResourceEnum,
  ): FilesName {
    const fileNames: FilesName = [];
    files.forEach((file) => {
      const fileName = this.write(
        type,
        file.originalname.split(".").pop(),
        file.buffer,
      );

      if (type === FilesResourceEnum.MESSAGES_FILE)
        (fileNames as FilesNameMessages).push({
          basicName: file.originalname,
          generateName: fileName,
        });
      else (fileNames as string[]).push(fileName);
    });
    return fileNames;
  }
}
