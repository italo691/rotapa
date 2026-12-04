import { chooseTourPhoto } from "@/services/tour-photo";
import { TourCover } from "@/shared/TourCover";
import { notify } from "@/shared/notify";
import { useRef, useState } from "react";
import { durationLabel, parseDuration } from "@/domain/duration";
import { Tag } from "lucide-react-native";
import { View, Text } from "react-native";
import { Alert, Platform } from "react-native";
import { router, useLocalSearchParams, usePreventRemove } from "expo-router";
import * as Crypto from "expo-crypto";
import { catalogOf, referencePrice } from "@/domain/catalog";
import { trailSchema } from "@/domain/models";
import { parseMoney } from "@/domain/combo";
import { useAppStore, errorMessage } from "@/store/useAppStore";
import {
  Body,
  Button,
  Segmented,
  Field,
  Heading,
  Notice,
  Screen,
} from "@/shared/ui";
export default function TourEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, saveTrail } = useAppStore();
  const existing = catalogOf(data).find((t) => t.id === id);
  const [name, setName] = useState(existing?.name ?? ""),
    [description, setDescription] = useState(existing?.description ?? ""),
    [duration, setDuration] = useState(
      durationLabel(existing?.durationMinutes ?? 120),
    ),
    [meetingPoint, setMeetingPoint] = useState(existing?.meetingPoint ?? ""),
    [recommendations, setRecommendations] = useState(existing?.recommendations ?? ""),
    [preparation, setPreparation] = useState(existing?.preparation ?? ""),
    [included, setIncluded] = useState(
      existing?.includedItems.join("\n") ?? "",
    ),
    [mode, setMode] = useState<"person" | "group">(
      existing?.suggestedMode ?? "person",
    ),
    [price, setPrice] = useState(existing ? referencePrice(existing) : "");
  const [coverPhoto, setCoverPhoto] = useState<string | undefined>(existing?.coverPhoto);
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoLock = useRef(false);
  async function pickPhoto(source: "camera" | "library") {
    if (photoLock.current || lock.current) return;
    photoLock.current = true; setPhotoBusy(true);
    try { const photo = await chooseTourPhoto(source); if (photo) setCoverPhoto(photo); }
    catch (e) { notify("Não foi possível adicionar a foto", errorMessage(e)); }
    finally { photoLock.current = false; setPhotoBusy(false); }
  }
  const values = JSON.stringify([
    coverPhoto,
    name,
    description,
    duration,
    preparation,
    meetingPoint,
    recommendations,
    included,
    mode,
    price,
  ]);
  const initial = useRef(values);
  const [busy, setBusy] = useState(false),
    [allow, setAllow] = useState(false);
  const lock = useRef(false);
  const disable = usePreventRemove(
    !allow && (values !== initial.current || busy || photoBusy),
    ({ repeat }) => {
      if (lock.current || photoLock.current) return;
      const leave = () => {
        setAllow(true);
        repeat();
      };
      if (Platform.OS === "web") {
        if (window.confirm("Descartar alterações não salvas?")) leave();
      } else
        Alert.alert("Descartar alterações?", "As mudanças não foram salvas.", [
          { text: "Continuar editando", style: "cancel" },
          { text: "Descartar", style: "destructive", onPress: leave },
        ]);
    },
  );
  async function save() {
    if (lock.current || photoLock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      if (id && !existing)
        throw new Error("Passeio não encontrado. Volte ao catálogo.");
      if (!name.trim()) throw new Error("Informe o nome do passeio.");
      if (!description.trim()) throw new Error("Informe a descrição do passeio.");
      if (meetingPoint.trim().length > 300) throw new Error("O ponto de encontro deve ter até 300 caracteres.");
      if (recommendations.trim().length > 3000) throw new Error("As recomendações devem ter até 3000 caracteres.");
      if (preparation.length > 3000) throw new Error("As orientações devem ter até 3000 caracteres.");
      const cents = price.trim() ? parseMoney(price) : 0;
      const trail = trailSchema.parse({
        id: existing?.id ?? Crypto.randomUUID(),
        name,
        coverPhoto,
        description,
        durationMinutes: parseDuration(duration),
        preparation,
        meetingPoint,
        recommendations,
        includedItems: included
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        pricePerPersonCents: mode === "person" ? cents : 0,
        suggestedMode: mode,
        suggestedGroupCents: mode === "group" ? cents : 0,
        priceOnRequest: !price.trim(),
        archived: existing?.archived ?? false,
      });
      await saveTrail(trail);
      setAllow(true);
      disable();
      notify("Passeio salvo", "Disponível no catálogo deste aparelho.");
      if (router.canGoBack()) router.back();
      else router.replace("/tours");
    } catch (e) {
      notify(
        "Confira os dados",
        e instanceof Error && e.name === "ZodError"
          ? "Preencha nome, descrição e uma duração válida de até 24h."
          : errorMessage(e),
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Heading>{existing ? "Editar passeio" : "Novo passeio"}</Heading>
      <TourCover uri={coverPhoto} name={name || "Novo passeio"} />
      <Body>Foto de capa — opcional. A foto será salva com o passeio e incluída no backup.</Body>
      <Button title={coverPhoto ? "Substituir foto da galeria" : "Adicionar foto da galeria"} disabled={busy || photoBusy} loading={photoBusy} onPress={() => { void pickPhoto("library"); }} />
      <Button title="Tirar foto" variant="aqua" disabled={busy || photoBusy} onPress={() => { void pickPhoto("camera"); }} />
      {coverPhoto ? <Button title="Remover foto" variant="outline" disabled={busy || photoBusy} onPress={() => setCoverPhoto(undefined)} /> : null}
      <Field compact
        label="Nome"
        value={name}
        onChangeText={setName}
        editable={!busy}
      />
      <Field compact
        label="Descrição"
        value={description}
        onChangeText={setDescription}
        multiline
        editable={!busy}
      />
      <Field compact
        label="Duração estimada"
        value={duration}
        onChangeText={setDuration}
        placeholder="2h ou 2h 30min"
        editable={!busy}
      />
      <Field compact
        label="O que levar"
        value={preparation}
        onChangeText={setPreparation}
        multiline
        editable={!busy}
      />
      <View style={{backgroundColor:"#FFF3DF",borderRadius:14,padding:12,gap:10}}>
        <View style={{flexDirection:"row",alignItems:"center",gap:8}}><Tag size={23} color="#BD7900"/><Text style={{fontSize:18,fontWeight:"800",color:"black"}}>Preço sugerido <Text style={{fontWeight:"400"}}>— opcional</Text></Text></View>
        <Segmented
          options={[
            { value: "person", label: "Por pessoa" },
            { value: "group", label: "Por grupo" },
          ]}
          value={mode}
          onChange={setMode}
          disabled={busy || photoBusy}
        />
        <Field compact
          label="Valor de referência"
          prefix="R$"
          placeholder="60,00"
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
          editable={!busy}
        />
        <Body>
          Deixe vazio para combinar o preço na reserva.
        </Body>
      </View>
      <Field compact
        label="Incluído no passeio"
        value={included}
        onChangeText={setIncluded}
        multiline
        editable={!busy}
      />
      <Field compact label="Ponto de encontro" value={meetingPoint} onChangeText={setMeetingPoint} editable={!busy} />
      <Field compact label="Recomendações do guia" value={recommendations} onChangeText={setRecommendations} multiline editable={!busy} />
      <Button title="Editar informações do guia" variant="outline" disabled={busy || photoBusy} onPress={() => router.push("/edit-profile")} />
      <Button
        title="Salvar alterações"
        loading={busy || photoBusy}
        onPress={() => {
          void save();
        }}
      />
      <Button
        title="Cancelar"
        variant="outline"
        disabled={busy || photoBusy}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/tours")
        }
      />
      <Notice>
        Salvo neste aparelho. O cadastro não confirma acesso ou condições da
        trilha.
      </Notice>
    </Screen>
  );
}
