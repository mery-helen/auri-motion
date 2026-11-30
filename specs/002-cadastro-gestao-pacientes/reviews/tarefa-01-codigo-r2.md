# Parecer de Código — Tarefa 1 (R2)

**Veredito:** APROVADO

## Evidência inspecionada

- Diff revisado (somente leitura): `git diff 19243703e2740b5c1db786bce041f1340ce24d26` — 6 arquivos no diff staged, sendo 3 de código/artefato da tarefa (`apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/20261123224525_add_role_patient/migration.sql`, `apps/api/test/patient-model.e2e-spec.ts`) e 3 de registros de revisão R1 em `specs/002-cadastro-gestao-pacientes/reviews/`.
- Artefatos R1 considerados: `specs/002-cadastro-gestao-pacientes/reviews/tarefa-01-codigo-r1.md`, `tarefa-01-conformidade-r1.md`, `tarefa-01-decisoes-r1.md` (todos os apontamentos aceitos).
- Verificação de BOM: `apps/api/test/patient-model.e2e-spec.ts` sem BOM (checagem de bytes inicial).
- Testes reportados no despacho (não reexecutados por mim nesta revisão): `cd apps/api; npx vitest run --config ./vitest.config.e2e.ts test/patient-model.e2e-spec.ts test/user-model.e2e-spec.ts` → 2 arquivos, 5 testes, passaram, após reset consentido do `appdb_test`.

## Apontamentos R1 — verificação

1. **Glossário `chiefComplaint`/`isActive`** — resolvido. `apps/api/prisma/schema.prisma:38,41` usa `chiefComplaint String?` e `isActive Boolean @default(true)`; migration `.../20261123224525_add_role_patient/migration.sql:15,18` cria `"chiefComplaint" TEXT` e `"isActive" BOOLEAN NOT NULL DEFAULT true`, alinhados ao glossário `docs/architecture.md` §6.1.
2. **`birthDate` como data civil** — resolvido. `schema.prisma:37` declara `birthDate DateTime @db.Date`; `migration.sql:14` cria `"birthDate" DATE NOT NULL`, coerente com `docs/architecture.md` §6.1/§6.2.
3a. **Asserção de `User.role` reforçada** — resolvido. `apps/api/test/patient-model.e2e-spec.ts:46-58` consulta `column_default, is_nullable, udt_name` e asserta `is_nullable === 'NO'`, `udt_name === 'Role'` e `column_default` contendo `CUSTOMER`.
3b. **BOM removido** — resolvido. Arquivo sem BOM.

## Apontamentos (bloqueiam)

- Nenhum.

## Sugestões (não bloqueiam)

- **Cobertura do tipo `birthDate` no teste de schema** — `apps/api/test/patient-model.e2e-spec.ts:36-44,46-58`. O teste prova tabela, `role` e unicidade `[userId, cpf]`, que eram os pontos pedidos pela tarefa; ele não afirma que `Patient.birthDate` foi persistido como `DATE`/`date` no catálogo (`data_type`/`udt_name`). Como o R1 apontou justamente esse tipo, uma asserção simples evitaria regressão silenciosa em migrações futuras. Prejuízo atual: baixo, pois a migration já está correta.
- **`updatedAt` fora do glossário** — `apps/api/prisma/schema.prisma:43`, `migration.sql:20`. O glossário `docs/architecture.md` §6.1 lista `createdAt` para `Patient`, mas não menciona `updatedAt`; o campo `@updatedAt` é tecnicamente adequado e não conflita com a spec. Vale registrar/alinhar no glossário quando a arquitetura for atualizada, para evitar dúvida de contrato.

## Observações fora do escopo deste diff

- `docs/architecture.md` §6.1 ainda descreve `User` sem `role` (`docs/architecture.md:220`), enquanto schema/spec já incluem `Role`. Inconsistência documental pré-existente ao objetivo deste diff; candidata a ajuste documental na US02.
- Os arquivos de revisão R1 estão staged junto com a tarefa. Não afetam comportamento, mas convém confirmar que entram no commit pretendido conforme fluxo do projeto.
