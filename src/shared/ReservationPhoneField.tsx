import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ComponentRef } from "react";
import { Text, TextInput, View } from "react-native";
import { normalizePhone } from "@/domain/phone";
import { useProfileStore } from "@/store/useProfileStore";
import { createPhoneCommit } from "@/domain/phone-commit";
export interface ReservationPhoneHandle { commit: () => Promise<string>; }
export const ReservationPhoneField = forwardRef<ReservationPhoneHandle, { value: string; onChangeText: (text: string) => void; editable: boolean }>(function ReservationPhoneField({ value, onChangeText, editable }, ref) {
  const large = useProfileStore(s => s.data.largeText);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const focused = useRef(false);
  const edited = useRef(false);
  const controller = useRef(createPhoneCommit(value));
  const [text, setText] = useState(value);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!focused.current && !edited.current) { controller.current.changed(value); setText(value); }
  }, [value]);
  useEffect(() => { const current = controller.current; return () => current.dispose(); }, []);
  useImperativeHandle(ref, () => ({ commit: () => controller.current.commit(focused.current, () => input.current?.blur()) }), []);
  function change(next: string): void { edited.current = true; controller.current.changed(next); setText(next); onChangeText(next); }
  let feedback = "Use DDD + número. Exemplo: (75) 99999-1234. O +55 é opcional.";
  let invalid = false;
  if (text.trim()) {
    try {
      const phone = normalizePhone(text);
      const local = phone.slice(2);
      feedback = `Telefone conferido: (${phone.slice(0, 2)}) ${local.slice(0, -4)}-${local.slice(-4)} — ${phone.length} dígitos nacionais.`;
    } catch (error) {
      if (touched) { invalid = true; feedback = error instanceof Error ? error.message : "Confira o telefone com DDD."; }
    }
  }
  return <View style={{ gap: 6 }}>
    <Text style={{ fontSize: 15, fontWeight: "800", color: "black" }}>Telefone com DDD</Text>
    <TextInput ref={input} accessibilityLabel="Telefone com DDD" value={text} onChangeText={change}
      onFocus={() => { focused.current = true; }}
      onEndEditing={({ nativeEvent }) => { focused.current = false; if (typeof nativeEvent.text !== "string") { controller.current.dispose(); return; } change(nativeEvent.text); setTouched(true); controller.current.ended(nativeEvent.text); }}
      editable={editable || focused.current} keyboardType="phone-pad" autoCapitalize="none" autoCorrect={false}
      autoComplete="off" importantForAutofill="no" textContentType="none"
      placeholder="(75) 99999-1234" placeholderTextColor="#687181"
      style={{ borderWidth: invalid ? 2 : 1.2, borderColor: invalid ? "#A13B00" : "#85898D", borderRadius: 7, backgroundColor: "white", color: "black", minHeight: 56, padding: 11, fontSize: large ? 20 : 18 }} />
    <Text accessibilityLiveRegion="polite" style={{ color: invalid ? "#8A2800" : "#333333", fontSize: large ? 18 : 14, lineHeight: large ? 25 : 20 }}>{feedback}</Text>
  </View>;
});
