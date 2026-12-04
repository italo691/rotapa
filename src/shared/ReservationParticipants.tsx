import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ComponentRef } from "react";
import { Text, TextInput, View } from "react-native";
import { createTextCommit } from "@/domain/text-commit";
import { participantRows } from "@/domain/participants";
import { useProfileStore } from "@/store/useProfileStore";
import { Button } from "./ui";
import { notify } from "./notify";

interface NameHandle { commit: () => Promise<string>; }
interface NameProps {
  index: number;
  value: string;
  editable: boolean;
  onChange: (value: string) => void;
  onResponsible: (value: string) => void;
}

const ParticipantName = forwardRef<NameHandle, NameProps>(function ParticipantName(
  { index, value, editable, onChange, onResponsible }, ref,
) {
  const large = useProfileStore(state => state.data.largeText);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const focused = useRef(false);
  const edited = useRef(false);
  const [text, setText] = useState(value);
  const label = `Participante ${index + 1}`;
  const controller = useRef(createTextCommit(value, {
    timeout: `O teclado ainda não confirmou o nome de ${label}. Toque fora do campo e tente salvar novamente.`,
    failed: `Não foi possível confirmar o nome de ${label}.`,
    closed: "A edição dos participantes foi encerrada.",
  }));
  useEffect(() => {
    if (!focused.current && !edited.current) {
      controller.current.changed(value);
      setText(value);
    }
  }, [value]);
  useEffect(() => {
    const current = controller.current;
    return () => current.dispose();
  }, []);
  function change(next: string): void {
    const name = next.replace(/[\r\n]+/g, " ");
    edited.current = true;
    controller.current.changed(name);
    setText(name);
    onChange(name);
  }
  async function commit(): Promise<string> {
    return controller.current.commit(focused.current, () => input.current?.blur());
  }
  useImperativeHandle(ref, () => ({ commit }));
  return <View style={{ gap: 8 }}>
    <Text style={{ fontSize: 15, fontWeight: "800", color: "black" }}>{label}</Text>
    <TextInput
      ref={input}
      accessibilityLabel={label}
      value={text}
      onChangeText={change}
      onFocus={() => { focused.current = true; }}
      onEndEditing={({ nativeEvent }) => {
        focused.current = false;
        if (typeof nativeEvent.text !== "string") { controller.current.dispose(); return; }
        const name = nativeEvent.text.replace(/[\r\n]+/g, " ");
        change(name);
        controller.current.ended(name);
      }}
      editable={editable || focused.current}
      autoCapitalize="words"
      autoCorrect={false}
      autoComplete="off"
      importantForAutofill="no"
      textContentType="none"
      placeholder="Nome do participante"
      placeholderTextColor="#687181"
      style={{ borderWidth: 1.2, borderColor: "#85898D", borderRadius: 7, backgroundColor: "white", color: "black", minHeight: 56, padding: 11, fontSize: large ? 20 : 18 }}
    />
    <Button
      title="Usar como responsável"
      variant="outline"
      disabled={!editable || !text.trim()}
      onPress={() => { void commit().then(name => onResponsible(name.trim())).catch((error: unknown) => notify("Confira o participante", error instanceof Error ? error.message : "Não foi possível confirmar o nome.")); }}
    />
  </View>;
});

export interface ParticipantsHandle { commit: () => Promise<{ count: number; names: string }>; }
interface ParticipantsProps {
  count: number;
  value: string;
  editable: boolean;
  onChange: (index: number, name: string) => void;
  onResponsible: (name: string) => void;
}
export const ReservationParticipants = forwardRef<ParticipantsHandle, ParticipantsProps>(
  function ReservationParticipants({ count, value, editable, onChange, onResponsible }, ref) {
    const fields = useRef<Array<NameHandle | null>>([]);
    const rows = participantRows(value, count);
    useImperativeHandle(ref, () => ({
      commit: async () => {
        const names = await Promise.all(rows.map((_, index) => {
          const field = fields.current[index];
          if (!field) throw new Error(`O campo Participante ${index + 1} ainda não está pronto. Aguarde e tente novamente.`);
          return field.commit();
        }));
        return { count, names: names.join("\n") };
      },
    }));
    const completed = rows.filter(name => name.trim()).length;
    return <View style={{ gap: 14 }}>
      <Text accessibilityLiveRegion="polite" style={{ fontSize: 16, fontWeight: "800", color: "black" }}>
        {completed} de {count} participantes preenchidos
      </Text>
      {rows.map((name, index) => <ParticipantName
        key={index}
        ref={field => { fields.current[index] = field; }}
        index={index}
        value={name}
        editable={editable}
        onChange={next => onChange(index, next)}
        onResponsible={onResponsible}
      />)}
    </View>;
  },
);
