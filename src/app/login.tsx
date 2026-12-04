import { notify } from "@/shared/notify";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePasswordEngine } from "@/services/password-engine";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { RiverScene } from "@/shared/RiverScene";
import { Heading } from "@/shared/ui";
import { BrandLogo } from "@/shared/BrandLogo";
import { Button, Notice } from "@/shared/ui";
import { useAuthStore } from "@/store/useAuthStore";
import { errorMessage } from "@/store/useAppStore";
type Mode = "signin" | "register" | "recover";
function LoginField({
  label,
  value,
  onChangeText,
  icon: Icon,
  secret = false,
  disabled = false,
  email = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  icon: LucideIcon;
  secret?: boolean;
  disabled?: boolean;
  email?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 17, fontWeight: "700", color: "black" }}>
        {label}
      </Text>
      <View className="min-h-[52px] flex-row items-center rounded-xl border-2 border-gray-400 bg-white pl-4">
        <Icon size={24} color="black" strokeWidth={1.8} accessible={false} />
        <TextInput
          accessibilityLabel={label}
          placeholder={label}
          placeholderTextColor="#404040"
          value={value}
          onChangeText={onChangeText}
          editable={!disabled}
          secureTextEntry={secret && !visible}
          autoCapitalize={email || secret ? "none" : "words"}
          autoCorrect={!email && !secret}
          keyboardType={email ? "email-address" : "default"}
          maxLength={secret ? 128 : email ? 254 : 100}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 52,
            padding: 12,
            fontSize: 16,
            color: "black",
          }}
        />
        {secret ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? "Ocultar senha" : "Mostrar senha"}
            disabled={disabled}
            onPress={() => setVisible(!visible)}
            style={{
              minWidth: 56,
              minHeight: 52,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {visible ? (
              <EyeOff size={25} color="black" />
            ) : (
              <Eye size={25} color="black" />
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
export default function LoginScreen() {
  const { hasAccount, signIn, register, resetPassword } = useAuthStore();
  const engine = usePasswordEngine();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState(""),
    [identifier, setIdentifier] = useState(""),
    [password, setPassword] = useState(""),
    [confirmation, setConfirmation] = useState(""),
    [recovery, setRecovery] = useState("");
  const [newRecovery, setNewRecovery] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  function switchMode(value: Mode) {
    if (busyRef.current) return;
    setMode(value);
    setPassword("");
    setConfirmation("");
    setRecovery("");
  }
  async function submit() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      if (!engine.ready)
        throw new Error(
          engine.error ?? "A proteção local ainda está iniciando.",
        );
      if (mode === "signin") {
        await signIn(identifier, password);
        setPassword("");
      } else {
        if (password !== confirmation)
          throw new Error("As senhas não conferem.");
        const code =
          mode === "register"
            ? await register(name, identifier, password)
            : await resetPassword(identifier, recovery, password);
        setNewRecovery(code);
        setPassword("");
        setConfirmation("");
        setRecovery("");
      }
    } catch (error) {
      notify("Confira os dados", errorMessage(error));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "white" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 18,
          paddingTop: 18,
          paddingBottom: 36,
          justifyContent: "flex-start",
        }}
      >
        <View
          style={{ width: "100%", maxWidth: 430, alignSelf: "center", gap: 14 }}
        >
          <BrandLogo compact />
          <RiverScene compact />
          <Heading>
            {mode === "register"
              ? "Crie sua conta de guia"
              : mode === "recover"
                ? "Recupere sua conta"
                : "Seus passeios começam aqui"}
          </Heading>
          {newRecovery ? (
            <>
              <Text
                accessibilityRole="header"
                className="text-center text-2xl font-bold text-black"
              >
                Guarde seu código de recuperação
              </Text>
              <Notice>
                Ele permite redefinir a senha local sem internet. Anote em um
                lugar seguro. Ao gerar outro código, o anterior deixa de
                funcionar.
              </Notice>
              <Text
                selectable
                style={{
                  padding: 18,
                  borderWidth: 2,
                  borderColor: "#123BC5",
                  borderRadius: 12,
                  fontSize: 19,
                  color: "black",
                  textAlign: "center",
                }}
              >
                {newRecovery}
              </Text>
              <Button
                title="Anotei o código — ir para Entrar"
                onPress={() => {
                  setNewRecovery(null);
                  switchMode("signin");
                }}
              />
            </>
          ) : (
            <>
              <View
                accessibilityRole="tablist"
                className="mt-2 flex-row border-b border-gray-300"
              >
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === "signin" }}
                  disabled={busy}
                  onPress={() => switchMode("signin")}
                  style={{
                    flex: 1,
                    minHeight: 48,
                    justifyContent: "center",
                    backgroundColor: mode === "signin" ? "#B4EEEA" : "white",
                    borderRadius: 14,
                    borderBottomWidth: mode === "signin" ? 3 : 0,
                    borderColor: "#123BC5",
                  }}
                >
                  <Text className="text-center text-xl font-bold text-black">
                    Entrar
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === "register" }}
                  disabled={busy}
                  onPress={() => switchMode("register")}
                  style={{
                    flex: 1,
                    minHeight: 48,
                    justifyContent: "center",
                    backgroundColor: mode === "register" ? "#B4EEEA" : "white",
                    borderRadius: 14,
                    borderBottomWidth: mode === "register" ? 3 : 0,
                    borderColor: "#123BC5",
                  }}
                >
                  <Text className="text-center text-xl text-black">
                    Cadastrar
                  </Text>
                </Pressable>
              </View>
              {mode === "recover" ? (
                <Text
                  accessibilityRole="header"
                  className="text-xl font-bold text-black"
                >
                  Redefinir senha local
                </Text>
              ) : null}
              {mode === "register" ? (
                <LoginField
                  label="Seu nome"
                  value={name}
                  onChangeText={setName}
                  icon={UserRound}
                  disabled={busy}
                />
              ) : null}
              <LoginField
                label="E-mail ou telefone"
                value={identifier}
                onChangeText={setIdentifier}
                icon={Mail}
                email
                disabled={busy}
              />
              {mode === "recover" ? (
                <LoginField
                  label="Código de recuperação"
                  value={recovery}
                  onChangeText={setRecovery}
                  icon={LockKeyhole}
                  disabled={busy}
                />
              ) : null}
              <LoginField
                label={mode === "recover" ? "Nova senha" : "Senha"}
                value={password}
                onChangeText={setPassword}
                icon={LockKeyhole}
                secret
                disabled={busy}
              />
              {mode !== "signin" ? (
                <>
                  <LoginField
                    label="Confirmar senha"
                    value={confirmation}
                    onChangeText={setConfirmation}
                    icon={LockKeyhole}
                    secret
                    disabled={busy}
                  />
                  <Text className="text-base text-black">
                    Senha de 8 a 128 caracteres.
                  </Text>
                </>
              ) : null}
              {mode === "signin" ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => switchMode("recover")}
                  style={{
                    minHeight: 48,
                    justifyContent: "center",
                    alignSelf: "flex-end",
                  }}
                >
                  <Text className="text-lg text-black underline">
                    Esqueceu sua senha?
                  </Text>
                </Pressable>
              ) : null}
              {mode === "register" && hasAccount ? (
                <Notice>
                  Já existe uma conta local neste aparelho. Use Entrar ou
                  recupere sua senha com o código.
                </Notice>
              ) : null}
              {busy ? (
                <Text
                  accessibilityLiveRegion="polite"
                  className="text-center text-base text-black"
                >
                  Protegendo credenciais no aparelho…
                </Text>
              ) : !engine.ready && !engine.error ? (
                <Text
                  accessibilityLiveRegion="polite"
                  className="text-center text-base text-black"
                >
                  Preparando proteção local…
                </Text>
              ) : null}
              {engine.error ? (
                <>
                  <Notice error>{engine.error}</Notice>
                  <Button
                    title="Reiniciar proteção"
                    variant="outline"
                    disabled={busy}
                    onPress={engine.retry}
                  />
                </>
              ) : null}
              {mode === "signin" ? (
                <>
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => switchMode("register")}
                    style={{ minHeight: 48, justifyContent: "center" }}
                  >
                    <Text className="text-center text-lg text-black">
                      Ainda não tem conta?{" "}
                      <Text className="font-bold underline">Cadastre-se</Text>
                    </Text>
                  </Pressable>
                </>
              ) : (
                <Button
                  title="Voltar para Entrar"
                  variant="outline"
                  disabled={busy}
                  onPress={() => switchMode("signin")}
                />
              )}
              <Text className="text-center text-sm leading-5 text-black">
                Conta local de um único guia neste aparelho.{" "}
                {Platform.OS === "web"
                  ? "No navegador, conta armazenada localmente apenas para demonstração."
                  : "A senha não é salva em texto puro."}
              </Text>
            </>
          )}
        </View>
      </ScrollView>
      {!newRecovery ? (
        <View
          style={{
            flexShrink: 0,
            alignSelf: "stretch",
            backgroundColor: "white",
            borderTopWidth: 1,
            borderColor: "#D2D8E2",
            paddingHorizontal: 18,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 12),
            minHeight: 80 + Math.max(insets.bottom - 12, 0),
          }}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={mode === "signin" ? "Entrar" : mode === "register" ? "Criar conta local" : "Redefinir senha"}
            accessibilityState={{ disabled: busy, busy }}
            disabled={busy}
            activeOpacity={0.8}
            onPress={() => { void submit(); }}
            style={{
              flexShrink: 0,
              alignSelf: "stretch",
              minHeight: 56,
              borderRadius: 12,
              backgroundColor: "#0039C9",
              borderColor: "#0039C9",
              borderWidth: 1,
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              opacity: busy ? 0.7 : 1,
            }}
          >
            {busy ? <ActivityIndicator color="white" size="small" /> : null}
            <Text style={{ color: "white", fontSize: 20, fontWeight: "800", textAlign: "center", flexShrink: 1 }}>
              {busy ? "Aguarde…" : mode === "signin" ? "Entrar" : mode === "register" ? "Criar conta local" : "Redefinir senha"}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
