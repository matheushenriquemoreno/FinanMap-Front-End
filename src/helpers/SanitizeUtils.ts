const MAPA_ESCAPE_HTML: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escapa caracteres especiais de HTML para prevenir XSS ao interpolar
 * textos dinâmicos em contextos renderizados como HTML.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  let texto: string;
  if (typeof value === 'string') {
    texto = value;
  } else if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    texto = `${value}`;
  } else if (typeof value === 'symbol') {
    texto = value.toString();
  } else {
    texto = JSON.stringify(value) ?? '';
  }

  return texto.replace(/[&<>"']/g, (char) => MAPA_ESCAPE_HTML[char] ?? char);
}

/**
 * Formata valores textuais exibidos pelo ApexCharts (legendas e tooltips)
 * garantindo que qualquer conteúdo vindo da API seja escapado contra XSS.
 */
export function formatarTextoSeguroApexCharts(value: unknown): string {
  return escapeHtml(value);
}

/**
 * Retorna formatadores seguros padrão reutilizáveis para legendas e tooltips
 * do ApexCharts, evitando replicar lógica de sanitização em cada gráfico.
 */
export function criarFormatadoresSegurosApexCharts() {
  return {
    legendFormatter: (value: string) => formatarTextoSeguroApexCharts(value),
    tooltipXFormatter: (value: number | string) => formatarTextoSeguroApexCharts(value),
    tooltipYTitleFormatter: (seriesName: string) => formatarTextoSeguroApexCharts(seriesName),
  };
}
