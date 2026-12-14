<p align="center">
  <img src="docs/banner.png" alt="As contas? Deixa com o bills." width="100%" />
</p>

<h1 align="center">bills.</h1>

<p align="center">
  <strong>As contas? Deixa com o bills.</strong><br />
  <sub>As finanças da casa num app só: quem ganha, quem paga, quanto cada um deve e o que vence quando.</sub>
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-363636?style=flat-square&logo=react&logoColor=61DAFB" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-363636?style=flat-square&logo=typescript&logoColor=3178C6" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-363636?style=flat-square&logo=vite&logoColor=FFD62E" />
  <img alt="styled-components" src="https://img.shields.io/badge/styled--components-6-363636?style=flat-square&logo=styledcomponents&logoColor=DB7093" />
  <img alt="GSAP" src="https://img.shields.io/badge/GSAP-3-363636?style=flat-square&logo=greensock&logoColor=88CE02" />
  <img alt="PWA" src="https://img.shields.io/badge/PWA-instalável-FF3E9A?style=flat-square" />
</p>

---

## A história

Lá em casa, as contas viviam numa planilha. Ela funcionava, mas pedia atualização quase todo dia, tinha fórmula quebrada toda semana e ninguém sabia direito quem devia quanto para quem.

O **bills** nasceu para aposentar essa planilha. Ele faz as contas sozinho e mostra, mês a mês, quem está em dia, quem deve à casa e quem tem a receber. Sem fórmula, sem discussão no fim do mês.

## O que ele resolve

| | |
| --- | --- |
| **Resumo do mês** | Entradas, contas, dívidas e o saldo de cada morador num relance: *Em dia*, *Deve à casa* ou *A receber*. |
| **Rateio justo** | Cada um paga uma fatia das contas da casa proporcional ao que ganha no mês. Ganhou um extra? A divisão se ajusta. |
| **Contas** | Vencimento, status e quem pagou. Uma conta pode ser **"Só minha"** e fica fora da divisão. |
| **Entradas** | Salário, extras e vales, pessoais ou da casa. |
| **Dívidas e parcelas** | Parcelamentos como `3/10` seguem sozinhos para o mês seguinte. |
| **Assinaturas** | Streaming, academia e afins, divididos entre quem usa. |
| **A receber** | "Quem me deve" e vendas parceladas, com cobrança direto pelo WhatsApp. |
| **Compras** | Lista de mercado com custo estimado e real, no dinheiro ou no vale. |
| **Agenda** | Tudo o que vence, no formato de um calendário. |
| **Lembretes** | E-mail antes do vencimento e quando algo atrasa. |
| **Pix** | A chave Pix de quem recebe pela casa, pronta para copiar. |

## Feito para o celular

O bills é um PWA: abre no navegador e instala na tela inicial como um app. O visual segue a linguagem do iOS, com superfícies de vidro, cantos *squircle*, navegação inferior, *sheets* que sobem da base, gestos de deslizar nas linhas e animações suaves com GSAP. Tem tema claro e escuro, que acompanha o aparelho.

## Seus dados, protegidos

Dinheiro é assunto sério, então a segurança veio junto com o produto:

- **Sessão curta**: o acesso expira em 3 horas e o app sai sozinho.
- **Casa isolada**: cada pessoa só enxerga os dados da própria casa, e o que é pessoal fica só com o dono.
- **Senhas com hash** (bcrypt) e limite de tentativas contra força bruta.
- **Front blindado**: Content Security Policy, headers de proteção e sanitização de tudo o que é digitado.
- **Validação dupla**: o que o app envia, a API confere de novo.

## Por baixo do capô

| Front-end (este repositório) | Back-end ([bills-api](https://github.com/pepepepu/bills-api)) |
| --- | --- |
| React 19 + TypeScript | Node.js + Express 5 + TypeScript |
| Vite | Prisma + PostgreSQL (Neon) |
| styled-components com design system próprio | Zod para validação |
| React Router 7 | JWT, bcrypt, helmet e rate limit |
| GSAP e Phosphor Icons | E-mails de lembrete agendados |
| Hospedado na Vercel | Hospedado no Render |

<p align="center"><sub>Feito para nunca mais esquecer um boleto.</sub></p>
