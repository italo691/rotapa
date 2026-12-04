import { useState } from "react";
import { Alert, Switch, View } from "react-native";
import { useProfileStore } from "@/store/useProfileStore";
import { useAuthStore } from "@/store/useAuthStore";
import { errorMessage } from "@/store/useAppStore";
import { Body, Button, Card, Heading, Notice, Screen } from "@/shared/ui";
export default function PreferencesScreen() {
  const { data, ready, error, save, initialize } = useProfileStore();
  const [busy, setBusy] = useState(false);
  async function change(key: "largeText" | "highContrast", value: boolean) {
    if (busy || !ready) return;
    setBusy(true);
    try {
      await save({ ...data, [key]: value });
    } catch (e) {
      Alert.alert("Preferência não salva", errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Heading>Do seu jeito, na trilha</Heading>
      {error ? (
        <>
          <Notice error>{error}</Notice>
          <Button
            title="Tentar abrir preferências"
            onPress={() => {
              void initialize();
            }}
          />
        </>
      ) : null}
      <Card title="Aparência">
        <Body>Modo claro fixo: fundo branco e texto preto, mesmo quando o celular está no modo noturno. Contraste reforçado altera os botões, sem escurecer o fundo das telas.</Body>
      </Card>
      <Card title="Leitura e acessibilidade">
        {(
          [
            {
              key: "largeText",
              title: "Texto ampliado",
              detail: "Amplia textos de leitura nos cards e orientações.",
            },
            {
              key: "highContrast",
              title: "Contraste reforçado",
              detail: "Usa preto nos botões principais e bordas dos cards.",
            },
          ] as const
        ).map((item) => (
          <View key={item.key} style={{ gap: 6 }}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
            >
              <View style={{ flex: 1 }}>
                <Body>{item.title}</Body>
              </View>
              <Switch
                accessibilityLabel={item.title}
                value={data[item.key]}
                disabled={busy || !ready}
                onValueChange={(value) => {
                  void change(item.key, value);
                }}
                trackColor={{ false: "#64748B", true: "#123BC5" }}
                thumbColor="white"
              />
            </View>
            <Body>{item.detail}</Body>
          </View>
        ))}
        <Body>
          O aplicativo também respeita o tamanho de fonte configurado no
          sistema. Você pode rolar as telas para acessar todo o conteúdo.
        </Body>
      </Card>
      <Card title="Dados neste aparelho">
        <Body>
          Reservas, vouchers e rascunhos funcionam sem internet depois que o
          aplicativo está aberto. Os dados ficam neste aparelho, sem
          sincronização ou cópia em nuvem.
        </Body>
        <Body>
          Fechar ou sair da conta não apaga as reservas. Desinstalar o
          aplicativo ou limpar os dados pode removê-las. O PDF é uma cópia para
          consulta e não restaura o banco do aplicativo.
        </Body>
      </Card>
      <Card title="Segurança da conta">
        <Body>
          Há uma conta local por aparelho. Para redefinir a senha, use o
          identificador de login e o código de recuperação entregue no cadastro.
        </Body>
        <Body>
          Na tela de entrada, toque em Esqueceu sua senha. Depois da
          redefinição, guarde o novo código: o anterior deixa de funcionar. Não
          há recuperação por e-mail nesta versão.
        </Body>
        <Button
          title="Sair para recuperar a senha"
          variant="outline"
          onPress={() =>
            Alert.alert(
              "Ir para a entrada?",
              "Você precisará do código de recuperação para redefinir a senha. Seus dados locais serão mantidos.",
              [
                { text: "Continuar aqui", style: "cancel" },
                {
                  text: "Ir para entrada",
                  onPress: () => useAuthStore.getState().signOut(),
                },
              ],
            )
          }
        />
      </Card>
      <Card title="Como criar um passeio">
        <Body>
          1. Na aba Criar, selecione passeio, data, horário, quantidade e taxa
          do guia.
        </Body>
        <Body>
          2. Escolha se deseja alimentação e selecione restaurante e menu.
        </Body>
        <Body>
          3. Informe os participantes, confira o resumo e salve a reserva.
          Voltar entre as etapas preserva o rascunho.
        </Body>
      </Card>
      <Card title="Voucher e PDF">
        <Body>
          Abra uma reserva para consultar o voucher. No Android/iOS, gere o PDF
          e depois use Compartilhar PDF.
        </Body>
        <Body>
          O QR identifica o voucher localmente. Validação entre aparelhos e
          bloqueio de uso duplicado exigem uma integração futura. Cópias de PDF
          enviadas não são atualizadas após mudanças.
        </Body>
      </Card>
      <Card title="Pagamento, repasse e fidelidade">
        <Body>
          Pagamento recebido do cliente e repasse ao restaurante são registros
          manuais separados. O aplicativo não cobra nem transfere dinheiro.
        </Body>
        <Body>
          Pontos de fidelidade aparecem como pendentes. Não há saldo resgatável
          confirmado por parceiro nesta versão. Descontos comerciais seguem o
          menu escolhido e suas condições.
        </Body>
      </Card>
      <Notice>
        RotaPA • Caminhos do Velho Chico. Restaurantes, preços e benefícios são
        demonstrativos. Ilustrações regionais conceituais, sem função de mapa ou
        orientação em trilhas.
      </Notice>
    </Screen>
  );
}
