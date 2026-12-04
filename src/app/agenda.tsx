import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { ChevronLeft, ChevronRight, Users, Plus } from "lucide-react-native";
import { TourArt } from "@/shared/RiverScene";
import { conflicts, endsAt, isCancelled } from "@/domain/agenda";
import { useAppStore } from "@/store/useAppStore";
import { Body, Button, Heading, Notice, Screen, palette } from "@/shared/ui";
import { addDays, weekStart, weekDays } from "@/domain/calendar";
import { dayKey } from "@/shared/format";
export default function AgendaScreen() {
  const { bookings, vouchers } = useAppStore((s) => s.data);
  const [day, setDay] = useState(dayKey(new Date()));
  const [week, setWeek] = useState(() => weekStart(dayKey(new Date())));
  function moveWeek(amount:number) { setWeek((current)=>addDays(current,amount)); setDay((current)=>addDays(current,amount)); }
  function today() { const value=dayKey(new Date()); setDay(value); setWeek(weekStart(value)); }
  const start = Date.parse(`${day}T00:00:00-03:00`),
    end = start + 86400000;
  const found = bookings
    .filter(
      (b) =>
        !isCancelled(b, vouchers) &&
        Date.parse(b.startsAt) < end &&
        endsAt(b) > start,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const overlaps = conflicts(found, vouchers);
  return (
    <Screen headerVariant="split">
      <Heading>Agenda de passeios</Heading>
      <Body>Organize e acompanhe os passeios da semana.</Body>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#E3F7F5",
          borderRadius: 12,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Semana anterior"
          onPress={() => moveWeek(-7)}
          style={{
            minWidth: 48,
            minHeight: 52,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ChevronLeft color={palette.blue} />
        </Pressable>
        <Text
          style={{
            flex: 1,
            fontSize: 17,
            fontWeight: "700",
            textAlign: "center",
            color: "black",
          }}
        >
          {new Intl.DateTimeFormat("pt-BR", {
            month: "long",
            year: "numeric",
            timeZone: "America/Bahia",
          }).format(new Date(start))}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Próxima semana"
          onPress={() => moveWeek(7)}
          style={{
            minWidth: 48,
            minHeight: 52,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ChevronRight color={palette.blue} />
        </Pressable>
      </View>
      <ScrollView
        key={week}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 4 }}
      >
        {weekDays(week).map((date) => (
          <Pressable
            key={date}
            accessibilityRole="button"
            accessibilityLabel={date}
            accessibilityState={{ selected: date === day }}
            onPress={() => setDay(date)}
            style={{
              width: 46,
              minHeight: 64,
              borderWidth: 1,
              borderColor: date === day ? palette.blue : "transparent",
              borderRadius: 12,
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
              backgroundColor: date === day ? palette.blue : "#BEF0F0",
            }}
          >
            <Text
              style={{
                color: date === day ? "white" : "black",
                fontWeight: "800",
                fontSize: 19,
              }}
            >
              {date.slice(8)}
            </Text>
            <Text
              style={{ color: date === day ? "white" : "black", fontSize: 11 }}
            >
              {new Intl.DateTimeFormat("pt-BR", {
                weekday: "short",
                timeZone: "America/Bahia",
              })
                .format(new Date(`${date}T12:00:00-03:00`))
                .replace(".", "")}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <Text style={{fontSize:13,color:"#333"}}>{new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Bahia",dateStyle:"full"}).format(new Date(start+43200000))}</Text>
      {overlaps.length ? <Notice error>Horários sobrepostos: revise antes de confirmar.</Notice> : null}
      {found.length ? (
        found.map((b) => (
          <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`Ver ficha ${b.contractedPackage.trail.name} de ${b.contactName}`} onPress={()=>router.push({pathname:"/reservation/[id]",params:{id:b.id}})} style={{flexDirection:"row",gap:10,borderWidth:1,borderColor:palette.line,borderRadius:14,padding:9,alignItems:"center"}}>
            <TourArt id={b.contractedPackage.trail.id} size={84}/>
            <View style={{flex:1,gap:6}}><Text style={{fontSize:18,fontWeight:"900",color:"black"}}>{new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Bahia",hour:"2-digit",minute:"2-digit"}).format(new Date(b.startsAt))} – {new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Bahia",hour:"2-digit",minute:"2-digit"}).format(new Date(endsAt(b)))}</Text><Text style={{fontSize:18,fontWeight:"800",color:"black"}}>{b.contractedPackage.trail.name}</Text><View style={{flexDirection:"row",alignItems:"center",gap:6,flexWrap:"wrap"}}><Users size={18} color="black"/><Text style={{fontSize:14,color:"black"}}>{b.guests.length} pessoas</Text><Text style={{fontSize:12,color:"#14532D",fontWeight:"800",backgroundColor:"#B6F3CD",paddingHorizontal:8,paddingVertical:5,borderRadius:12}}>{b.status === "completed" ? "Concluída" : "Confirmada"}</Text></View></View>
          </Pressable>
        ))
      ) : (
        <Body>
          Nenhum passeio neste dia. Vouchers cancelados não ocupam a agenda.
        </Body>
      )}
      <View style={{flexDirection:"row",gap:10}}><View style={{flex:1}}><Button compact title="Hoje" variant="outline" onPress={today}/></View><View style={{flex:1}}><Button compact title="Novo passeio" icon={Plus} onPress={()=>router.navigate("/(tabs)/create-combo")}/></View></View>
      <Body>
        O aviso identifica sobreposição de horários, sem remarcação automática
        ou cálculo de deslocamento.
      </Body>
    </Screen>
  );
}
