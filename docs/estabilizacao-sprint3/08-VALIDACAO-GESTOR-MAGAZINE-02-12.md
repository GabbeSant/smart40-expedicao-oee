# Validação do gestor e do magazine — 02/12/2026

Durante a validação autorizada na Planta N2, as duas consultas ao gestor autenticado retornaram HTTP 200. A autenticação permanece no servidor de desenvolvimento; usuário e senha não são registrados neste documento nem enviados ao navegador.

## Respostas observadas

- `GET /api/blocks` retornou um array JSON com 12 registros: 10 com `storageId: 1` e dois com `storageId: 2`.
- Os registros de expedição informados foram `{ id: 2503, position: 1, color: 0, storageId: 2, productionOrder: "OP1297" }` e `{ id: 2504, position: 2, color: 0, storageId: 2, productionOrder: "OP1298" }`.
- `GET /api/blocks/2` retornou `Content-Type: text/plain` sem corpo visível. Essa resposta não identifica uma primeira vaga livre; `firstFree` permanece desconhecida.
- Foi confirmado que os dois registros de expedição correspondem às posições observadas no CLP durante dois ciclos físicos. Isso valida esses registros, mas não define por si só a semântica de completude da lista.

## Interpretação e limite

As posições 1 e 2 aparecem como ocupadas no registro do gestor e exibem OP1297 e OP1298. Os sensores físicos continuam sendo uma fonte independente; uma vaga sem leitura de sensor permanece N/D e a comparação fica desconhecida.

A lista em array não declara `complete: true`. Portanto, posições ausentes são desconhecidas, não livres. O contrato de lista completa ainda deve ser confirmado com o responsável do gestor antes de marcar ausências como livres.

Não foram enviados POST/DELETE, comandos ao CLP ou alterações ao programa da bancada. As fórmulas de OEE não foram modificadas. A observação do gestor não fornece, por si só, identidade/inspeção por peça ou tempos para calcular OEE.
