# Parecer de Conformidade — Tarefa 1 (R2)

**Veredito:** APROVADO

## Critérios verificados

| Critério (da spec / tarefa) | Situação | Onde |
| --- | --- | --- |
| CA15 (parte de schema): relação 1:N `User → Patient` com `userId` obrigatório em `Patient` | atendido | `apps/api/prisma/schema.prisma:25-27,30-33,45-46`; `apps/api/prisma/migrations/20261123224525_add_role_patient/migration.sql:10,25-32` |
| CA15 (parte de serviço): filtro por `userId` no Service | fora desta tarefa | responsabilidade declarada de tarefas posteriores |
| Tarefa 1: enum `Role` + campo `role` em `User` com default `CUSTOMER` | atendido | `schema.prisma:15-18,25`; `migration.sql:1-5` |
| Tarefa 1: model `Patient` + migração | atendido | `schema.prisma:30-47`; `migration.sql:7-32` |
| Tarefa 1: unicidade `[userId, cpf]` verificada no Postgres | atendido | `schema.prisma:45`; `migration.sql:28-29`; `test/patient-model.e2e-spec.ts:61-77` |
| Tarefa 1: teste de schema/model no padrão `test/user-model.e2e-spec.ts`, contra `appdb_test` | atendido | `test/patient-model.e2e-spec.ts:1-78`; padrão de referência `test/user-model.e2e-spec.ts` |
| Tarefa 1: SQL da migration disponível para revisão | atendido | `apps/api/prisma/migrations/20261123224525_add_role_patient/migration.sql` |
| Escopo limitado à tarefa (sem alteração de comportamento funcional fora do schema/teste) | atendido | `git diff --name-status 19243703e2740b5c1db786bce041f1340ce24d26` mostra apenas schema, migration nova, teste e artefatos de review em `specs/.../reviews/` |

## Verificação dos apontamentos aceitos da R1

| # R1 | Apontamento aceito | Situação em R2 | Evidência |
| --- | --- | --- | --- |
| 1 | Renomear `complaint`→`chiefComplaint`, `active`→`isActive` conforme glossário `docs/architecture.md` | **atendido** | `schema.prisma:38` define `chiefComplaint String?`; `schema.prisma:41` define `isActive Boolean @default(true)`; `migration.sql:15,18` cria `"chiefComplaint" TEXT` e `"isActive" BOOLEAN NOT NULL DEFAULT true`; não há campos `complaint`/`active` no diff. |
| 2 | `birthDate` como `@db.Date`/`DATE` | **atendido** | `schema.prisma:37`: `birthDate DateTime @db.Date`; `migration.sql:14`: `"birthDate" DATE NOT NULL`. |
| 3a | Fortalecer teste para asserir `udt_name='Role'` e default `CUSTOMER` | **atendido** | `test/patient-model.e2e-spec.ts:46-59` consulta `udt_name`, afirma `rowCount === 1`, `is_nullable === 'NO'`, `udt_name === 'Role'` e `column_default` contém `CUSTOMER`. |
| 3b | Remover BOM do teste | **atendido** | Inspeção dos bytes iniciais de `apps/api/test/patient-model.e2e-spec.ts` retorna `NO_BOM` (bytes iniciais `105,109,112`, correspondendo a `imp`). |
| — | Regenerar migration (apagar antiga, não criar segunda) | **atendido** | O diff contra `19243703` adiciona apenas `apps/api/prisma/migrations/20261123224525_add_role_patient/migration.sql`; `apps/api/prisma/migrations/` contém somente `20261113163451_create_user` e `20261123224525_add_role_patient`, sem segunda migration de role/patient. |

## Evidência de execução

- Informado no despacho (não reexecutado por este revisor, somente leitura): `cd apps/api; npx vitest run --config ./vitest.config.e2e.ts test/patient-model.e2e-spec.ts test/user-model.e2e-spec.ts` — **2 files, 5 tests passed**, após reset consentido do `appdb_test`.

## Apontamentos

Nenhum.

## Observações (não bloqueantes)

1. **Artefatos de review R1 no diff** — `specs/002-cadastro-gestao-pacientes/reviews/tarefa-01-{codigo,conformidade,decisoes}-r1.md` aparecem como adicionados. Não são escopo de implementação da tarefa, mas funcionam como rastreabilidade do processo de revisão; não conflitam com a spec.
2. **Evidência de fase vermelha do TDD não observável no artefato final** — já registrada na R1 como observação. Os testes atuais cobrem os pontos literais da tarefa (tabela `Patient`, coluna `User.role` com tipo/default/nulidade, unicidade `[userId, cpf]`) e foram reportados como verdes.
