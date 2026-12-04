import { router } from "expo-router";
import { useAppStore } from "@/store/useAppStore";
import { Body, Button, Card } from "./ui";
export function GuideInformation() {
 const guide = useAppStore(s => s.data.guide);
 return <Card title="Informações do guia" tone="aqua">
   <Body>{guide.name}</Body>
   <Body>Telefone: {guide.phone || "Não informado"}</Body>
   <Body>E-mail: {guide.email || "Não informado"}</Body>
   <Body>Cadastur informado: {guide.cadastur || "Não informado"}</Body>
   {guide.specialties ? <Body>{guide.specialties}</Body> : null}
   <Button title="Editar informações do guia" variant="outline" onPress={() => router.push("/edit-profile")} />
 </Card>;
}
