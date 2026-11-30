# Parecer de Conformidade — Tarefa 1

**Veredito:** APONTAMENTOS

## Critérios verificados

| Critério (da spec / tarefa) | Situação | Onde |
| --- | --- | --- |
| CA15 (parte de schema): relação 1:N `User → Patient` com `userId` obrigatório em `Patient` | atendido | `apps/api/prisma/schema.prisma:27,30-33`; `apps/api/prisma/migrations/20261123223255_add_role_patient/migration.sql:10,31-32` |
| CA15 (parte de serviço): filtro por `userId` no Service | fora desta tarefa | responsabilidade declarada de tarefas posteriores |
| Tarefa 1: enum `Role` + campo `role` em `User` | atendido | `schema.prisma:15-18,25`; `migration.sql:1-5` |
| Tarefa 1: model `Patient` + migração | atendido (com divergências de nomenclatura, ver apontamentos) | `schema.prisma:30-47`; `migration.sql:7-32` |
| Tarefa 1: unicidade `[userId, cpf]` verificada no Postgres | atendido | `schema.prisma:45`; `migration.sql:28-29`; `test/patient-model.e2e-spec.ts:59-75` |
| Tarefa 1: teste de schema/model no padrão `test/user-model.e2e-spec.ts`, contra `appdb_test` | atendido (estado atual verde; fase vermelha não observável por mim) | `test/patient-model.e2e-spec.ts:1-76`; padrão de referência `test/user-model.e2e-spec.ts:1-60` |
| Tarefa 1: SQL da migration disponível para revisão antes do commit | atendido (artefato presente no diff) | `apps/api/prisma/migrations/20261123223255_add_role_patient/migration.sql` |
| Escopo limitado aos arquivos previstos | atendido | `git diff --name-only` retornou apenas `schema.prisma`, `migration.sql`, `patient-model.e2e-spec.ts` |

## Evidência de execução

- `cd apps/api; npx vitest run --config ./vitest.config.e2e.ts test/patient-model.e2e-spec.ts` — **PASSOU** (1 arquivo, 3 testes).
- `cd apps/api; npx vitest run --config ./vitest.config.e2e.ts test/user-model.e2e-spec.ts` — **PASSOU** (1 arquivo, 2 testes), sem regressão.
- `git status --short` — somente os 3 arquivos da tarefa (`A migration.sql`, `M schema.prisma`, `A patient-model.e2e-spec.ts`).

## Apontamentos

1. **[Bloqueante] Nomenclatura de `Patient` diverge do glossário de `docs/architecture.md`.** — `apps/api/prisma/schema.prisma:38,41`
   Critério violado: regra do revisor (“termo do código divergente do glossário do `docs/architecture.md`” reprova) e mapeamento canônico do §6.1/§6.2.
   Evidência: o glossário define `Patient` com `chiefComplaint`, `clinicalHistory`, `comorbidities (String[])`, `isActive` (`docs/architecture.md:221,257-262`). O schema implementa `complaint String?` e `active Boolean @default(true)` (`schema.prisma:38,41`), e a migration cria `"complaint"` e `"active"` (`migration.sql:15,18`). Isso cria divergência de vocabulário logo na base do domínio; tarefas futuras (DTOs, services, frontend) vão propagar o nome errado ou gerar mapeamentos desnecessários.

2. **[Bloqueante] `birthDate` modelado como `DateTime`/`TIMESTAMP(3)`, enquanto o glossário/ER declara `date`.** — `apps/api/prisma/schema.prisma:37`; `apps/api/prisma/migrations/20261123223255_add_role_patient/migration.sql:14`
   Critério violado: fidelidade ao modelo de dados declarado em `docs/architecture.md:221,256` (`birthDate` como `date`).
   Evidência: schema usa `birthDate DateTime` e migration usa `"birthDate" TIMESTAMP(3) NOT NULL`. Se a intenção for data civil (sem hora), o tipo Prisma mais fiel seria `DateTime @db.Date` / coluna `DATE`; como está, o campo carrega componente de tempo, abrindo ambiguidade de fuso/serialização para um dado de cadastro.

3. **[Observação] Evidência de TDD limitada ao estado final verde.** — `apps/api/test/patient-model.e2e-spec.ts`
   Critério violado: nenhum bloqueio formal; observação de processo.
   Evidência: a tarefa exige “teste ... falha antes da migração; passa depois”. Executei os testes no estado atual e ambos passaram (3/3 e 2/2), e o teste novo cobre os pontos literais da tarefa (tabela `Patient`, coluna `User.role`, unicidade `[userId, cpf]`). Não tenho evidência independente da fase vermelha pré-migração além da presença do teste no diff; isso é aceitável se o fluxo TDD foi registrado no chat/commit, mas não é verificável apenas pelo artefato final.

4. **[Observação] Teste de `role` não afirma semântica completa declarada no schema.** — `apps/api/test/patient-model.e2e-spec.ts:46-57`
   Critério violado: nenhum bloqueio; cobertura mínima.
   Evidência: o teste verifica existência, `is_nullable = 'NO'` e consulta `column_default`/`udt_name`, mas só asserta `rowCount` e nulabilidade. Não asserta que o default é `CUSTOMER` nem que o tipo é o enum `Role`. O schema/migration estão corretos (`Role` enum, `DEFAULT 'CUSTOMER'`), então não há falha funcional observada; reforçar a asserção tornaria o teste mais fiel ao contrato da tarefa.
