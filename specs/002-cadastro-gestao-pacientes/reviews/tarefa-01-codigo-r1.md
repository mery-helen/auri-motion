# Parecer de Código — Tarefa 1

**Veredito:** APONTAMENTOS

## Evidência coletada (somente leitura)

- Diff inspecionado: `git diff --name-only 19243703e2740b5c1db786bce041f1340ce24d26` → 3 arquivos previstos (`apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/20261123223255_add_role_patient/migration.sql`, `apps/api/test/patient-model.e2e-spec.ts`).
- Teste da tarefa: `cd apps/api; npx vitest run --config ./vitest.config.e2e.ts test/patient-model.e2e-spec.ts` → **1 arquivo, 3 testes, passou** (15,72s).
- Regressão citada: `cd apps/api; npx vitest run --config ./vitest.config.e2e.ts test/user-model.e2e-spec.ts` → **1 arquivo, 2 testes, passou** (15,55s).
- SQL da migration está presente no diff para revisão: `apps/api/prisma/migrations/20261123223255_add_role_patient/migration.sql`.

## Apontamentos (bloqueiam)

1. **Nomes de campos do `Patient` divergem do glossário técnico da arquitetura** — `apps/api/prisma/schema.prisma:38`, `apps/api/prisma/schema.prisma:41` (espelhado em `apps/api/prisma/migrations/20261123223255_add_role_patient/migration.sql:15`, `:18`)
   - **Regra violada:** `docs/architecture.md` §6.1 "Glossário Técnico (Mapeamento)" define explicitamente: "Dados e código em inglês, interface em português" e mapeia `Paciente` para `Patient` com atributos `chiefComplaint`, `clinicalHistory`, `comorbidities` (`String[]`), `isActive`, `createdAt` (linhas 214, 221). O schema implementa `complaint` (linha 38) e `active` (linha 41), em vez de `chiefComplaint` e `isActive`.
   - **Prejuízo concreto:** Tarefa 1 é a base do schema; tarefas seguintes (DTOs, services, respostas da API, specs CA5/CA6/CA9/CA10 que citam queixa principal/histórico/ativo) vão codar contra esses nomes. A divergência gera mapeamento ad-hoc, renomeação com nova migration, ou contrato interno inconsistente com a "ponte" que o `architecture.md` declara como régua. O custo de corrigir agora (antes de dependentes) é baixo; depois cresce.

## Sugestões (não bloqueiam)

- **Fortalecer a asserção de `User.role` no teste** — `apps/api/test/patient-model.e2e-spec.ts:47-56`. O teste seleciona `column_default`, `is_nullable` e `udt_name`, mas só afirma `rowCount` e `is_nullable`. Como a tarefa cobre explicitamente "enum Role + ... User.role", vale afirmar também `udt_name === 'Role'` (ou o nome efetivo do enum no Postgres) e que o default corresponde a `CUSTOMER`. Hoje, um tipo/default incorreto ainda passaria nesse teste.
- **BOM no início do arquivo de teste** — `apps/api/test/patient-model.e2e-spec.ts:1` contém BOM (`﻿`) antes de `import`. Não quebra a execução observada, mas pode causar ruído em diffs/ferramentas; vale salvar como UTF-8 sem BOM, alinhado ao padrão do repo.
- **`birthDate` como `DateTime`/`TIMESTAMP(3)`** — `apps/api/prisma/schema.prisma:37`, `migration.sql:14`. O glossário §6.1 declara `birthDate` como `date`. `TIMESTAMP(3)` funciona, mas carrega componente horário desnecessário para data de nascimento. Se a intenção for data pura, considerar `@db.Date`/`DATE`; se for manter timestamp, registrar a decisão para evitar ambiguidade de fuso/hora em futuras validações (CA1/CA2).

## Observações fora do escopo deste diff

- `docs/architecture.md` §6.1, linha 220, descreve `User` sem o atributo `role`, enquanto a spec CA13/CA15 e este schema passam a incluir `Role`. Não é problema deste diff, mas o glossário da arquitetura fica desatualizado; candidata a ajuste documental quando a US02 avançar.
- O teste da tarefa segue corretamente o padrão de `test/user-model.e2e-spec.ts` (mesmo `apiRoot`, `loadEnv`, `TEST_DATABASE_URL`, `prisma migrate deploy`, `Client pg`, timeout 60s) e verifica a unicidade `[userId, cpf]` diretamente no catálogo do Postgres, conforme pedido. Isso está adequado.
