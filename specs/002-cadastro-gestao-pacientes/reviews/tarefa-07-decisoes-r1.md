# Decisões — Tarefa 7, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | `update()` não filtra por `userId` na query de escrita; persiste com `where: { id }` após guard de leitura | código (bloqueante) | aceito | Escrita deve ser escopada ao dono: `updateMany({ where: { id, userId }, data })`; se `count === 0` lançar `NotFoundException`; depois `findFirst({ where: { id, userId } })` para montar DTO. Manter captura de P2002 para 409. Teste: PUT alheio retorna 404 e o `where` da escrita contém `userId`. |
| S2 | Sem cobertura para `PUT` com corpo sem campos efetivos | código (sugestão promovida) | aceito | Promovido pelo usuário: `PUT` com corpo vazio retorna 400, com teste. |
| S1 | Semântica PUT com DTO parcial (`PartialType`) pode ser ambígua | código (sugestão) | recusado | Manter `PUT` com atualização parcial (comportamento atual/planejado). Registrar a decisão em `docs/architecture.md` no fechamento. |
