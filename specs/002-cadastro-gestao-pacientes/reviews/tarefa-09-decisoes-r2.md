# Decisões — Tarefa 9, rodada 2

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | CA10 sem cobertura de teste para fluxo de edição (carregar via id/getById, submeter update, CA2 CPF inválido, CA3 409, CA11 rede mantendo campos) | conformidade + código | aceito | O modo edição existe no componente, mas a spec só cobre criação. A R1#1 exigia testes de edição (carregar via id, update, CPF inválido, 409 e erro de rede mantendo os campos) e não foi cumprida. |
| 2 | CA11 sem cobertura de rede em carregar perfil, inativar e reativar no perfil | conformidade + código | aceito | Faltam testes de erro de rede em carregar perfil, inativar e reativar (R1#3). |
| 3 | Mojibake persistente em UI e testes; asserções mascaram texto acentuado completo | conformidade + código | aceito | O defeito é visível ao usuário e os testes o mascaram com asserções fracas. A R1#5 ficou incompleta. |
| 4 | CA6 teste com nome de falsa confiança sobre escopo por dono | conformidade + código | aceito | O teste ainda tem nome de falsa confiança sobre escopo por dono (R1#4). |
| S2 | Consistência tratamento erro API (`erro`/`message` fallback) | código (sugestão) | recusado | Recusado na R1; mantido recusado nesta rodada. Inofensivo; fora do foco da correção. |
| S3 | Acessibilidade básica (`aria-describedby`/`aria-invalid`/`aria-live`) | código (sugestão) | recusado | Recusado na R1; mantido recusado nesta rodada. Fica para o fim se houver tempo. |
## Correção excepcional pós-R2

Os 4 itens aceitos (#1 CA10 testes de edição, #2 CA11 testes de rede no perfil, #3 mojibake, #4 renomeação do teste CA6) foram corrigidos fora do limite de 2 rodadas, por autorização explícita do usuário, em rodada 3 excepcional restrita. Sem mudança de contrato, escopo ou expansão do CA9. S2/S3 continuam recusados.

Validação: grep de mojibake em `apps/web/src/**/*.{ts,html}` para os padrões alvo — **zero ocorrências**. Testes: API `npx vitest run src/modules/patients` → **52/52**; web patients `npx ng test --no-watch --include="src/app/features/patients/**/*.spec.ts"` → **32/32**; web completo `npx ng test --no-watch` → **58/58**. Sem nova rodada de revisores.