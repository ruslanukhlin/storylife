import { BackPort } from "../config";

export const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export const filesToFormData = (
  files: FileList | File[],
  data = new FormData(),
) => {
  Array.from(files).forEach((file) => data.append("files", file));
  return data;
};

export const uploadFormData = (path: string, data: FormData) =>
  fetch(BackPort + path, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + localStorage.getItem("auth_token"),
      ContentType: "application/json",
    },
    body: data,
  });
