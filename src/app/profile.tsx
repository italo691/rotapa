import { useState } from "react";
import { Alert, Switch, View, Text } from "react-native";
import { router } from "expo-router";
import { Pencil, Settings, LogOut } from "lucide-react-native";
import { useAppStore, errorMessage } from "@/store/useAppStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useProfileStore } from "@/store/useProfileStore";
import { Avatar } from "@/shared/ScreenHeader";
import { Body, Button, Card, Heading, Notice, Screen } from "@/shared/ui";
export default function ProfileScreen() {
  const { data, saveGuide } = useAppStore();
  const preferences = useProfileStore();
  const [busy, setBusy] = useState(false);
  const points = data.bookings
    .filter(
      (b) =>
        b.status !== "cancelled" &&
        data.vouchers.some(
          (v) => v.bookingId === b.id && v.status === "issued",
        ),
    )
    .reduce((sum, b) => sum + b.loyaltyPointsPending, 0);
  async function toggle(active: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      await saveGuide({ ...data.guide, active });
    } catch (error) {
      Alert.alert("Não foi possível salvar", errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <Avatar size={90} />
        <View style={{ flex: 1, gap: 5 }}>
          <Heading>{data.guide.name}</Heading>
          <Text style={{ fontSize: 14, lineHeight: 20, color: "#566173" }}>
            Guia de turismo Paulo Afonso – BA
          </Text>
        </View>
      </View>
      <Button
        title="Editar perfil"
        icon={Pencil}
        onPress={() => router.push("/edit-profile")}
      />
      <Card title="Disponibilidade">
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <View style={{ flex: 1 }}>
            <Body>Guia {data.guide.active ? "ativo" : "inativo"}</Body>
          </View>
          <Switch
            accessibilityLabel="Guia ativo para emitir reservas"
            value={data.guide.active}
            disabled={busy}
            onValueChange={(active) => {
              void toggle(active);
            }}
            trackColor={{ false: "#64748B", true: "#123BC5" }}
            thumbColor="white"
          />
        </View>
      </Card>
      <Card title="Dados pessoais">
        <Body>E-mail: {data.guide.email || "não informado"}</Body>
        <Body>Telefone: {data.guide.phone || "não informado"}</Body>
        <Text style={{ fontSize: 14, lineHeight: 21, color: "#334155" }}>
          Estes são dados de contato. Alterá-los não muda o e-mail ou telefone
          utilizado para entrar na conta.
        </Text>
      </Card>
      <Card title="Dados profissionais">
        <Body>
          {data.guide.specialties ||
            "Adicione suas especialidades em Editar perfil."}
        </Body>
        <Body>Cadastur: {data.guide.cadastur || "não informado"}</Body>
        <Text style={{ fontSize: 14, lineHeight: 21, color: "#334155" }}>
          Informações declaradas pelo guia, sem verificação de registro.
        </Text>
      </Card>
      <Card title="Fidelidade">
        <Heading>{points} pontos pendentes</Heading>
        <Body>
          0 pontos confirmados. A confirmação e o resgate dependem de integração
          com os parceiros.
        </Body>
        <Button
          title="Consultar reservas elegíveis"
          variant="outline"
          onPress={() => router.navigate("/(tabs)/bookings")}
        />
      </Card>
      {preferences.error ? <Notice error>{preferences.error}</Notice> : null}
      <Button
        title="Meus passeios"
        variant="outline"
        onPress={() => router.push("/tours")}
      />
      <Button
        title="Backup e restauração"
        variant="outline"
        onPress={() => router.push("/backup")}
      />
      <Button
        title="Preferências e ajuda"
        icon={Settings}
        variant="outline"
        onPress={() => router.push("/preferences")}
      />
      <Button
        title="Sair da conta"
        icon={LogOut}
        variant="danger"
        onPress={() =>
          Alert.alert(
            "Sair da conta?",
            "Reservas, perfil e rascunho permanecem neste aparelho.",
            [
              { text: "Continuar no app", style: "cancel" },
              {
                text: "Sair",
                style: "destructive",
                onPress: () => useAuthStore.getState().signOut(),
              },
            ],
          )
        }
      />
    </Screen>
  );
}
