<div align="center">
 
<img src="docs/banner.png" alt="As contas? Deixa com o bills." width="100%" />
 
# bills.
### **As contas? Deixa com o bills.**
 
![Rateio](https://img.shields.io/badge/RATEIO-PROPORCIONAL_%C3%80_RENDA-363636?style=for-the-badge&labelColor=363636)
![Tema](https://img.shields.io/badge/TEMA-CLARO_%2B_ESCURO-363636?style=for-the-badge&labelColor=363636)
![Sessão](https://img.shields.io/badge/SESS%C3%83O-3_HORAS-363636?style=for-the-badge&labelColor=363636)
![PWA](https://img.shields.io/badge/PWA-INSTAL%C3%81VEL-FF3E9A?style=for-the-badge&labelColor=363636)
 
[Repositório da API](https://github.com/pepepepu/bills-api) · [Portfólio](https://ippod.vercel.app)
 
<p align="center">
  <i>"As finanças da casa num app só: quem ganha, quem paga, quanto cada um deve e o que vence quando."</i>
</p>
 
</div>
 
---
 
## 🧾 01. ADEUS, PLANILHA // O PROJETO
 
Lá em casa, as contas viviam numa planilha. Ela funcionava, mas pedia atualização quase todo dia, tinha fórmula quebrada toda semana e ninguém sabia direito quem devia quanto para quem.
 
O **bills.** nasceu para aposentar essa planilha. Ele faz as contas sozinho e mostra, mês a mês, quem está em dia, quem deve à casa e quem tem a receber. Sem fórmula, sem discussão no fim do mês.
 
Este repositório é a interface. O motor que faz o rateio e envia os lembretes está em [bills-api](https://github.com/pepepepu/bills-api).
 
---
 
## ⚡ 02. O MÊS INTEIRO // FUNCIONALIDADES
 
* **Resumo do Mês:** Entradas, contas, dívidas e o saldo de cada morador num relance: *Em dia*, *Deve à casa* ou *A receber*.
* **Rateio Justo:** Cada um paga uma fatia das contas da casa proporcional ao que ganha no mês. Ganhou um extra? A divisão se ajusta, centavo por centavo. A tela **Rateio** mostra a parte de cada pessoa, o que ela já pagou e quem paga quem. Cada acerto feito fica registrado, e mudar a renda hoje não altera os meses antigos. A renda dos outros não aparece, mas pode ser deduzida pela divisão.
* **Contas:** Vencimento, status e quem pagou.
* **Entradas:** Salário, extras e vales, pessoais ou da casa.
* **Dívidas e Parcelas:** Parcelamentos como `3/10` seguem sozinhos para o mês seguinte.
* **Assinaturas:** Streaming, academia e afins, divididos entre quem usa.
* **A Receber:** "Quem me deve" e vendas parceladas.
* **Gastos:** Cada gasto do dia a dia no dia em que aconteceu, com total por dia, categoria, quem pagou e a forma de pagamento: dinheiro, vale ou cartão.
* **Cartões:** A fatura em aberto com todos os lançamentos, a que vence no mês e o limite de hoje. Pagou a mais? Você escolhe se vira crédito ou se quita compras que não registrou.
  * **Extrato da fatura:** Gastos, assinaturas, contas, dívidas, crédito anterior e pagamentos, com a conta que fecha o total.
  * **Pagar com dinheiro emprestado:** O pagamento não sai do seu dinheiro, e a dívida é criada com a data de devolução.
  * **Arquivar:** O cartão sai de uso sem perder as faturas antigas.
* **Demonstração:** Na tela de entrada, *Ver demonstração* abre uma casa fictícia, só para leitura e sem criar conta.
* **Calculadora:** Simula gastos sobre o que sobra do mês. Disponível no computador.
* **Agenda & Lembretes:**
  * **Agenda:** Tudo o que vence, no formato de um calendário. A fatura do cartão abre o extrato completo.
  * **Lembretes:** E-mail antes do vencimento e quando algo atrasa.
* **Feito para o Celular:** O visual segue a linguagem do iOS, com superfícies de vidro, cantos *squircle*, navegação inferior, *sheets* que sobem da base e animações suaves. Os temas claro e escuro acompanham o aparelho.
 
---
 
## 🎛️ 03. CONTROLES & NAVEGAÇÃO
 
| Ação | Como fazer | O que acontece |
| :--- | :---: | :--- |
| **Instalar o app** | Adicionar à tela inicial pelo navegador | O bills. abre como um app |
| **Trocar de seção** | Navegação inferior | Abre a área escolhida |
| **Agir sobre um item** | Deslizar a linha | Atalho por gesto direto na lista |
| **Ver de onde vem a fatura** | Tocar na fatura, na *Agenda* ou em *Cartões* | O extrato abre com cada grupo detalhado |
| **Ocultar valores** | Tocar no olho, no topo | Os valores aparecem como `R$ ****` |
| **Tirar uma conta do rateio** | Marcar como *Só minha* | A conta fica fora da divisão |
| **Cobrar quem me deve** | WhatsApp, em *A receber* | A cobrança segue direto pela conversa |
| **Pagar quem recebe pela casa** | Copiar a chave Pix | A chave fica pronta para colar no banco |
 
---
 
## 🛡️ 04. SEGURANÇA & CUIDADO TÉCNICO
 
1. **Sessão curta:** O acesso expira em 3 horas e o app sai sozinho.
2. **Casa isolada:** Cada pessoa só enxerga os dados da própria casa, e o que é pessoal fica só com o dono. A renda e o e-mail dos outros moradores não aparecem, mas a renda pode ser deduzida pela proporção da divisão.
3. **Senhas protegidas:** Hash com bcrypt e limite de tentativas contra força bruta.
4. **Front blindado:** Content Security Policy, headers de proteção e sanitização de tudo o que é digitado.
5. **Validação dupla:** O que o app envia, a API confere de novo.
6. **Sem pagamento em dobro:** Cada pagamento de fatura leva uma chave única, então um toque repetido ou uma conexão ruim não registra duas vezes.
7. **Erros à vista:** Quando algo não carrega, a tela avisa e oferece *Tentar de novo*.
 
---
 
## 🛠️ 05. ESPECIFICAÇÕES TÉCNICAS // TECH STACK
 
* **Core:** React 19 + TypeScript 6 + Vite 8
* **Motion:** Motion 15
* **Estilização:** styled-components 6 com design system próprio + Phosphor Icons
* **Rotas:** React Router 7
* **Back-end:** Node.js + Express 5 + Prisma + PostgreSQL (Neon), em [bills-api](https://github.com/pepepepu/bills-api)
* **Instalação & Deploy:** PWA + Vercel (front-end) + Render (API)
 
---
 
## 🔒 06. LICENÇA & DIREITOS AUTORAIS
 
Este código e o projeto estão disponíveis apenas para visualização e avaliação de portfólio. **Todos os direitos são reservados a Pedro Paulo (2026).**
 
Sem autorização prévia e por escrito, **não é permitido**:
 
* Copiar, clonar, espelhar ou redistribuir o código, o layout, a direção de arte ou os assets;
* Modificar ou criar versões derivadas e templates a partir do projeto;
* Publicar ou hospedar o projeto, no todo ou em parte, para uso pessoal ou comercial.
 
**Pull Requests, issues e contribuições externas não são aceitos.**
 
---
 
<div align="center">
 
**Designed & Engineered by Pedro Paulo (Pepe) in Sergipe, Brazil**  
`Feito para nunca mais esquecer um boleto.`
 
[![GitHub](https://img.shields.io/badge/GITHUB-pepepepu-FF3E9A?style=flat-square&logo=github&logoColor=white&labelColor=363636)](https://github.com/pepepepu)
[![LinkedIn](https://img.shields.io/badge/LINKEDIN-pp--oliveira-FF3E9A?style=flat-square&labelColor=363636)](https://www.linkedin.com/in/pp-oliveira/)
[![E-mail](https://img.shields.io/badge/EMAIL-pedropaulo127oliveira%40gmail.com-FF3E9A?style=flat-square&logo=gmail&logoColor=white&labelColor=363636)](mailto:pedropaulo127oliveira@gmail.com)
 
</div>
 
