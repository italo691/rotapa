import { normalizePhone } from "@/domain/phone";
import { notify } from "@/shared/notify";
import { useRef, useState } from "react";
import { Alert, Platform, Text } from "react-native";
import { router, usePreventRemove } from "expo-router";
import { useAppStore, errorMessage } from "@/store/useAppStore";
import { guideSchema } from "@/domain/models";
import { Body, Button, Card, Choice, Field, Notice, Screen } from "@/shared/ui";
export default function EditProfileScreen() {
  const guide = useAppStore((s) => s.data.guide);
  const saveGuide = useAppStore((s) => s.saveGuide);
  const [form, setForm] = useState(() => ({ ...guide }));
  const initial = useRef(JSON.stringify(guide));
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const dirty = JSON.stringify(form) !== initial.current;
  const [allowLeave, setAllowLeave] = useState(false);
  const disablePrevention = usePreventRemove(
    (dirty || busy) && !allowLeave,
    ({ repeat }) => {
      if (busyRef.current) return;
      const discard = () => {
        setAllowLeave(true);
        repeat();
      };
      if (Platform.OS === "web") {
        if (window.confirm("Descartar as alterações não salvas?")) discard();
      } else
        Alert.alert(
          "Descartar alterações?",
          "As mudanças ainda não foram salvas.",
          [
            { text: "Continuar editando", style: "cancel" },
            { text: "Descartar", style: "destructive", onPress: discard },
          ],
        );
    },
  );
  const back = () => {
    if (!busyRef.current)
      router.canGoBack() ? router.back() : router.replace("/profile");
  };
  async function save() {
    if (busyRef.current) return;
    let phone = "";
    try { phone = form.phone?.trim() ? normalizePhone(form.phone) : ""; }
    catch (e) { notify("Confira o telefone", errorMessage(e)); return; }
    const result = guideSchema.safeParse({ ...form, phone, email: form.email?.trim().toLowerCase() ?? "" });
    if (!result.success) {
      notify(
        "Confira os dados",
        !form.name.trim() ? "Informe o nome do guia." : result.error.issues.some(issue => issue.path.includes("email")) ? "Informe um e-mail de contato válido ou deixe o campo vazio." : "Respeite os limites de tamanho dos campos do perfil.",
      );
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      await saveGuide(result.data);
      initial.current = JSON.stringify(result.data);
      setAllowLeave(true);
      disablePrevention();
      notify(
        "Perfil salvo",
        "Seus dados foram atualizados neste aparelho.",
      );
      if (router.canGoBack()) router.back();
      else router.replace("/profile");
    } catch (error) {
      notify("Não foi possível salvar", errorMessage(error));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Notice>
        Suas reservas anteriores mantêm os dados originais. O perfil é salvo
        somente ao tocar em Salvar alterações.
      </Notice>
      <Card title="Identificação">
        <Field
          label="Nome do guia — até 100 caracteres"
          value={form.name}
          editable={!busy}
          onChangeText={(name) => setForm({ ...form, name })}
        />
        <Field
          label="E-mail de contato — opcional"
          value={form.email ?? ""}
          editable={!busy}
          onChangeText={(email) => setForm({ ...form, email })}
          keyboardType="email-address"
        />
        <Field
          label="Telefone de contato — até 30 caracteres"
          value={form.phone ?? ""}
          editable={!busy}
          onChangeText={(phone) => setForm({ ...form, phone })}
          keyboardType="phone-pad"
        />
        <Body>O identificador usado no login permanece o mesmo.</Body>
      </Card>
      <Card title="Apresentação profissional">
        <Field
          label="Especialidades — até 300 caracteres"
          value={form.specialties ?? ""}
          editable={!busy}
          onChangeText={(specialties) => setForm({ ...form, specialties })}
          multiline
        />
        <Field
          label="Cadastur — opcional, até 50 caracteres"
          value={form.cadastur ?? ""}
          editable={!busy}
          onChangeText={(cadastur) => setForm({ ...form, cadastur })}
        />
      </Card>
      <Card title="Símbolo do perfil">
        {(
          [
            { value: "river", label: "Rio São Francisco" },
            { value: "sun", label: "Sol do sertão" },
            { value: "trail", label: "Trilhas e cânions" },
          ] as const
        ).map((item) => (
          <Choice
            key={item.value}
            title={item.label}
            detail="Avatar ilustrado"
            selected={(form.avatar ?? "river") === item.value}
            onPress={() => {
              if (!busy) setForm({ ...form, avatar: item.value });
            }}
          />
        ))}
      </Card>
      <Button
        title="Salvar alterações"
        disabled={!dirty}
        loading={busy}
        onPress={() => {
          void save();
        }}
      />
      <Button
        title="Cancelar"
        variant="outline"
        disabled={busy}
        onPress={back}
      />
      <Text style={{ color: "#334155", fontSize: 14 }}>
        Sem envio de informações a um servidor.
      </Text>
    </Screen>
  );
}
