import type { PartnerRestaurant, Trail } from "@/domain/models";
export const trails: Trail[] = [
  {
    id: "umbuzeiro",
    name: "Serra do Umbuzeiro",
    description:
      "Roteiro demonstrativo inspirado na caminhada pela Serra do Umbuzeiro, no povoado Riacho.",
    durationMinutes: 180,
    pricePerPersonCents: 8000,
    includedItems: [
      "Acompanhamento do guia (simulado)",
      "Orientações sobre o passeio",
    ],
  },
  {
    id: "canions",
    name: "Cânions do São Francisco",
    description:
      "Roteiro demonstrativo de contemplação dos cânions na região de Paulo Afonso. Não inclui embarcação.",
    durationMinutes: 120,
    pricePerPersonCents: 10000,
    includedItems: [
      "Acompanhamento do guia (simulado)",
      "Paradas de contemplação (simuladas)",
    ],
  },
  {
    id: "cachoeira",
    name: "Cachoeira de Paulo Afonso",
    description:
      "Visita contemplativa demonstrativa. Acesso e condições das quedas devem ser confirmados; não há garantia de vazão visível.",
    durationMinutes: 90,
    pricePerPersonCents: 6000,
    includedItems: [
      "Acompanhamento do guia (simulado)",
      "Apresentação histórica (simulada)",
    ],
  },
];
export const restaurants: PartnerRestaurant[] = [
  {
    id: "centro",
    name: "Restaurante Demo Centro",
    area: "centro",
    neighborhood: "Centro",
    address: "Endereço fictício, Paulo Afonso — BA",
    menus: [
      {
        id: "regional",
        name: "Almoço regional",
        includedItems: ["Carne de sol", "Arroz", "Feijão", "Salada"],
        pricePerPersonCents: 4500,
      },
    ],
    clientBenefit: {
      kind: "percentage",
      label: "10% de desconto na alimentação",
      percentage: 10,
    },
    guideBenefit: {
      kind: "meal",
      label: "Almoço cortesia a partir de 5 pagantes",
      minimumGuests: 5,
    },
    conditions: "Oferta fictícia. Desconto apenas no menu, sem bebidas.",
  },
  {
    id: "ilha",
    name: "Restaurante Demo Ilha",
    area: "ilha",
    neighborhood: "Centro / região da Ilha",
    address: "Endereço fictício, Paulo Afonso — BA",
    menus: [
      {
        id: "peixe",
        name: "Peixe regional",
        includedItems: ["Peixe", "Arroz", "Pirão", "Salada", "Um copo de suco"],
        pricePerPersonCents: 5500,
      },
    ],
    clientBenefit: { kind: "item", label: "Um suco incluído por pagante" },
    guideBenefit: {
      kind: "points",
      label: "10 pontos por pagante, mediante adesão",
      pointsPerGuest: 10,
    },
    conditions:
      "Oferta fictícia. Pontos ficam pendentes, sem crédito automático.",
  },
  {
    id: "btn",
    name: "Restaurante Demo BTN",
    area: "btn",
    neighborhood: "BTN",
    address: "Endereço fictício, Paulo Afonso — BA",
    menus: [
      {
        id: "caseiro",
        name: "Almoço caseiro",
        includedItems: ["Frango", "Arroz", "Feijão", "Salada"],
        pricePerPersonCents: 3500,
      },
    ],
    clientBenefit: {
      kind: "fixed",
      label: "R$ 5 de desconto por pagante",
      amountCents: 500,
    },
    guideBenefit: {
      kind: "meal",
      label: "Almoço cortesia a partir de 4 pagantes",
      minimumGuests: 4,
    },
    conditions:
      "Oferta fictícia. Desconto por pessoa somente no menu contratado.",
  },
];
