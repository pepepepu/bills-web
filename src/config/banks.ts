export const BANK_SLUGS = [
  "nubank",
  "mercado_pago",
  "picpay",
  "inter",
  "meliuz",
  "caixa",
  "banco_do_brasil",
  "bradesco",
  "itau",
  "santander",
  "c6",
  "neon",
  "pagbank",
  "will",
  "btg",
  "xp",
  "outro",
] as const;

export type BankSlug = (typeof BANK_SLUGS)[number];

export type ChipTone = "gold" | "silver" | "graphite";

export interface Bank {
  id: BankSlug;
  name: string;
  gradient: string;
  accentColor: string;
  textColor: string;
  chipTone: ChipTone;
  detailColor?: string;
}

export const BANKS: Record<BankSlug, Bank> = {
  nubank: {
    id: "nubank",
    name: "Nubank",
    gradient: "linear-gradient(135deg, #8A05BE 0%, #580085 55%, #3B0059 100%)",
    accentColor: "#8A05BE",
    textColor: "#FFFFFF",
    chipTone: "silver",
  },
  mercado_pago: {
    id: "mercado_pago",
    name: "Mercado Pago",
    gradient: "linear-gradient(135deg, #00B1EA 0%, #0077C8 55%, #003E7E 100%)",
    accentColor: "#009EE3",
    textColor: "#FFFFFF",
    chipTone: "silver",
  },
  picpay: {
    id: "picpay",
    name: "PicPay",
    gradient: "linear-gradient(135deg, #21C25E 0%, #119845 55%, #085E29 100%)",
    accentColor: "#11C76F",
    textColor: "#FFFFFF",
    chipTone: "silver",
  },
  inter: {
    id: "inter",
    name: "Inter",
    gradient: "linear-gradient(135deg, #FF8C1A 0%, #FF6600 55%, #C83E00 100%)",
    accentColor: "#FF7A00",
    textColor: "#FFFFFF",
    chipTone: "gold",
  },
  meliuz: {
    id: "meliuz",
    name: "Méliuz",
    gradient: "linear-gradient(135deg, #FF3370 0%, #E01053 55%, #990737 100%)",
    accentColor: "#FF2B67",
    textColor: "#FFFFFF",
    chipTone: "silver",
  },
  caixa: {
    id: "caixa",
    name: "Caixa",
    gradient: "linear-gradient(135deg, #0070C0 0%, #004E98 62%, #002F6C 100%)",
    accentColor: "#005CA9",
    textColor: "#FFFFFF",
    chipTone: "gold",
    detailColor: "#F39200",
  },
  banco_do_brasil: {
    id: "banco_do_brasil",
    name: "Banco do Brasil",
    gradient: "linear-gradient(135deg, #FCE300 0%, #F2C400 55%, #D99B00 100%)",
    accentColor: "#0038A8",
    textColor: "#0038A8",
    chipTone: "silver",
  },
  bradesco: {
    id: "bradesco",
    name: "Bradesco",
    gradient: "linear-gradient(135deg, #E31837 0%, #B80828 55%, #750419 100%)",
    accentColor: "#CC092F",
    textColor: "#FFFFFF",
    chipTone: "silver",
  },
  itau: {
    id: "itau",
    name: "Itaú",
    gradient: "linear-gradient(135deg, #FF7300 0%, #EC5B00 60%, #B83B00 100%)",
    accentColor: "#EC7000",
    textColor: "#FFFFFF",
    chipTone: "gold",
  },
  santander: {
    id: "santander",
    name: "Santander",
    gradient: "linear-gradient(135deg, #F01414 0%, #CC0000 55%, #800000 100%)",
    accentColor: "#EC0000",
    textColor: "#FFFFFF",
    chipTone: "silver",
  },
  c6: {
    id: "c6",
    name: "C6 Bank",
    gradient: "linear-gradient(135deg, #323234 0%, #1A1A1C 55%, #09090B 100%)",
    accentColor: "#242426",
    textColor: "#F5F4EF",
    chipTone: "graphite",
  },
  neon: {
    id: "neon",
    name: "Neon",
    gradient: "linear-gradient(135deg, #00C2E0 0%, #0088B8 55%, #00517A 100%)",
    accentColor: "#00A5CF",
    textColor: "#FFFFFF",
    chipTone: "silver",
  },
  pagbank: {
    id: "pagbank",
    name: "PagBank",
    gradient: "linear-gradient(135deg, #16C172 0%, #009245 55%, #005A2B 100%)",
    accentColor: "#00A859",
    textColor: "#FFFFFF",
    chipTone: "gold",
  },
  will: {
    id: "will",
    name: "Will Bank",
    gradient: "linear-gradient(135deg, #FFE01B 0%, #F5C400 60%, #D4A100 100%)",
    accentColor: "#E0B800",
    textColor: "#121211",
    chipTone: "graphite",
  },
  btg: {
    id: "btg",
    name: "BTG Pactual",
    gradient: "linear-gradient(135deg, #14365D 0%, #0A1E38 55%, #040D1A 100%)",
    accentColor: "#0D2B4E",
    textColor: "#F5F4EF",
    chipTone: "gold",
  },
  xp: {
    id: "xp",
    name: "XP",
    gradient: "linear-gradient(135deg, #272729 0%, #121214 60%, #050506 100%)",
    accentColor: "#1C1C1E",
    textColor: "#FFFFFF",
    chipTone: "gold",
    detailColor: "#FFCC00",
  },
  outro: {
    id: "outro",
    name: "Outro banco",
    gradient: "linear-gradient(135deg, #343330 0%, #1F1E1C 60%, #121211 100%)",
    accentColor: "#292826",
    textColor: "#F5F4EF",
    chipTone: "silver",
    detailColor: "#FF419D",
  },
};

export const BANK_LIST: Bank[] = BANK_SLUGS.map((slug) => BANKS[slug]);

export const getBank = (slug: string | null | undefined): Bank =>
  BANKS[(slug ?? "outro") as BankSlug] ?? BANKS.outro;

export const gradientStops = (gradient: string) =>
  gradient.match(/#[0-9A-Fa-f]{6}/g) ?? [];
