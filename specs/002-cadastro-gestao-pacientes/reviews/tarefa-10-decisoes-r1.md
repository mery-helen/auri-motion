# Decisões — Tarefa 10, rodada 1

Nenhum apontamento bloqueante nos pareceres de conformidade e código (`APROVADO` em ambos).

| # | Apontamento / Sugestão (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| S1 | Import não utilizado de `DocumentBuilder` em `apps/api/test/security-negative.e2e-spec.ts:2` | código (sugestão) | aceito (limpeza trivial, sem nova rodada) | Limpeza trivial do import não utilizado. |
| S2 | Simplificação do módulo de teste no bloco `CA16` (`security-negative.e2e-spec.ts:52-67`) para importar `AppModule` diretamente | código (sugestão) | recusado | O CA16 prova o documento OpenAPI gerado pela config real, e os guards reais já são cobertos no bloco CA17/CA18. |

## Observações fora de escopo registradas para o fechamento
- `docs/architecture.md` (`ID10` e árvore da `§5`): `AllExceptionsFilter`, `TransformInterceptor` e `APP_PIPE` já existem em `apps/api/src/app.module.ts`; registrado como dívida para a atualização de documentação no fechamento da história (sem alteração nesta tarefa).
