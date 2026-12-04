import { receivedCents, paymentStatus } from "@/domain/payments";
import { Pressable, Text, View } from "react-native";
import { ChevronLeft, ChevronRight, Handshake, Coins, ReceiptText, ArrowLeftRight, Calculator, CalendarDays, Users, ChevronRight as RowChevron } from "lucide-react-native";
import { useState } from "react";
import { router } from "expo-router";
import { financialSummary, isCancelled } from "@/domain/agenda";
import { useAppStore } from "@/store/useAppStore";
import {
  Body,
  Button,
  Heading,
  Notice,
  Screen,
  Metric,
  palette,
} from "@/shared/ui";
import { dayKey, money } from "@/shared/format";
export default function FinanceScreen() {
  const { bookings, vouchers } = useAppStore((s) => s.data);
  const [month, setMonth] = useState(dayKey(new Date()).slice(0, 7));
  const found = bookings.filter((b) => dayKey(b.startsAt).startsWith(month));
  const summary = financialSummary(found, vouchers);
  const active = found.filter(booking => !isCancelled(booking, vouchers));
  function move(delta: number) {
    const d = new Date(`${month}-15T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + delta);
    setMonth(d.toISOString().slice(0, 7));
  }
  return (
    <Screen headerVariant="split">
      <Heading>Financeiro</Heading>
      <Text style={{ fontSize: 14, color: palette.muted }}>
        Registros manuais neste aparelho
      </Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#E3F7F5",
          borderRadius: 12,
          padding: 4,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mês anterior"
          onPress={() => move(-1)}
          style={{
            width: 48,
            height: 48,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ChevronLeft color={palette.blue} />
        </Pressable>
        <Text
          style={{
            flex: 1,
            textAlign: "center",
            fontSize: 18,
            fontWeight: "700",
            color: "black",
          }}
        >
          {new Intl.DateTimeFormat("pt-BR", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          }).format(new Date(`${month}-15T12:00:00Z`))}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Próximo mês"
          onPress={() => move(1)}
          style={{
            width: 48,
            height: 48,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ChevronRight color={palette.blue} />
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {[
          { label: "Total contratado", value: summary.total, Icon: Handshake, accent:"#D58A12" },
          { label: "Recebido", value: summary.received, Icon: Coins, accent:"#30CBD5" },
          { label: "A receber", value: summary.receivable, Icon: ReceiptText, accent:"#30CBD5" },
          { label: "Repasse pendente", value: summary.pendingSettlements, Icon: ArrowLeftRight, accent:"#D58A12" },
        ].map((item) => (
          <Metric
            key={item.label}
            label={item.label}
            icon={item.Icon}
            accent={item.accent}
            value={money(item.value)}
          />
        ))}
      </View>
      <View style={{backgroundColor:palette.sand,padding:12,borderRadius:14}}><Body>ⓘ Pagamento do cliente e repasse são separados.</Body></View>
      <View
        style={{
          backgroundColor: palette.blue,
          borderRadius: 16,
          padding: 18,
          gap: 8,
        }}
      >
        <View style={{flexDirection:"row",gap:14,alignItems:"center"}}><Calculator size={40} color="white"/><View style={{width:1,height:75,backgroundColor:"#8EE1E9"}}/><View style={{flex:1,gap:5}}><Text style={{color:"white",fontSize:15,fontWeight:"800"}}>Recebido menos repasses pagos</Text><Text style={{color:"white",fontSize:32,fontWeight:"900"}}>{money(summary.net)}</Text><Text style={{color:"white",fontSize:12}}>Não representa lucro: despesas não incluídas.</Text></View></View>
      </View>
      <Body>Repasses pagos: {money(summary.paidSettlements)}</Body>
      <Heading>Pendências</Heading>
      {active
        .filter((b) => paymentStatus(b) !== "paid" || b.settlement === "to_invoice")
        .map((b) => (
          <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`Consultar reserva de ${b.contactName}`} onPress={()=>router.push({pathname:"/reservation/[id]",params:{id:b.id}})} style={{flexDirection:"row",gap:12,borderWidth:1,borderColor:palette.line,borderRadius:12,padding:12,alignItems:"center",minHeight:65}}><Users size={28} color={palette.blue}/><View style={{flex:1,gap:6}}><Text style={{fontSize:18,fontWeight:"800",color:"black"}}>Reserva de {b.contactName}</Text><View style={{backgroundColor:palette.aqua,paddingHorizontal:8,paddingVertical:3,borderRadius:8,alignSelf:"flex-start"}}><Text style={{fontSize:14,fontWeight:"700",color:"black"}}>{paymentStatus(b)!=="paid"?`${money(b.pricing.totalCents - receivedCents(b))} a receber`:`${money(b.settlementCents)} a repassar`}</Text></View></View><RowChevron color={palette.blue} size={24}/></Pressable>
        ))}
      {!active.length ? <Body>Sem reservas não canceladas neste mês.</Body> : null}
      <Button title="Consultar reservas" icon={CalendarDays} onPress={()=>router.navigate("/(tabs)/bookings")}/>
      {summary.cancelledReceived || summary.cancelledPaidSettlements ? <Notice>
        Fora dos totais acima — registros em reservas canceladas: recebimentos de {money(summary.cancelledReceived)} e repasses pagos de {money(summary.cancelledPaidSettlements)}. Confira eventual devolução ou acerto manualmente. Estes valores não confirmam estorno nem saldo disponível.
      </Notice> : null}
      <Notice>Reservas canceladas não entram nos totais nem nas pendências acima. O aplicativo não realiza cobranças, estornos ou transferências. Excluir definitivamente também remove os registros financeiros locais dessa reserva.</Notice>
    </Screen>
  );
}
