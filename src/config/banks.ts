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

export interface Bank {
  id: BankSlug;
  name: string;
  background: string;
  foreground: string;
  mutedForeground: string;
  borderColor: string;
  accentColor: string;
  detailColor?: string;
}

const bank = (
  id: BankSlug,
  name: string,
  background: string,
  foreground: string,
  detailColor?: string,
): Bank => ({
  id,
  name,
  background,
  foreground,
  mutedForeground: `${foreground}B3`,
  borderColor: `${foreground}24`,
  accentColor: background,
  ...(detailColor ? { detailColor } : {}),
});

export const BANKS: Record<BankSlug, Bank> = {
  nubank: bank("nubank", "Nubank", "#820AD1", "#F7EBFF"),
  mercado_pago: bank("mercado_pago", "Mercado Pago", "#009EE3", "#FFFFFF"),
  picpay: bank("picpay", "PicPay", "#11C76F", "#052E1A"),
  inter: bank("inter", "Inter", "#FF7A00", "#1F0F00"),
  meliuz: bank("meliuz", "Méliuz", "#E01053", "#FFF0F5"),
  caixa: bank("caixa", "Caixa", "#005CA9", "#FFFFFF", "#F39200"),
  banco_do_brasil: bank("banco_do_brasil", "Banco do Brasil", "#FCEC00", "#0038A8"),
  bradesco: bank("bradesco", "Bradesco", "#CC092F", "#FFF0F3"),
  itau: bank("itau", "Itaú", "#EC7000", "#002868"),
  santander: bank("santander", "Santander", "#EC0000", "#FFFFFF"),
  c6: bank("c6", "C6 Bank", "#1C1C1E", "#F5F4EF"),
  neon: bank("neon", "Neon", "#00B5E2", "#002642"),
  pagbank: bank("pagbank", "PagBank", "#00A859", "#042B18"),
  will: bank("will", "Will Bank", "#FFD900", "#121211"),
  btg: bank("btg", "BTG Pactual", "#0A1E38", "#DCEBFF"),
  xp: bank("xp", "XP", "#141416", "#FFCC00"),
  outro: bank("outro", "Outro banco", "#292826", "#FAF9F1", "#FF419D"),
};

export const BANK_LIST: Bank[] = BANK_SLUGS.map((slug) => BANKS[slug]);

export const getBank = (slug: string | null | undefined): Bank =>
  BANKS[(slug ?? "outro") as BankSlug] ?? BANKS.outro;
