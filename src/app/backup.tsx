import { useRef, useState } from "react";
import { Alert, Modal, ScrollView, Text, TextInput, View } from "react-native";
import {
  FileDown,
  FolderOpen,
  Footprints, Ticket, UserRound, CloudOff,
} from "lucide-react-native";
import { BackupArt } from "@/shared/BackupArt";
import { usePreventRemove } from "expo-router";
import {
  Body,
  Card,
  Button,
  Heading,
  Notice,
  Screen,
  palette,
} from "@/shared/ui";
import { confirmAction } from "@/shared/confirm";
import {
  exportBackup,
  chooseBackup,
  previewBackup,
  restoreBackup,
} from "@/services/backup";
import type { BackupPayload } from "@/domain/backup";
import { usePasswordEngine } from "@/services/password-engine";
import { errorMessage } from "@/store/useAppStore";
export default function BackupScreen() {
  const [password, setPassword] = useState(""),
    [confirmation, setConfirmation] = useState(""),
    [visible, setVisible] = useState(false),
    [raw, setRaw] = useState<string | null>(null),
    [preview, setPreview] = useState<BackupPayload | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [phase, setPhase] = useState<"export" | "restore" | null>(null);
  const lock = useRef(false);
  const engine = usePasswordEngine();
  usePreventRemove(busy);
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await action();
    } catch (e) {
      const message = errorMessage(e);
      setMessage(message);
      Alert.alert("Não foi possível concluir", message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function close() {
    if (lock.current) return;
    setPhase(null);
    setPassword("");
    setConfirmation("");
    setPreview(null);
    setRaw(null);
  }
  const inputStyle = {
    borderWidth: 1.2,
    borderColor: "#929BA8",
    borderRadius: 10,
    padding: 12,
    minHeight: 52,
    fontSize: 17,
    color: "black",
    backgroundColor: "white",
  };
  return (
    <Screen headerVariant="backup">
      <View style={{flexDirection:"row",alignItems:"center",gap:8}}>
        <View style={{flex:1,gap:10}}><Heading>Backup dos seus dados</Heading><Body>Gere um arquivo protegido com as informações do RotaPA Caminhos do Velho Chico.</Body></View><BackupArt/>
      </View>
      <View style={{borderWidth:1,borderColor:palette.line,borderRadius:12,overflow:"hidden"}}>
        <View style={{padding:12,backgroundColor:palette.aqua}}><Text style={{fontSize:21,fontWeight:"800",color:"black"}}>Incluído no arquivo</Text></View>
        {[
          {text:"Meus passeios e preços sugeridos",Icon:Footprints},
          {text:"Reservas e vouchers",Icon:Ticket},
          {text:"Rascunho, perfil e preferências",Icon:UserRound},
        ].map(({text,Icon},index)=><View key={text} style={{flexDirection:"row",gap:14,alignItems:"center",padding:10,borderTopWidth:index?1:0,borderColor:palette.line}}><View style={{width:42,height:38,alignItems:"center",justifyContent:"center",backgroundColor:palette.aqua,borderRadius:8}}><Icon size={26} color={palette.blue}/></View><View style={{flex:1}}><Body>{text}</Body></View></View>)}
      </View>
      <Text style={{fontSize:13,color:"black"}}>ⓘ Senha da conta, código de recuperação e arquivos PDF não serão incluídos.</Text>
      <Button
        title="Exportar backup protegido"
        icon={FileDown}
        disabled={busy}
        onPress={() => {
          setMessage("");
          setPassword("");
          setConfirmation("");
          setPhase("export");
        }}
      />
      <Notice>Crie uma senha para proteger o arquivo e escolha onde salvá-lo.</Notice>
      <View
        style={{ height: 1, backgroundColor: palette.line, marginVertical: 5 }}
      />
      <Heading>Restaurar de um arquivo</Heading>
      <Button
        title="Selecionar arquivo de backup"
        variant="outline"
        icon={FolderOpen}
        loading={busy}
        onPress={() => {
          void run(async () => {
            setMessage("");
            const value = await chooseBackup();
            if (value) {
              setRaw(value);
              setPassword("");
              setConfirmation("");
              setPreview(null);
              setPhase("restore");
            }
          });
        }}
      />
      <Notice>Revise os dados antes de confirmar.</Notice>
      <Notice error>A restauração substituirá os dados locais. Exporte uma cópia atual antes de continuar.</Notice>
      {message ? <Notice>{message}</Notice> : null}
      <View style={{flexDirection:"row",justifyContent:"center",gap:10,alignItems:"center"}}><CloudOff color={palette.blue} size={28}/><Text style={{fontSize:15,fontWeight:"800",color:palette.blue}}>Sem envio automático para a nuvem</Text></View>
      <Modal
        visible={phase !== null}
        animationType="slide"
        onRequestClose={close}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: 22,
            paddingTop: 50,
            paddingBottom: 40,
            gap: 16,
            width: "100%",
            maxWidth: 540,
            alignSelf: "center",
          }}
        >
          <Heading>
            {phase === "export"
              ? "Proteger seu backup"
              : "Abrir backup protegido"}
          </Heading>
          <Body>
            Informe a senha do arquivo, de 12 a 128 caracteres. Ela é
            independente da senha da conta e não pode ser recuperada.
          </Body>
          <Text style={{ fontSize: 15, fontWeight: "700", color: "black" }}>
            Senha do backup
          </Text>
          <TextInput
            accessibilityLabel="Senha do backup"
            secureTextEntry={!visible}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={128}
            editable={!busy}
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setPreview(null);
            }}
            style={inputStyle}
          />
          {phase === "export" ? (
            <>
              <Text style={{ fontSize: 15, fontWeight: "700", color: "black" }}>
                Confirmar senha
              </Text>
              <TextInput
                accessibilityLabel="Confirmar senha do backup"
                secureTextEntry={!visible}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={128}
                editable={!busy}
                value={confirmation}
                onChangeText={setConfirmation}
                style={inputStyle}
              />
            </>
          ) : null}
          <Button
            title={visible ? "Ocultar senha" : "Mostrar senha"}
            variant="outline"
            disabled={busy}
            onPress={() => setVisible(!visible)}
          />
          {!engine.ready ? (
            <>
              <Notice error>
                {engine.error ?? "Preparando proteção local…"}
              </Notice>
              <Button
                title="Reiniciar proteção"
                disabled={busy}
                onPress={engine.retry}
              />
            </>
          ) : null}
          {message ? <Notice>{message}</Notice> : null}
          {phase === "export" ? (
            <Button
              title="Criar arquivo e escolher destino"
              loading={busy}
              disabled={!engine.ready}
              onPress={() => {
                void run(async () => {
                  if (password !== confirmation)
                    throw new Error("As senhas do backup não conferem.");
                  const result = await exportBackup(password);
                  setMessage(result);
                  setPassword("");
                  setConfirmation("");
                  setPhase(null);
                });
              }}
            />
          ) : (
            <Button
              title="Conferir backup"
              loading={busy}
              disabled={!engine.ready || !raw}
              onPress={() => {
                void run(async () => {
                  if (raw) {
                    setPreview(await previewBackup(raw, password));
                    setMessage(
                      "Arquivo validado. Confira o conteúdo antes de restaurar.",
                    );
                  }
                });
              }}
            />
          )}
          {preview ? (
            <Card title="Confira antes de restaurar">
              <Body>Guia: {preview.database.guide.name}</Body>
              <Body>
                {preview.database.catalog?.length ?? 0} passeios •{" "}
                {preview.database.bookings.length} reservas •{" "}
                {preview.database.vouchers.length} vouchers
              </Body>
              <Body>
                Criado em: {new Date(preview.createdAt).toLocaleString("pt-BR")}
              </Body>
              <Notice error>
                Substitui os dados atuais. Sua conta e senha de login
                permanecem. Os PDFs precisarão ser gerados novamente.
              </Notice>
              <Button
                title="Substituir dados e restaurar"
                variant="danger"
                disabled={busy}
                onPress={() =>
                  confirmAction(
                    "Restaurar backup?",
                    "Exporte uma cópia atual antes. Esta ação substituirá catálogo, reservas, perfil e rascunho.",
                    () => {
                      void run(async () => {
                        await restoreBackup(preview);
                        setPreview(null);
                        setRaw(null);
                        setPassword("");
                        setConfirmation("");
                        setPhase(null);
                        setMessage(
                          "Backup restaurado. Sua conta de login foi mantida.",
                        );
                      });
                    },
                    true,
                  )
                }
              />
            </Card>
          ) : null}
          <Button
            title="Voltar"
            variant="outline"
            disabled={busy}
            onPress={close}
          />
        </ScrollView>
      </Modal>
    </Screen>
  );
}
