import { router } from "expo-router";
import { Screen, Heading, Body, Button } from "@/shared/ui";
export default function NotFound() {
  return (
    <Screen>
      <Heading>Tela não encontrada</Heading>
      <Body>Confira o endereço ou volte ao início.</Body>
      <Button
        title="Ir para início"
        onPress={() => router.replace("/(tabs)")}
      />
    </Screen>
  );
}
