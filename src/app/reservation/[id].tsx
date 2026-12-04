import { CalendarDays, Clock, Users, Coins, UserRound, LockKeyhole, Check, MapPin, ReceiptText } from "lucide-react-native";
import { ReservationSection } from "@/shared/ReservationSection";
import { useProfileStore } from "@/store/useProfileStore";
import { catalogOf } from "@/domain/catalog";
import { TourInformation } from "@/shared/TourInformation";
import { GuideInformation } from "@/shared/GuideInformation";
import { TourCover } from "@/shared/TourCover";
import { participantPayments, paymentLabel, receivedCents } from "@/domain/payments";
import { ReservationActions } from "@/shared/ReservationActions";
import { useEffect, useRef, useState } from "react";
import { Platform, Share, Text, View, useWindowDimensions } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import QRCode from "react-native-qrcode-svg";
import { canPresent, qrPayload } from "@/domain/combo";
import { errorMessage, useAppStore } from "@/store/useAppStore";
import { notify } from "@/shared/notify";
import { confirmAction } from "@/shared/confirm";
import { generatePdf, sharePdf } from "@/services/pdf";
import { Body, Button, Card, Heading, Notice, Screen, Segmented, palette } from "@/shared/ui";
import { dateTime, money } from "@/shared/format";
export default function ReservationDetailsScreen() {
  const large = useProfileStore(s => s.data.largeText);
  const { width: windowWidth } = useWindowDimensions();
  const [selectPayment, setSelectPayment] = useState(false);
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { data, recordParticipantPayment, recordSettlement, recordPayment } =
    useAppStore();
  const booking =
    typeof id === "string" ? data.bookings.find((b) => b.id === id) : undefined;
  const voucher = booking
    ? data.vouchers.find((v) => v.bookingId === booking.id)
    : undefined;
  const [tab, setTab] = useState<"info" | "payment">("info");
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false),
    [width, setWidth] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  async function run(action: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      notify("Não foi possível concluir", errorMessage(error));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  function confirm(
    title: string,
    message: string,
    action: () => Promise<void>,
  ) {
    confirmAction(title,message,()=>{void run(action);});
  }
  if (!booking || !voucher)
    return (
      <Screen>
        <Heading>Reserva indisponível</Heading>
        <Notice error>
          Não foi encontrada uma reserva com voucher neste aparelho.
        </Notice>
        <Button
          title="Ir para reservas"
          onPress={() => router.replace("/(tabs)/bookings")}
        />
      </Screen>
    );
  const b = booking,
    v = voucher;
  const eligible = canPresent(b, v, now);
  const qrSize = Math.max(0, Math.min(300, width - 40));
  const meal = b.contractedPackage.meal;
  const revision = `${b.revision}:${v.revision}`;
  async function makePdf() {
    await generatePdf(b, v);
    notify(
      "PDF salvo no aparelho",
      "Toque em Compartilhar PDF para escolher o destino.",
    );
  }
  const status =
    v.status === "cancelled"
      ? "Cancelado"
      : v.status === "expired" || now >= Date.parse(v.validUntil)
        ? "Expirado"
        : now < Date.parse(v.validFrom)
          ? "Emitido — validade ainda não iniciada"
          : "Emitido — dentro da validade";
  return (
    <Screen headerVariant="simple" scrollKey={tab}>
      <TourCover uri={data.catalog?.find(t => t.id === b.contractedPackage.trail.id)?.coverPhoto} name={b.contractedPackage.trail.name} />
      <Heading>{b.contractedPackage.trail.name}</Heading>
      <Segmented options={[{value:"info",label:"Informações"},{value:"payment",label:"Reserva e pagamentos"}]} value={tab} onChange={setTab} disabled={busy} />
      {tab === "info" ? <>
        <TourInformation trail={b.contractedPackage.trail} meetingPoint={b.meetingPoint} />
        <GuideInformation />
        <Notice>Informações do passeio contratado. Alterações no catálogo não modificam esta reserva. O contato do guia é o perfil atual.</Notice>
        <Button title="Editar informações do passeio no catálogo" variant="aqua" disabled={!catalogOf(data).some(t => t.id === b.contractedPackage.trail.id)} onPress={() => router.push({pathname:"/tour-editor",params:{id:b.contractedPackage.trail.id}})} />
      </> : <>

      <ReservationSection title="Detalhes da Reserva" icon={CalendarDays}>
        {[
          {icon: CalendarDays, label: "Data", value: new Intl.DateTimeFormat("pt-BR", {timeZone:"America/Bahia", dateStyle:"medium"}).format(new Date(b.startsAt))},
          {icon: Clock, label: "Horário", value: new Intl.DateTimeFormat("pt-BR", {timeZone:"America/Bahia", timeStyle:"short"}).format(new Date(b.startsAt))},
          {icon: Users, label: "Participantes", value: String(b.guests.length)},
          {icon: Coins, label: "Valor total", value: money(b.pricing.totalCents)},
          {icon: ReceiptText, label: "Pagamento", value: paymentLabel(b)},
          {icon: MapPin, label: "Encontro", value: b.meetingPoint},
          {icon: UserRound, label: "Responsável", value: b.contactName},
        ].map(({icon: Icon,label,value}) => <View key={label} style={{flexDirection:"row", alignItems:"flex-start", gap:8}}><Icon size={21} color={palette.blue}/><View style={{flex:1}}><Body><Text style={{fontWeight:"800"}}>{label}: </Text>{value}</Body></View></View>)}
        <Body>Telefone: {b.phone}</Body>
      </ReservationSection>
      <ReservationSection title="Participantes e Pagamentos" icon={Users}>
        {participantPayments(b).map((p,i) => <View key={p.index} style={{borderTopWidth:i ? 1 : 0,borderColor:palette.line,paddingVertical:8,gap:6}}>
          <View style={{flexDirection:"row",alignItems:"center",gap:7,flexWrap: large || windowWidth < 360 ? "wrap" : "nowrap"}}>
            <UserRound size={22} color={palette.blue}/>
            <Text style={{flex:1,minWidth:70,fontSize:large?20:15,fontWeight:"700",color:palette.ink}}>{p.name}</Text>
            <Text style={{fontSize:large?18:14,color:palette.ink,flexShrink:1}}>{money(p.dueCents)}</Text>
            <Text style={{backgroundColor:p.paid?"#DEF7E3":palette.sand,color:p.paid?"#166534":"#92400E",paddingHorizontal:8,paddingVertical:5,borderRadius:12,fontWeight:"700",fontSize:large?17:13}}>{p.paid?"Pago":"Pendente"}</Text>
          </View>
          {selectPayment && !p.paid && <Button title={`Registrar: ${p.name}`} compact variant="outline" disabled={busy || b.status === "cancelled" || v.status === "cancelled"} onPress={() => confirm("Registrar pagamento?", `Confirme o recebimento de ${money(p.dueCents)} de ${p.name}.`, () => recordParticipantPayment(b.id,p.index,b.revision))}/>}
        </View>)}
      </ReservationSection>
      <ReservationSection title="Resumo Financeiro" icon={Coins}>
        <View style={{flexDirection:large || windowWidth < 360 ? "column":"row",alignItems:"stretch"}}>
          {[{label:"Valor total",value:b.pricing.totalCents,color:palette.ink},{label:"Valor recebido",value:receivedCents(b),color:"#166534"},{label:"A receber",value:b.pricing.totalCents-receivedCents(b),color:"#9F2534"}].map((item,i)=><View key={item.label} style={{flex:1,alignItems:"center",justifyContent:"center",padding:5,borderLeftWidth:i && !large && windowWidth>=360?1:0,borderTopWidth:i && (large || windowWidth<360)?1:0,borderColor:palette.line,gap:5}}><Text style={{fontSize:large?18:13,textAlign:"center",color:palette.ink}}>{item.label}</Text><Text style={{fontSize:large?22:17,fontWeight:"800",textAlign:"center",color:item.color}}>{money(item.value)}</Text></View>)}
        </View>
      </ReservationSection>
      <View style={{backgroundColor:"#C8F3F3",borderRadius:12,padding:12,flexDirection:"row",alignItems:"center",gap:10}}>
        {participantPayments(b).some(p=>!p.paid)?<LockKeyhole color={palette.blue} size={24}/>:<Check color={palette.blue} size={24}/>}
        <View style={{flex:1}}><Body>{participantPayments(b).some(p=>!p.paid)?"A confirmação total será liberada quando todos os participantes efetuarem o pagamento.":"Todas as parcelas estão pagas."}</Body></View>
      </View>
      <Button title={selectPayment?"Ocultar seleção de participantes":"Registrar Pagamento"} icon={Coins} disabled={busy || b.status === "cancelled" || v.status === "cancelled" || !participantPayments(b).some(p=>!p.paid)} onPress={()=>setSelectPayment(x=>!x)}/>
      {selectPayment && <Notice>Escolha o participante na seção Participantes e Pagamentos acima.</Notice>}
      <Button title="Confirmar pagamento total" icon={Check} disabled={busy || b.status === "cancelled" || v.status === "cancelled" || participantPayments(b).some(p => !p.paid)} onPress={() => {void run(async () => {await recordPayment(b.id); notify("Pagamento total confirmado", "Todas as parcelas foram recebidas.");});}} />
      <ReservationActions booking={b} voucher={v} />
      <Notice>
        Emissão local. Pagamento e repasse são registros manuais; não há
        confirmação de banco ou servidor.
      </Notice>
      <Button
        title="Compartilhar orientações do passeio"
        variant="outline"
        disabled={busy}
        onPress={() => {
          void run(async () => {
            await Share.share({
              message: `RotaPA — ${b.contractedPackage.trail.name}\n${dateTime(b.startsAt)}\nEncontro: ${b.meetingPoint}\nGrupo: ${b.guests.length} pessoas\nIncluído: ${b.contractedPackage.trail.includedItems.join(", ")}\n${b.contractedPackage.trail.preparation || "Confirme com o guia o que levar e as condições do dia."}`,
            });
          });
        }}
      />
      <Card title="Valores contratados">
        <Body>
          Cobrança do passeio:{" "}
          {b.pricing.priceMode === "group"
            ? "valor fechado por grupo"
            : "por pessoa"}
        </Body>
        <Body>
          {b.pricing.priceMode === "group"
            ? "Preço para o grupo"
            : "Valor individual"}
          :{" "}
          {money(
            b.pricing.unitPriceCents ??
              b.contractedPackage.trail.pricePerPersonCents,
          )}
        </Body>
        <Body>Passeio: {money(b.pricing.trailSubtotalCents)}</Body>
        <Body>Taxa do guia: {money(b.pricing.guideFeeCents)}</Body>
        <Body>Alimentação: {money(b.pricing.mealSubtotalCents)}</Body>
        <Body>Desconto: −{money(b.pricing.discountCents)}</Body>
        <Heading>Total: {money(b.pricing.totalCents)}</Heading>
      </Card>
      <Card title="O que foi contratado">
        <Body>{b.contractedPackage.trail.description}</Body>
        {b.contractedPackage.trail.includedItems.map((item, i) => (
          <Body key={i}>• {item}</Body>
        ))}
        {meal ? (
          <>
            <Heading>Alimentação</Heading>
            <Body>
              {meal.restaurant.name} — {meal.menu.name}
            </Body>
            {meal.menu.includedItems.map((item, i) => (
              <Body key={i}>• {item}</Body>
            ))}
            <Body>{meal.restaurant.clientBenefit.label}</Body>
            <Body>Benefício do guia: {meal.restaurant.guideBenefit.label}</Body>
            <Body>{meal.restaurant.conditions}</Body>
          </>
        ) : (
          <Body>Alimentação não incluída.</Body>
        )}
        <Body>
          Fidelidade:{" "}
          {b.contractedPackage.loyaltyEnabled
            ? "Adesão registrada"
            : "Sem adesão"}
        </Body>
        <Body>
          Pontos pendentes:{" "}
          {v.status === "cancelled" ? 0 : b.loyaltyPointsPending}
        </Body>
      </Card>
      <Card title="Voucher">
        <Text selectable className="text-center text-2xl font-bold text-black">
          {v.code}
        </Text>
        <Body>Status: {status}</Body>
        {eligible ? (
          <View
            onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
            style={{width:"100%",alignItems:"center",justifyContent:"center",backgroundColor:"white",paddingVertical:20}}
            accessibilityLabel={`QR do voucher ${v.code}`}
            accessible
          >
            {qrSize > 0 ? (
              <QRCode
                value={qrPayload(v)}
                size={qrSize}
                color="black"
                backgroundColor="white"
                quietZone={20}
                ecl="M"
              />
            ) : null}
          </View>
        ) : (
          <Notice error>
            QR indisponível: voucher cancelado, expirado ou reserva cancelada.
          </Notice>
        )}
        <Body>Válido de: {dateTime(v.validFrom)}</Body>
        <Body>Válido até: {dateTime(v.validUntil)}</Body>
        <Body>
          O QR identifica o voucher. A validação e prevenção de uso duplicado
          entre aparelhos dependem de servidor.
        </Body>
      </Card>
      <Card title="Repasse ao restaurante">
        <View
          className={`rounded-xl border-2 border-[#64748B] p-4 ${b.settlement === "paid" ? "bg-green-100" : "bg-yellow-100"}`}
        >
          <Heading>
            {b.settlement === "paid"
              ? "PAGO"
              : b.settlement === "to_invoice"
                ? "A FATURAR"
                : "NÃO SE APLICA"}
          </Heading>
          {meal ? <Body>{money(b.settlementCents)}</Body> : null}
        </View>
        <Body>
          Repasse separado do pagamento do cliente. Valor líquido da
          alimentação, sem comissão nesta simulação.
        </Body>
        {b.settlement === "to_invoice" ? (
          <Button
            title="Registrar repasse realizado"
            variant="outline"
            disabled={busy}
            onPress={() =>
              confirm(
                "Registrar repasse?",
                "Confirme somente se já pagou o restaurante. O aplicativo não transfere dinheiro.",
                () => recordSettlement(b.id),
              )
            }
          />
        ) : null}
      </Card>
      <Card title="Documento do voucher">
        <Body>
          PDF gerado no aparelho, sem serviços externos. Inclui os dados dos
          participantes.
        </Body>
        <Button
          title="Gerar PDF atualizado"
          loading={busy}
          disabled={!eligible || Platform.OS === "web"}
          onPress={() => {
            void run(makePdf);
          }}
        />
        {v.localPdfUri && eligible && v.localPdfRevision === revision ? (
          <Button
            title="Compartilhar PDF"
            variant="outline"
            disabled={busy}
            onPress={() => {
              const uri = v.localPdfUri;
              if (uri) void run(() => sharePdf(uri));
            }}
          />
        ) : null}
        <Body>
          Se os dados mudarem, gere o PDF atualizado. Cópias já enviadas não
          são atualizadas após cancelamento ou mudanças.
        </Body>
        {Platform.OS === "web" ? (
          <Notice>PDF disponível no aplicativo Android/iOS.</Notice>
        ) : null}
      </Card>
      <Body>Dados salvos neste aparelho. Sincronização pendente.</Body>
      </>}
      <Button
        title="Voltar às reservas"
        disabled={busy}
        variant="outline"
        onPress={() =>
          router.navigate("/(tabs)/bookings")
        }
      />
    </Screen>
  );
}
