import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

const packageJson = JSON.parse(read('package.json'));
const informacoesConta = read('src/components/Configuracoes/InformacoesConta.vue');
const usuarioService = read('src/services/UsuarioService.ts');
const preferenciasStore = read('src/stores/usuario-preferencias-store.ts');
const sessionManager = read('src/services/SessionManager.ts');
const mainLayout = read('src/layouts/MainLayout.vue');

// Script encadeado no npm test
assert.match(packageJson.scripts.test, /test:despesa-paga-mes-futuro/);
assert.equal(
  packageJson.scripts['test:despesa-paga-mes-futuro'],
  'node scripts/check-despesa-paga-mes-futuro.mjs',
);

// Card em Configurações → Conta
assert.match(informacoesConta, /Pagamento de despesas/);
assert.match(informacoesConta, /Permitir marcar despesas como pagas em meses futuros/);
assert.match(
  informacoesConta,
  /:model-value="preferenciasStore\.permitirMarcarComoPagaEmMesesFuturos"/,
);
assert.match(informacoesConta, /:disable="preferenciasStore\.carregando \|\| preferenciasStore\.salvando"/);
assert.match(
  informacoesConta,
  /@update:model-value="salvarPreferenciaDespesa"/,
);
assert.match(
  informacoesConta,
  /preferenciasStore\.atualizarPermitirMarcarComoPagaEmMesesFuturos\(novoValor\)/,
);
assert.match(informacoesConta, /Preferência de pagamento de despesas atualizada com sucesso!/);
assert.match(informacoesConta, /useUsuarioPreferenciasStore/);

// Contrato HTTP no UsuarioService
assert.match(usuarioService, /obterConfiguracaoDespesa/);
assert.match(usuarioService, /atualizarConfiguracaoDespesa/);
assert.match(usuarioService, /usuarios\/configuracoes\/despesas/);
assert.match(usuarioService, /permitirMarcarComoPagaEmMesesFuturos/);
assert.match(usuarioService, /axios\.get<DespesaConfiguracao>/);
assert.match(usuarioService, /axios\.put<DespesaConfiguracao>/);
assert.match(usuarioService, /handleErrorAxios\(error\)/);

// Store Pinia da preferência
assert.match(preferenciasStore, /defineStore\('usuario-preferencias'/);
assert.match(preferenciasStore, /const permitirMarcarComoPagaEmMesesFuturos = ref\(false\)/);
assert.match(preferenciasStore, /function reset\(\)/);
assert.match(preferenciasStore, /permitirMarcarComoPagaEmMesesFuturos\.value = false/);
assert.match(preferenciasStore, /minhaVersao !== versao/);
assert.match(preferenciasStore, /UsuarioService\.obterConfiguracaoDespesa\(\)/);
assert.match(
  preferenciasStore,
  /UsuarioService\.atualizarConfiguracaoDespesa\(valor\)/,
);

// Ciclo de sessão e carga no layout autenticado
assert.match(sessionManager, /useUsuarioPreferenciasStore/);
assert.match(sessionManager, /useUsuarioPreferenciasStore\(\)\.reset\(\)/);
assert.match(mainLayout, /useUsuarioPreferenciasStore/);
assert.match(mainLayout, /void usuarioPreferenciasStore\.carregarPreferencias\(\)/);

console.log('Despesa paga em mês futuro (S1 - preferência de conta): contratos validados.');
