# SMART 4.0 — Grupo 5 · Processamento de Expedição e OEE.

Para validar na bancada, começar pelo [roteiro de validação](docs/estabilizacao-sprint3/04-ROTEIRO-BANCADA-25-11.md), preparado em 25/11/2026. O [relatório de estabilização](docs/estabilizacao-sprint3/01-RELATORIO-IMPLEMENTACAO.md), os [resultados dos testes](docs/estabilizacao-sprint3/05-RESULTADOS-DOS-TESTES.md) e a [validação pelo Wi-Fi](docs/estabilizacao-sprint3/07-VALIDACAO-WIFI-BANCADA.md) registram o escopo verificado e as pendências de integração.

A entrega reúne a biblioteca TypeScript da **Sprint 2** e o painel de expedição e OEE da **Sprint 3**. A biblioteca valida e deduplica eventos. O painel exibe OEE completo, PPM, fluxo de peças por etapa, produção aprovada e rejeitada, magazine 3 × 4, comparação com o gestor e reset auditável.

Para a Sprint 3, a referência principal é o material de aula externo `Sprint3_Grupo5.pdf`, especialmente pp. 5–9. O [guia da Sprint 3](FrontEnd/docs/SPRINT3-EXPEDICAO.md) registra fórmulas e contrato proposto. As orientações históricas de entrega sem tela se referem à Sprint 2.

## Painel da Sprint 3

```sh
npm --prefix FrontEnd run dev -- --host 127.0.0.1 --port 8084 --strictPort
```

Abra `http://127.0.0.1:8084/` ou `/sprint3.html`. A chave de simulação aparece somente no desenvolvimento. No modo real, o painel aguarda eventos do App Shell e mantém N/D sem dados suficientes. Capacidade nominal, critério de qualidade e fonte são fornecidos por `estacoes.expedicao.criterios`, sem valores industriais padrão. A produção recusa origem simulada.

```sh
npm run build:release
npm run preview:release
```

Abra `http://127.0.0.1:4173/sprint3.html` ou `/`. O build oficial inclui a interface e o módulo ESM em `release/assets/sprint3-module.js`, além da biblioteca e dos fluxos da Sprint 2. O painel publicado não acessa a rede local nem abre WebSocket. No painel standalone de desenvolvimento, **Ler bancada N2** consulta o Node-RED por GET. O Vite em `--mode bancada` inicia essa consulta automaticamente. As observações permanecem na seção de dados da operação.

Para montar este painel no Shell do Elias, siga a [integração com o App Shell do Grupo 1](#integração-com-o-app-shell-do-grupo-1).

Os PDFs adicionais esclareceram o barramento `smart40:telemetria`, o broker WSS do Caminho A e a API MES. A [análise dos PDFs](ANALISE-PDFS-SPRINT2.md) registra as compatibilidades, os erros encontrados e as correções. A [API MES opcional](integration/api-mes/README.md) já implementa os cinco eventos, sem alterar a biblioteca sem tela.

A [conexão com a bancada](CONEXAO-BANCADA.md) foi verificada pela rede Smart 4.0: Node-RED 3.0.2, leitura S7 online e API de ordens acessível. `npm run plant:inspect` repete a inspeção em modo de leitura. O mapa real está em `integration/plant/n2-expedition-tags.json`; o adaptador resolve o número de OP do CLP pelo código/trackingCode, sem confundi-lo com o id da API.

## Executar e verificar

Na raiz, com Node.js 22.18+ (Node 24+ para a demonstração Vite):

```sh
npm ci
npm --prefix FrontEnd ci
npm test
npm run test:e2e
npm run build:release
npx playwright install chromium
npm run test:browser
```

No PowerShell com scripts bloqueados, use `npm.cmd`. O teste integrado cria brokers locais, executa o **Node-RED real**, valida TLS/autenticação em uma nuvem simulada, entrega eventos ao Shell e verifica persistência após reinício. Não acessa a bancada ou brokers públicos.

`release/` contém `processing/index.js`, declarações TypeScript, `manifest.json`, `flows.local.json`, `flows.cloud.json`, `index.html`, `sprint3.html` e os assets da Sprint 3. O nome e o export principal do pacote de processamento foram preservados. `manifest.sprint3` descreve o módulo visual. A seleção de assets pelo manifesto Vite exclui a demonstração simulada anterior. `npm run verify:release` verifica imports, arquivos esperados e exclusão de arquivos locais. Publique o diretório inteiro, pois o módulo importa chunks com nomes gerados.

Os fluxos exportados usam `functionGlobalContext.expedition`, configurado por `integration/node-red/start.mjs`. Para importá-los em outra instalação Node-RED, é necessário instalar a biblioteca e portar esse contexto de execução.

## Integração com o App Shell do Grupo 1

1. Na raiz do repositório G5, gere a distribuição com `npm run build:release` e sirva todo o diretório `release/`. O módulo ESM e os chunks apontados por ele precisam estar acessíveis na mesma publicação.
2. No Shell, aponte a rota `/expedicao` para `<URL-do-release>/assets/sprint3-module.js`. Encaminhe `bootstrap`, `mount({ domElement, onReset? })` e `unmount` ao módulo. Na revisão de referência do G1, a entrada local de `@smart40/expedicao-oee` tem prioridade e ainda aponta para o protótipo. O guia descreve como trocar essa entrada.
3. Mantenha a conexão WebSocket no Shell e publique a telemetria e o estado da conexão no barramento. O painel escuta `smart40:telemetria`, `smart40:expedition:telemetry` e `smart40:connection.state`. Para preencher os gráficos, forneça eventos de peças e movimentações ou contadores de produção, conforme o contrato. O OEE também precisa dos tempos da janela, da capacidade nominal e do critério de inspeção.
4. Valide primeiro com o replay sintético do guia, que deve mostrar **70% de OEE**. Em seguida, teste a rota no Shell com a telemetria da bancada. A montagem entre origens, o replay e o reset passaram em um host isolado. A validação com produção real continua pendente.

O [guia do Grupo 1](docs/estabilizacao-sprint3/03-INTEGRACAO-GRUPO1.md) tem exemplos de montagem, payloads e critérios de aceite. O diagnóstico **Ler bancada N2** pertence ao painel standalone de desenvolvimento. No Shell, a fonte dos gráficos é o barramento.

### Biblioteca de processamento da Sprint 2

Importe `FrontEnd/src/processing/index.ts` no monorepo, instale `release/` como pacote local ou hospede seus arquivos ESM. A importação não abre sockets nem registra listeners.

```ts
import {
  createExpeditionProcessor, attachExpeditionToShell,
  dispatchSmart40Telemetry, EXPEDITION_CONNECTION_EVENT,
  EXPEDITION_METRICS_EVENT,
} from '@smart40/expedition-processing';

const processor = createExpeditionProcessor({
  unitId: 'UNIDADE-SP', assetId: 'N2-EXPEDICAO', origin: 'medido',
  productionMode: 'pieces',
  // O Shell fornece armazenamento durável por ativo e origem:
  // storage: { load: () => checkpoint, save: serialized => persist(serialized) },
});
window.addEventListener(EXPEDITION_METRICS_EVENT, event => {
  const snapshot = (event as CustomEvent).detail;
  console.log(snapshot.totalProduced, snapshot.oee, snapshot.ppm);
});
const binding = attachExpeditionToShell({ target: window, processor });

// Nos callbacks da conexão central JÁ pertencente ao Shell:
// onmessage: dispatchSmart40Telemetry(window, data);
// onopen: window.dispatchEvent(new CustomEvent(EXPEDITION_CONNECTION_EVENT,
//   { detail: 'CONNECTED' }));
// onclose/onerror: idem com 'DISCONNECTED'.
// Ao desmontar: binding.dispose();
```

`storage.save` é síncrono e deve concluir antes da confirmação. Sem armazenamento fornecido pelo hospedeiro, o estado é apenas de memória. O runtime Node-RED usa arquivo com escrita atômica. Checkpoint inválido gera erro e é preservado, sem retorno silencioso a mocks.

O contrato está em [contracts.ts](FrontEnd/src/processing/contracts.ts), as regras em [processor.ts](FrontEnd/src/processing/processor.ts) e os eventos em [appShell.ts](FrontEnd/src/processing/appShell.ts). O JSON v1 e os nomes de eventos são uma **proposta implementada e testada**, ainda sujeita à confirmação do Grupo 1 e da automação.

O nome global `smart40:telemetria` está documentado nos PDFs; a extensão v1 de eventos continua sujeita a acordo. Para snapshots legados, `attachExpeditionToShell` aceita `projectTelemetry: { unitId, assetId, origin, quality, counterEpoch? }`. A qualidade da fonte precisa ser declarada explicitamente, e contadores exigem `productionMode: 'counters'` e época conhecida. Snapshots de magazine/estado não geram produção fictícia. `snapshot.oeeSimplified` entrega a fórmula de FFE p.9 (qualidade); `snapshot.oee` entrega D×P×Q quando houver insumos.

## Node-RED, MQTT e nuvem

```mermaid
flowchart LR
  PLC[CLP · leitura pela automação] --> N[Node-RED · normalização JSON v1]
  N --> M[MQTT local · QoS 1]
  M --> G[Fluxo de referência · processamento]
  G --> C[MQTT nuvem · TLS e autenticação]
  G --> W[WebSocket · eventos ou resultados]
  W --> S[App Shell · Grupo 1]
  S --> P[Biblioteca Grupo 5 · sem tela]
  P --> R[Indicadores para Grupo 1]
```

O fluxo inclui um processador no gateway para execução independente e validação. Na turma, o Grupo 1 pode executar a biblioteca com os eventos ou consumir os resultados prontos do gateway. Não deve somar os dois. Cada instância é exclusiva para uma unidade, ativo e origem.

Copie `integration/node-red/.env.example` para `.env` **na mesma pasta** e configure localmente. Com um broker MQTT disponível:

```sh
npm run build
npm run node-red
```

Com Docker, após criar o `.env`, execute `docker compose up --build -d`. O Compose inclui Mosquitto e Node-RED, volumes persistentes e portas publicadas somente em localhost. A configuração anônima do Mosquitto serve à demonstração local; o broker da turma deve usar autenticação e ACL próprias.

| Recurso | Endereço padrão |
| --- | --- |
| Diagnóstico | `http://127.0.0.1:1880/health` |
| Editor, se habilitado | `http://127.0.0.1:1880/red` |
| Eventos para a conexão central do Shell | `ws://127.0.0.1:1880/ws/telemetry` |
| Resultados `{type: "expedition.metrics", data: snapshot}` | `ws://127.0.0.1:1880/ws/expedition` |
| MQTT de entrada | `smart40/UNIDADE-SP/N2-EXPEDICAO/telemetry` |
| MQTT de resultados | `smart40/UNIDADE-SP/N2-EXPEDICAO/metrics` |

Resultados MQTT usam retained; eventos de peças não. O Shell verifica `computedAt`, observa desconexões e mantém checkpoint. O WebSocket de eventos é ao vivo e não reproduz histórico para clientes novos. Para retomada completa, consuma snapshots do processador persistido do gateway ou combine replay com o Grupo 1.

Para demonstração, use `DATA_ORIGIN=simulado` no `.env`, inicie o runtime e execute `npm run demo:mqtt` em outro terminal. Serão enviadas duas peças, uma duplicata intencional e as etapas de uma saída. A origem `medido` recusa eventos simulados; não misture simulação e produção no mesmo checkpoint.

O armazenamento padrão separa unidade, ativo, origem e modo em subpastas de `integration/node-red/data/`. Se definir `NODE_RED_DATA_DIR`, use um diretório exclusivo para cada instância.

Quando houver broker de nuvem, preencha `MQTT_CLOUD_HOST`, `MQTT_CLOUD_USERNAME`, `MQTT_CLOUD_PASSWORD` no **ambiente do Node-RED** e use `MQTT_CLOUD_ENABLED=true`. A porta padrão é 8883, com verificação de certificado e hostname. A ponte envia telemetria/resultados local → nuvem, sem assinar de volta os próprios tópicos. Credenciais não entram no frontend ou nos arquivos versionados. `/health` informa o estado da nuvem. Clientes do Grupo 1 precisam de credenciais próprias de leitura; no navegador, MQTT exige o endpoint WSS do broker.

A automação conecta sua leitura ao Link In **“Entrada da automação: JSON v1 normalizado”**. Os novos PDFs propõem S7 e trazem endereços DB1 ilustrativos; o mapa do programa real e a configuração de acesso ao CLP ainda precisam ser homologados. Os exemplos não foram usados para acessar a bancada.

Para o broker **WebSocket** do Caminho A, configure `BROKER_URL` e `TOKEN_AGENTE` no ambiente do Node-RED. Isso é diferente de `MQTT_CLOUD_HOST`. A ponte de saída usa WSS com token, reconexão, heartbeat e fila pendente em disco; não executa comandos recebidos. O Shell continua com uma única conexão e usa `dispatchSmart40Telemetry` para separar eventos G5 dos snapshots dos demais módulos. Não mantenha o agente do Grupo 1 e esta ponte com o mesmo token de agente; a escolha do publicador pertence à integração da turma. O teste usa uma instância local autenticada, não a URL ilustrativa dos PDFs.

Para a gateway Smart 4.0 no teste de bancada, o fluxo também tem um nó **WebSocket out** cliente, desativado por padrão. No `.env` local de `integration/node-red`, configure `EDGE_WS_URL` como `ws://IP_CONFIRMADO:8090/edge?token=TOKEN_RECEBIDO`; o nó é ativado ao iniciar o runtime. O IP deve ser preenchido no dia do teste. Como o `.env` é ignorado pelo Git, mantenha o token somente nesse arquivo local e não o copie para `.env.example`, fluxos exportados ou documentação versionada.

## Entrega e publicação

[ENTREGA-SPRINT2.md](ENTREGA-SPRINT2.md) preserva as regras da biblioteca anterior. O workflow de CI executa testes, lint, integração, builds e navegador. `vercel.json` prepara a hospedagem estática da biblioteca e da Sprint 3, com CORS público para os assets sem credenciais e revalidação de cache. `.vercelignore` exclui arquivos de trabalho e ambientes locais. Node-RED, gestor e MQTT são processos separados dessa hospedagem.

O projeto Vercel deve usar a raiz do repositório, build `npm run build:release` e output `release`. Publicação, integração no G1 e homologação industrial permanecem etapas externas; consulte a [matriz de aceite](docs/estabilizacao-sprint3/02-MATRIZ-DE-ACEITE.md).

### Materiais de referência e versionamento

`FrontEnd/docs/` contém os contratos e guias técnicos da implementação. `docs/estabilizacao-sprint3/` preserva decisões, critérios de aceite e evidências históricas. Essas pastas fazem parte da entrega.

`Frontend DOCS/` é um acervo externo de aula: PDFs, ZIPs de exemplos e uma auditoria anterior à estabilização. Nenhum script, teste ou build depende dessa pasta. Ela e as instruções locais `frontendSKILL.md` são ignoradas pelo Git e pelos contextos de publicação. Os originais permanecem no checkout local e no histórico da branch `estabilizacao-sprint3`; referências a esses materiais nos relatórios indicam a fonte consultada, sem exigir sua presença no clone da `main`.

A branch `preparacao-main` consolida a implementação sobre a base da `main`, sem incorporar os commits que adicionaram o acervo. Para manter essa exclusão também no histórico da `main`, a integração deve partir de `preparacao-main`. As branches `estabilizacao-sprint3` e `consolidacao-sprint2` preservam o histórico de trabalho e seus materiais de referência.

As novas capturas da suíte de navegador são gravadas em `test-results/evidencias/`, fora dos arquivos versionados. O CI disponibiliza esses resultados como artefato de execução.
