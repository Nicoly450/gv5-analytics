// Explicações dos indicadores (RN-20 e fórmulas da Seção 5.3).
// Cada texto descreve o cálculo feito pela API ou pela própria tela.
export const dicas: Record<string, string> = {
  // Marketing
  "ROAS":
    "Retorno sobre o investimento em anúncios: quanto de receita foi gerado para cada real investido. Cálculo: receita atribuída ÷ investimento.",
  "CTR":
    "Taxa de cliques: porcentagem das impressões que resultaram em cliques. Cálculo: cliques ÷ impressões × 100.",
  "CPC":
    "Custo por clique: valor médio investido para obter cada clique. Cálculo: investimento ÷ cliques.",
  "CPA":
    "Custo por aquisição: custo médio para obter cada conversão. Cálculo: investimento ÷ conversões.",
  "CPM":
    "Custo por mil impressões: investimento necessário para obter mil exibições. Cálculo: investimento ÷ impressões × 1.000.",
  "Taxa de conversão":
    "Porcentagem dos cliques que resultaram em conversão. Cálculo: conversões ÷ cliques × 100.",
  "Receita atribuída":
    "Receita registrada como resultado das campanhas. É a receita dos clientes anunciantes, não o faturamento da GV5.",
  "Impressões":
    "Quantidade de vezes que os anúncios foram exibidos.",

  // Financeiro
  "Faturamento":
    "Soma das mensalidades pelo mês de competência, pagas ou não.",
  "Contas a receber":
    "Mensalidades ainda não pagas: pendentes mais atrasadas.",
  "Contas a pagar":
    "Despesas ainda não pagas: pendentes mais atrasadas.",
  "Resultado por competência":
    "Faturamento menos despesas, considerando o mês a que cada valor pertence, mesmo que ainda não tenha sido pago.",
  "Entradas de caixa":
    "Mensalidades efetivamente recebidas, pela data do pagamento.",
  "Saídas de caixa":
    "Despesas efetivamente pagas, pela data do pagamento.",
  "Fluxo de caixa líquido":
    "Entradas de caixa menos saídas de caixa no período.",
  "Inadimplência por valor":
    "Parte do faturamento que está vencida e não foi paga. Cálculo: mensalidades em atraso ÷ faturamento × 100.",
  "Mensalidade média":
    "Valor médio das mensalidades do período. Cálculo: faturamento ÷ quantidade de mensalidades.",
  "Competência e caixa":
    "Competência considera o mês a que o valor pertence. Caixa considera a data em que o dinheiro entrou ou saiu.",
  "A vencer":
    "Mensalidades ainda não pagas e dentro do prazo de vencimento.",

  // Comercial e estratégia
  "Valor mensal em negociação":
    "Soma dos valores mensais propostos nas oportunidades abertas.",
  "Taxa de sucesso":
    "Porcentagem dos negócios encerrados que foram ganhos. Cálculo: ganhos ÷ (ganhos + perdidos) × 100.",
  "Negócios estagnados":
    "Oportunidades abertas sem nenhuma atualização há mais de 7 dias.",
  "Faturamento projetado":
    "Estimativa para o mês atual: média do faturamento dos três meses encerrados anteriores.",
  "Atingimento":
    "Quanto da meta foi alcançado. Cálculo: realizado ÷ meta × 100.",

  // Tarefas
  "Taxa de conclusão":
    "Porcentagem das tarefas do responsável que foram concluídas. Cálculo: concluídas ÷ total × 100.",
  "Tarefas atrasadas":
    "Tarefas não concluídas com prazo anterior à data de hoje.",
};
