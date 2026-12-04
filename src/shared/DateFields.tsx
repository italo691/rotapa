import { CalendarDays, Clock } from "lucide-react-native";
import { useState } from "react";
import { Platform, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Body, Button } from "./ui";
import { dayKey } from "./format";
export interface DateFieldsProps {
  date: string;
  time: string;
  onChange: (patch: { date?: string; time?: string }) => void;
}
export function DateFields({ date, time, onChange }: DateFieldsProps) {
  const [mode, setMode] = useState<"date" | "time" | null>(null);
  const parsed = new Date(
    `${date || dayKey(new Date())}T${time || "08:00"}:00-03:00`,
  );
  const value = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return (
    <>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Body>Data do passeio</Body>
          <Button
            icon={CalendarDays}
            title={date ? date.split("-").reverse().join("/") : "Selecionar"}
            variant="outline"
            onPress={() => setMode("date")}
          />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Body>Horário — Bahia</Body>
          <Button
            icon={Clock}
            title={time || "Selecionar"}
            variant="outline"
            onPress={() => setMode("time")}
          />
        </View>
      </View>
      {mode ? (
        <>
          <DateTimePicker
            value={value}
            mode={mode}
            display={Platform.OS === "ios" ? "spinner" : "default"}
            timeZoneName="America/Bahia"
            is24Hour
            onDismiss={() => setMode(null)}
            onValueChange={(_event, selected) => {
              if (Platform.OS !== "ios") setMode(null);
              if (mode === "date") onChange({ date: dayKey(selected) });
              else
                onChange({
                  time: new Intl.DateTimeFormat("en-GB", {
                    timeZone: "America/Bahia",
                    hour: "2-digit",
                    minute: "2-digit",
                    hourCycle: "h23",
                  }).format(selected),
                });
            }}
          />
          {Platform.OS === "ios" ? (
            <Button title="Concluir seleção" onPress={() => setMode(null)} />
          ) : null}
        </>
      ) : null}
    </>
  );
}
