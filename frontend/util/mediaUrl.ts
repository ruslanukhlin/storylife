import { BackPort } from "../config";

export enum MediaResource {
  AVATAR = "avatar",
  BG = "bg",
  POST = "post",
  GALLERY = "images_gallery",
  MESSAGE_FILE = "messages_file",
}

export const mediaUrl = (resource: MediaResource, fileName: string) =>
  BackPort + "img/" + resource + "/" + fileName;

export const avatarUrl = (fileName?: string | null) =>
  fileName ? mediaUrl(MediaResource.AVATAR, fileName) : undefined;

export const bgUrl = (fileName?: string | null) =>
  fileName ? mediaUrl(MediaResource.BG, fileName) : undefined;

export const postImageUrl = (fileName?: string | null) =>
  fileName ? mediaUrl(MediaResource.POST, fileName) : "";

export const galleryImageUrl = (fileName: string) =>
  mediaUrl(MediaResource.GALLERY, fileName);

export const messageFileUrl = (fileName: string) =>
  mediaUrl(MediaResource.MESSAGE_FILE, fileName);
