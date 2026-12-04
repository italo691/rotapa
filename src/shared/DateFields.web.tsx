import { View } from "react-native";
import { Body } from "./ui";
export interface DateFieldsProps {
  date: string;
  time: string;
  onChange: (patch: { date?: string; time?: string }) => void;
}
export function DateFields({ date, time, onChange }: DateFieldsProps) {
  const style = {
    fontSize: 16,
    padding: 10,
    border: "1px solid #929BA8",
    borderRadius: 12,
    minHeight: 56,
    boxSizing: "border-box" as const,
    width: "100%",
    color: "black",
    backgroundColor: "white",
  };
  return (
    <View style={{ gap: 10, flexDirection: "row" }}>
      <View style={{ flex: 1, gap: 6 }}>
        <Body>Data do passeio</Body>
        <input
          aria-label="Data do passeio"
          type="date"
          value={date}
          onChange={(e) => onChange({ date: e.target.value })}
          onBlur={(e) => onChange({ date: e.currentTarget.value })}
          style={style}
        />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <Body>Horário — Bahia</Body>
        <input
          aria-label="Horário de início"
          type="time"
          value={time}
          onChange={(e) => onChange({ time: e.target.value })}
          onBlur={(e) => onChange({ time: e.currentTarget.value })}
          style={style}
        />
      </View>
    </View>
  );
}
