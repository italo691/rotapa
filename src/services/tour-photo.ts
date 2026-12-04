import * as ImagePicker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { Platform } from "react-native";
import { coverPhotoSchema, MAX_PHOTO_BASE64 } from "@/domain/photo";
export async function chooseTourPhoto(source: "camera" | "library"): Promise<string | null> {
  if (source === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error("Permita o acesso à câmera nas configurações do aparelho ou escolha uma foto da galeria.");
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], allowsEditing: Platform.OS !== "web", aspect: [4, 3], quality: 1, exif: false };
  const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset?.uri || asset.width < 1 || asset.height < 1) throw new Error("Não foi possível abrir esta foto. Escolha outra imagem.");
  for (const width of [960, 720, 480]) {
    const image = await manipulateAsync(asset.uri, [{ resize: { width: Math.min(asset.width, width) } }], { compress: 0.65, format: SaveFormat.JPEG, base64: true });
    if (image.base64 && image.base64.length <= MAX_PHOTO_BASE64) return coverPhotoSchema.parse(`data:image/jpeg;base64,${image.base64}`);
  }
  throw new Error("Esta foto ainda ficou grande após a compressão. Escolha uma imagem mais simples ou recorte uma área menor.");
}
