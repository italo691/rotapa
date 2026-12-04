import { useCallback, useEffect, useRef } from "react";
import { Platform, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { PASSWORD_ENGINE_HTML } from "@/domain/password-engine";
import {
  registerPasswordEngine,
  unregisterPasswordEngine,
  usePasswordEngine,
} from "@/services/password-engine";
interface Pending {
  resolve: (hash: string) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}
const BASE_URL = "https://rotapa.local/";
export function PasswordEngine() {
  const webview = useRef<WebView<object> | null>(null);
  const pending = useRef(new Map<string, Pending>());
  const counter = useRef(0);
  const generation = usePasswordEngine((state) => state.generation);
  const fail = useCallback((message: string | null) => {
    unregisterPasswordEngine(message);
    for (const item of pending.current.values()) {
      clearTimeout(item.timer);
      item.reject(new Error(message ?? "Proteção reiniciada."));
    }
    pending.current.clear();
  }, []);
  useEffect(() => {
    if (Platform.OS === "web") return;
    const timer = setTimeout(
      () =>
        fail(
          "A proteção local não iniciou. Toque em Reiniciar proteção. Se persistir, atualize o Android System WebView.",
        ),
      10000,
    );
    const unsubscribe = usePasswordEngine.subscribe((state) => {
      if (state.ready) clearTimeout(timer);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
      fail(null);
    };
  }, [fail, generation]);
  function onMessage(event: WebViewMessageEvent) {
    let value: unknown;
    try {
      value = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (typeof value !== "object" || value === null || !("type" in value))
      return;
    if (value.type === "ready") {
      registerPasswordEngine(
        (password, salt) =>
          new Promise<string>((resolve, reject) => {
            const instance = webview.current;
            if (!instance) {
              reject(new Error("Proteção indisponível."));
              return;
            }
            const id = `${generation}-${++counter.current}`;
            const timer = setTimeout(() => {
              pending.current.delete(id);
              reject(
                new Error(
                  "A proteção da senha excedeu 20 segundos. Tente novamente. A proteção não foi concluída.",
                ),
              );
            }, 20000);
            pending.current.set(id, { resolve, reject, timer });
            const payload = JSON.stringify({ id, password, salt })
              .replace(/\u2028/g, "\\u2028")
              .replace(/\u2029/g, "\\u2029");
            try {
              instance.injectJavaScript(
                `window.__rotapaDerive(${payload}); true;`,
              );
            } catch {
              clearTimeout(timer);
              pending.current.delete(id);
              reject(
                new Error("Não foi possível iniciar a proteção da senha."),
              );
            }
          }),
      );
      return;
    }
    if (value.type === "unavailable") {
      fail(
        "WebCrypto indisponível. Atualize o Android System WebView ou use outro aparelho.",
      );
      return;
    }
    if (!("id" in value) || typeof value.id !== "string") return;
    const operation = pending.current.get(value.id);
    if (!operation) return;
    clearTimeout(operation.timer);
    pending.current.delete(value.id);
    if (
      value.type === "result" &&
      "hash" in value &&
      typeof value.hash === "string" &&
      /^[0-9a-f]{64}$/.test(value.hash)
    )
      operation.resolve(value.hash);
    else
      operation.reject(
        new Error(
          "Não foi possível proteger a senha. Reinicie a proteção e tente novamente.",
        ),
      );
  }
  if (Platform.OS === "web") return null;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
    >
      <WebView<object>
        key={generation}
        ref={webview}
        source={{ html: PASSWORD_ENGINE_HTML, baseUrl: BASE_URL }}
        originWhitelist={["*"]}
        onShouldStartLoadWithRequest={(request) =>
          request.url === BASE_URL || request.url === "about:blank"
        }
        onMessage={onMessage}
        onError={() =>
          fail("Falha na proteção local. Toque em Reiniciar proteção.")
        }
        onContentProcessDidTerminate={() =>
          fail("A proteção foi encerrada. Reinicie a proteção.")
        }
        onRenderProcessGone={() =>
          fail("A proteção foi encerrada. Reinicie a proteção.")
        }
        javaScriptEnabled
        domStorageEnabled={false}
        cacheEnabled={false}
        incognito
        javaScriptCanOpenWindowsAutomatically={false}
        setSupportMultipleWindows={false}
        mixedContentMode="never"
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        thirdPartyCookiesEnabled={false}
        sharedCookiesEnabled={false}
        style={{ width: 1, height: 1 }}
      />
    </View>
  );
}
