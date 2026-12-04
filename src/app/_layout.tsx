import { keepLightMode } from "@/domain/light-mode";
import { BrandLogo } from "@/shared/BrandLogo";
import { useProfileStore } from "@/store/useProfileStore";
import { PasswordEngine } from "@/shared/PasswordEngine";
import "../global.css";
import { useEffect } from "react";
import { ActivityIndicator, Appearance, AppState, Platform, Text, View } from "react-native";
import * as SystemUI from "expo-system-ui";
import { Stack, ThemeProvider, DefaultTheme } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useNetInfo } from "@react-native-community/netinfo";
import { Button, Notice } from "@/shared/ui";
import { useAppStore } from "@/store/useAppStore";
import { useAuthStore } from "@/store/useAuthStore";
const LIGHT_THEME = {...DefaultTheme,dark:false,colors:{...DefaultTheme.colors,background:"#FFFFFF",card:"#FFFFFF",text:"#000000",primary:"#0039C9",border:"#D2D8E2"}};
export default function RootLayout() {
  const ready = useAppStore((s) => s.ready),
    error = useAppStore((s) => s.bootError),
    initialize = useAppStore((s) => s.initialize);
  const authReady = useAuthStore((s) => s.ready),
    authError = useAuthStore((s) => s.error),
    signedIn = useAuthStore((s) => s.signedIn),
    initializeAuth = useAuthStore((s) => s.initialize);
  const net = useNetInfo();
  useEffect(() => {
    if (Platform.OS === "web") return;
    const applyLight = () => {
      Appearance.setColorScheme("light");
      void SystemUI.setBackgroundColorAsync("#FFFFFF").catch(() => undefined);
    };
    return keepLightMode({
      apply: applyLight,
      observeAppearance: (listener) => {
        const subscription = Appearance.addChangeListener(({colorScheme}) => listener(colorScheme));
        return () => subscription.remove();
      },
      observeForeground: (listener) => {
        const subscription = AppState.addEventListener("change", state => { if (state === "active") listener(); });
        return () => subscription.remove();
      },
    });
  }, []);
  useEffect(() => {
    void initializeAuth();
    void useProfileStore.getState().initialize();
  }, [initializeAuth]);
  useEffect(() => {
    if (signedIn) void initialize();
  }, [signedIn, initialize]);
  const loading = !authReady || (signedIn && !ready);
  const bootError = !authReady ? authError : error;
  return (
    <SafeAreaProvider>
      <ThemeProvider value={LIGHT_THEME}>
      <StatusBar style="dark" />
      <PasswordEngine />
      <SafeAreaView
        edges={["top", "left", "right"]}
        style={{
          flex: 1,
          backgroundColor: "white",
          width: "100%",
          maxWidth: 540,
          alignSelf: "center",
        }}
      >
        {loading ? (
          <View className="flex-1 justify-center gap-5 bg-white p-6">
            {bootError ? (
              <>
                <Notice error>{bootError}</Notice>
                <Button
                  title="Tentar recuperar dados"
                  onPress={() => {
                    if (!authReady) void initializeAuth();
                    else void initialize();
                  }}
                />
              </>
            ) : (
              <>
                <ActivityIndicator color="black" size="large" />
                <Text className="text-center text-lg text-black">
                  Abrindo dados locais…
                </Text>
              </>
            )}
          </View>
        ) : (
          <>
            {signedIn && net.isConnected === false ? (
              <View className="border-b border-[#B4EEEA] bg-[#E8FAF8] px-4 py-2">
                <Text className="text-sm font-bold text-black">
                  {net.isConnected === false ||
                  net.isInternetReachable === false
                    ? "Sem conexão • funcionamento local"
                    : "Dados neste aparelho • sem sincronização"}
                </Text>
              </View>
            ) : null}
            <Stack
              screenOptions={{
                headerShown: false,
                animation: "none",
                freezeOnBlur: false,
                headerTitle: () => <BrandLogo compact />,
                headerTitleAlign: "center",
                headerShadowVisible: false,
                headerStyle: { backgroundColor: "white" },
                headerTintColor: "#123BC5",
                contentStyle: { backgroundColor: "white" },
              }}
            >
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Protected guard={!signedIn}>
                <Stack.Screen
                  name="login"
                  options={{ headerShown: false, animation: "none" }}
                />
              </Stack.Protected>
              <Stack.Protected guard={signedIn}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="partner-editor" options={{ title: "Cadastro de parceiro" }} />
                <Stack.Screen
                  name="tours"
                  options={{ title: "Meus passeios" }}
                />
                <Stack.Screen
                  name="tour-editor"
                  options={{ title: "Cadastro de passeio" }}
                />
                <Stack.Screen
                  name="tour/[id]"
                  options={{ title: "Ficha do passeio" }}
                />
                <Stack.Screen name="agenda" options={{ title: "Agenda" }} />
                <Stack.Screen
                  name="finance"
                  options={{ title: "Financeiro" }}
                />
                <Stack.Screen
                  name="backup"
                  options={{ title: "Backup dos dados" }}
                />
                <Stack.Screen
                  name="partner/[id]"
                  options={{ title: "Detalhes do parceiro" }}
                />
                <Stack.Screen
                  name="profile"
                  options={{ title: "Meu perfil" }}
                />
                <Stack.Screen
                  name="edit-profile"
                  options={{ title: "Editar perfil" }}
                />
                <Stack.Screen
                  name="preferences"
                  options={{ title: "Preferências e ajuda" }}
                />
                <Stack.Screen
                  name="reservation/[id]"
                  options={{ title: "Ficha da reserva" }}
                />
              </Stack.Protected>
              <Stack.Screen
                name="+not-found"
                options={{ title: "Tela não encontrada" }}
              />
            </Stack>
          </>
        )}
      </SafeAreaView>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
