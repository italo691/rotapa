import { useState } from "react";
import { Image } from "react-native";
export function TourCover({ uri, name, height = 170, width = "100%" }: { uri?: string | undefined; name: string; height?: number; width?: number | `${number}%` }) {
  const [failed, setFailed] = useState<string | null>(null);
  const custom = !!uri && failed !== uri;
  return <Image source={custom ? { uri } : require("../../assets/illustrations/trail.png")} style={{ width, height, borderRadius: 14 }} resizeMode="cover" accessibilityLabel={custom ? `Foto de ${name}` : `Ilustração de passeio: ${name}`} onError={() => setFailed(uri ?? null)} />;
}
