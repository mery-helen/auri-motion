# Parecer de Conformidade — Tarefa 4

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA20 — login com e-mail inexistente executa `bcrypt.compare` mesmo assim, usando hash dummy pré-computado, reduzindo diferença observável de tempo; mensagem permanece genérica "Credenciais inválidas". | atendido | `apps/api/src/modules/auth/auth.service.ts:20-21,76-80` |
| Tarefa 4 — teste unitário de `AuthService.login` com e-mail inexistente verifica que `bcrypt.compare` foi chamado (spy/mock) contra um hash dummy e que a exceção é `UnauthorizedException('Credenciais inválidas')`. | atendido | `apps/api/src/modules/auth/auth.service.spec.ts:245-258` |
| Tarefa 4 — falha antes da mudança (curto-circuito em `!user`). | atendido | Diff: antes `if (!user || !(await bcrypt.compare(dto.password, user.passwordHash)))` em `apps/api/src/modules/auth/auth.service.ts`; depois compare ocorre antes da verificação de `!user`. |
| Escopo limitado aos arquivos previstos. | atendido | `git diff --name-only 276a58d7c86d67951226c4296874836ffe40e16b` => `apps/api/src/modules/auth/auth.service.spec.ts`, `apps/api/src/modules/auth/auth.service.ts` |

## Apontamentos
1. **Observação (não bloqueante) — teste valida formato bcrypt, não a constante dummy exata.** — `apps/api/src/modules/auth/auth.service.spec.ts:257`
   Critério violado: nenhum bloqueante; relacionado à tarefa 4 ("verifica que `bcrypt.compare` foi chamado ... contra um hash dummy...").
   Evidência: o teste afirma `hashArg.toMatch(/^\$2[aby]\$\d{2}\$/)`, mas não afirma igualdade com `DUMMY_PASSWORD_HASH` (`apps/api/src/modules/auth/auth.service.ts:20-21`, valor `$2b$10$K7eTzF6wE7yO7YfB9x3u9e0pR4cJ8jM1nQ2sV3wX4yZ5aB6cD7eF.`). Isso prova que um hash com formato bcrypt foi usado, porém não prova textualmente que é a constante dummy específica. Mitigação observada: o mock de `bcrypt.compare` delega ao `actual.compare` (`auth.service.spec.ts:9-15`) e o teste passou, o que indica que o hash usado é aceito pelo bcrypt; ainda assim, uma asserção pelo valor/constante tornaria a intenção mais explícita.

## Evidências de execução
- `git status --short`: `M apps/api/src/modules/auth/auth.service.spec.ts`, `M apps/api/src/modules/auth/auth.service.ts`.
- `git diff --name-only 276a58d7c86d67951226c4296874836ffe40e16b`: somente os 2 arquivos previstos.
- Diff inspecionado: `DUMMY_PASSWORD_HASH` pré-computado adicionado (`auth.service.ts:20-21`); login calcula `passwordHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH` e executa `bcrypt.compare(dto.password, passwordHash)` antes de lançar `UnauthorizedException('Credenciais inválidas')` quando `!user || !passwordMatches` (`auth.service.ts:76-80`).
- `cd apps/api; npx vitest run src/modules/auth/auth.service.spec.ts`: **1 arquivo passed, 11 testes passed** (duração 10.22s). O caso "compares against a dummy hash when the e-mail does not exist" passou.
