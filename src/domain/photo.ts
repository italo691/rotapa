import { z } from "zod";
export const MAX_PHOTO_BASE64 = 180_000;
export const coverPhotoSchema = z.string().max(MAX_PHOTO_BASE64 + 23).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/, "Foto inválida. Selecione novamente uma imagem JPEG pela galeria ou câmera.");
