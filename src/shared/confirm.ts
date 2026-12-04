import { Alert, Platform } from "react-native";
export function confirmAction(
  title: string,
  message: string,
  onConfirm: () => void,
  destructive = false,
): void {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Voltar", style: "cancel" },
    {
      text: "Confirmar",
      style: destructive ? "destructive" : "default",
      onPress: onConfirm,
    },
  ]);
}
