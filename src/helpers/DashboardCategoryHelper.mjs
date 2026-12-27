export const MAX_CATEGORIAS_VISIVEIS = 5;

const MESES_CURTOS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

const ROTULOS_TIPO = {
  Rendimento: 'Rendimentos',
  Despesa: 'Despesas',
  Investimento: 'Investimentos',
};

const COR_DESTAQUE_POR_TIPO = {
  light: {
    Rendimento: '#16a34a',
    Despesa: '#dc2626',
    Investimento: '#0284c7',
  },
  dark: {
    Rendimento: '#22c55e',
    Despesa: '#ef4444',
    Investimento: '#38bdf8',
  },
};

const ESCALA_NEUTRA = {
  light: ['#64748b', '#94a3b8', '#b8c2d0', '#d5dce6', '#e2e8f0'],
  dark: ['#94a3b8', '#738096', '#566275', '#404a5c', '#323a49'],
};

/**
 * Normaliza, filtra valores positivos, ordena decrescentemente e agrupa o excedente em "Outras".
 * @param {Array<{ categoria: string, valor: number, tipo?: string, percentual?: number | null }>} itens
 * @param {{ maxVisiveis?: number }} [opcoes]
 */
export function prepararCategoriasDashboard(itens, opcoes = {}) {
  const maxVisiveis = Math.max(2, Number(opcoes.maxVisiveis) || MAX_CATEGORIAS_VISIVEIS);
  const listaBruta = Array.isArray(itens) ? itens : [];

  const validos = listaBruta
    .map((item) => ({
      categoria: String(item?.categoria ?? '').trim() || 'Sem categoria',
      valor: Number(item?.valor) || 0,
    }))
    .filter((item) => Number.isFinite(item.valor) && item.valor > 0)
    .sort((a, b) => {
      if (b.valor !== a.valor) return b.valor - a.valor;
      return a.categoria.localeCompare(b.categoria, 'pt-BR');
    });

  const total = validos.reduce((acc, item) => acc + item.valor, 0);

  if (validos.length === 0 || total <= 0) {
    return {
      total: 0,
      totalCategorias: 0,
      todas: [],
      exibidas: [],
      restantes: [],
      temOutras: false,
    };
  }

  const todas = validos.map((item, indice) => ({
    id: `cat-${indice}-${item.categoria}`,
    categoria: item.categoria,
    valor: item.valor,
    percentual: (item.valor / total) * 100,
    isOutras: false,
    quantidadeAgrupada: 1,
  }));

  if (todas.length <= maxVisiveis) {
    return {
      total,
      totalCategorias: todas.length,
      todas,
      exibidas: todas,
      restantes: [],
      temOutras: false,
    };
  }

  const principais = todas.slice(0, maxVisiveis - 1);
  const restantes = todas.slice(maxVisiveis - 1);
  const valorOutras = restantes.reduce((acc, item) => acc + item.valor, 0);
  const percentualOutras = (valorOutras / total) * 100;

  const exibidas = [
    ...principais,
    {
      id: '__outras__',
      categoria: 'Outras',
      valor: valorOutras,
      percentual: percentualOutras,
      isOutras: true,
      quantidadeAgrupada: restantes.length,
    },
  ];

  return {
    total,
    totalCategorias: todas.length,
    todas,
    exibidas,
    restantes,
    temOutras: true,
  };
}

/**
 * Retorna a paleta monocromática elegante: 1ª categoria em destaque semântico + escala neutra graduada.
 * @param {string} tipo
 * @param {boolean} isDark
 * @param {number} quantidade
 * @returns {string[]}
 */
export function obterPaletaCategorias(tipo, isDark, quantidade) {
  const modo = isDark ? 'dark' : 'light';
  const corLider = COR_DESTAQUE_POR_TIPO[modo][tipo] ?? (isDark ? '#4f7cff' : '#2563eb');
  const neutros = ESCALA_NEUTRA[modo];
  const cores = [];

  for (let i = 0; i < quantidade; i += 1) {
    if (i === 0) {
      cores.push(corLider);
    } else {
      const idxNeutro = Math.min(i - 1, neutros.length - 1);
      cores.push(neutros[idxNeutro]);
    }
  }

  return cores;
}

/**
 * Formata valores monetários em Real brasileiro (pt-BR).
 * @param {number} valor
 * @returns {string}
 */
export function formatarMoedaBRL(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return 'R$ 0,00';
  return numero.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Formata valores monetários de forma compacta para espaços restritos (ex.: centro de gráfico com milhões).
 * @param {number} valor
 * @returns {string}
 */
export function formatarMoedaCompactaBRL(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return 'R$ 0,00';
  const abs = Math.abs(numero);

  if (abs >= 1_000_000_000) {
    return `R$ ${(numero / 1_000_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} bi`;
  }
  if (abs >= 1_000_000) {
    return `R$ ${(numero / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`;
  }
  if (abs >= 100_000) {
    return `R$ ${(numero / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
  }

  return formatarMoedaBRL(numero);
}

/**
 * Formata percentuais com 1 casa decimal quando abaixo de 10% (ex.: 7,4%) e inteiro quando >= 10% (ex.: 53%).
 * @param {number} percentual
 * @returns {string}
 */
export function formatarPercentual(percentual) {
  const numero = Number(percentual);
  if (!Number.isFinite(numero) || numero <= 0) return '0%';
  if (numero < 0.1) return '<0,1%';
  if (numero < 10) {
    const arredondado = Math.round(numero * 10) / 10;
    if (arredondado >= 10) return '10%';
    const texto = Number.isInteger(arredondado)
      ? String(arredondado)
      : arredondado.toFixed(1).replace('.', ',');
    return `${texto}%`;
  }
  return `${Math.round(numero)}%`;
}

/**
 * Formata o período ativo da dashboard para subtítulos dos cards.
 * @param {number} mesInicial
 * @param {number} anoInicial
 * @param {number} mesFinal
 * @param {number} anoFinal
 * @returns {string}
 */
export function formatarPeriodoCurto(mesInicial, anoInicial, mesFinal, anoFinal) {
  const nomeIni = MESES_CURTOS[(Number(mesInicial) || 1) - 1] ?? 'Jan';
  const nomeFim = MESES_CURTOS[(Number(mesFinal) || 1) - 1] ?? 'Jan';

  if (mesInicial === mesFinal && anoInicial === anoFinal) {
    return `${nomeIni} ${anoInicial}`;
  }
  if (anoInicial === anoFinal) {
    return `${nomeIni} – ${nomeFim} ${anoInicial}`;
  }
  return `${nomeIni} ${anoInicial} – ${nomeFim} ${anoFinal}`;
}

/**
 * Retorna o rótulo plural em português para o tipo de categoria.
 * @param {string} tipo
 * @returns {string}
 */
export function obterRotuloTipoCategoria(tipo) {
  return ROTULOS_TIPO[tipo] ?? 'Categorias';
}

/**
 * Converte coordenadas polares (graus com 0° às 3h e -90° às 12h) para cartesianas SVG.
 * @param {number} cx
 * @param {number} cy
 * @param {number} raio
 * @param {number} anguloGraus
 */
export function polarParaCartesiano(cx, cy, raio, anguloGraus) {
  const rad = (anguloGraus * Math.PI) / 180;
  return {
    x: cx + raio * Math.cos(rad),
    y: cy + raio * Math.sin(rad),
  };
}

/**
 * Gera o path SVG de um arco circular no sentido horário.
 * @param {number} cx
 * @param {number} cy
 * @param {number} raio
 * @param {number} anguloInicio
 * @param {number} anguloFim
 * @returns {string}
 */
export function descreverArcoSvg(cx, cy, raio, anguloInicio, anguloFim) {
  const delta = anguloFim - anguloInicio;
  if (delta <= 0) return '';

  const anguloSeguro = Math.min(delta, 359.99);
  const inicio = polarParaCartesiano(cx, cy, raio, anguloInicio);
  const fim = polarParaCartesiano(cx, cy, raio, anguloInicio + anguloSeguro);
  const largeArcFlag = anguloSeguro > 180 ? 1 : 0;

  return `M ${inicio.x.toFixed(2)} ${inicio.y.toFixed(2)} A ${raio.toFixed(2)} ${raio.toFixed(2)} 0 ${largeArcFlag} 1 ${fim.x.toFixed(2)} ${fim.y.toFixed(2)}`;
}

/**
 * Calcula geometria dos anéis concêntricos de 270° (estilo Q4 goals: de 12h até 9h no sentido horário).
 * @param {Array<{ id: string, categoria: string, valor: number, percentual: number }>} itens
 * @param {{ cx?: number, cy?: number, raioExterno?: number, passoRaio?: number, anguloInicio?: number, anguloTotal?: number }} [config]
 */
export function calcularAneisRadiais(itens, config = {}) {
  const cx = config.cx ?? 126;
  const cy = config.cy ?? 126;
  const raioExterno = config.raioExterno ?? 102;
  const passoRaio = config.passoRaio ?? 14;
  const anguloInicio = config.anguloInicio ?? -90;
  const anguloTotal = config.anguloTotal ?? 270;

  return itens.map((item, indice) => {
    const raio = Math.max(24, raioExterno - indice * passoRaio);
    const percentualClamped = Math.max(0, Math.min(100, Number(item.percentual) || 0));
    // Garante um arco mínimo visível (ponto arredondado) para categorias pequenas > 0%
    const anguloPreenchido =
      percentualClamped > 0 ? Math.max(1.5, (percentualClamped / 100) * anguloTotal) : 0;

    return {
      ...item,
      indice,
      raio,
      trilhoPath: descreverArcoSvg(cx, cy, raio, anguloInicio, anguloInicio + anguloTotal),
      progressoPath: descreverArcoSvg(cx, cy, raio, anguloInicio, anguloInicio + anguloPreenchido),
      labelX: cx - 10,
      labelY: cy - raio,
    };
  });
}

/**
 * Calcula fatias do gráfico donut (estilo Revenue by channel) com gaps nítidos entre fatias.
 * @param {Array<{ id: string, categoria: string, valor: number, percentual: number, isOutras?: boolean, quantidadeAgrupada?: number }>} itens
 * @param {{ cx?: number, cy?: number, raio?: number, gapGraus?: number }} [config]
 * @returns {Array<{ id: string, categoria: string, valor: number, percentual: number, isOutras?: boolean, quantidadeAgrupada?: number, indice: number, isCirculoCompleto: boolean, path: string, anguloMedio: number }>}
 */
export function calcularFatiasDonut(itens, config = {}) {
  const cx = config.cx ?? 110;
  const cy = config.cy ?? 110;
  const raio = config.raio ?? 82;
  const gapGraus = itens.length > 1 ? (config.gapGraus ?? 2.4) : 0;

  if (!itens.length) return [];

  const unico = itens[0];
  if (itens.length === 1 && unico) {
    return [
      {
        id: unico.id,
        categoria: unico.categoria,
        valor: unico.valor,
        percentual: unico.percentual,
        isOutras: Boolean(unico.isOutras),
        quantidadeAgrupada: unico.quantidadeAgrupada ?? 1,
        indice: 0,
        isCirculoCompleto: true,
        path: '',
        anguloMedio: 0,
      },
    ];
  }

  // Reserva um arco mínimo legível para fatias muito pequenas sem distorcer a soma de 360°
  const anguloMinimo = 3.2;
  const pesosBrutos = itens.map((item) => Math.max(0, Number(item.percentual) || 0));
  const somaPesos = pesosBrutos.reduce((acc, v) => acc + v, 0) || 100;
  const angulos = pesosBrutos.map((p) => (p / somaPesos) * 360);

  let deficit = 0;
  const ajustados = angulos.map((ang) => {
    if (ang > 0 && ang < anguloMinimo) {
      deficit += anguloMinimo - ang;
      return anguloMinimo;
    }
    return ang;
  });

  if (deficit > 0) {
    const somaMaiores = ajustados.reduce((acc, ang) => (ang > anguloMinimo ? acc + ang : acc), 0);
    if (somaMaiores > deficit) {
      for (let i = 0; i < ajustados.length; i += 1) {
        if (ajustados[i] > anguloMinimo) {
          ajustados[i] -= (ajustados[i] / somaMaiores) * deficit;
        }
      }
    }
  }

  let cursor = -90;

  return itens.map((item, indice) => {
    const anguloFatia = ajustados[indice];
    const gapEfetivo = Math.min(gapGraus, anguloFatia * 0.45);
    const inicio = cursor + gapEfetivo / 2;
    const fim = cursor + anguloFatia - gapEfetivo / 2;
    const anguloMedio = cursor + anguloFatia / 2;
    cursor += anguloFatia;

    return {
      ...item,
      indice,
      isCirculoCompleto: false,
      path: descreverArcoSvg(cx, cy, raio, inicio, Math.max(inicio + 0.6, fim)),
      anguloMedio,
    };
  });
}
