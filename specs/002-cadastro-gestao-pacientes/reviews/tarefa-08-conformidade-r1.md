# Parecer de Conformidade — Tarefa 8

**Veredito:** APROVADO

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA9/RN09 — Inativar paciente do próprio usuário: paciente some da listagem ativa e dados são preservados, sem exclusão física; reativar devolve à listagem ativa. Não existe exclusão definitiva. | atendido | `apps/api/src/modules/patients/patients.service.ts:116-144` (`inactivate`/`reactivate`/`setActiveStatus` usa `updateMany` com `isActive`, sem `delete`/`deleteMany`); `apps/api/src/modules/patients/patients.controller.ts:75-99` (PATCH `:id/inactivate` e `:id/reactivate`); `patients.controller.spec.ts:798-865` (inativar → 200, `isActive:false`, `delete/deleteMany` undefined, GET `/patients` com `isActive:true` não contém id; reativar → 200, `isActive:true`, GET retorna id); `patients.service.spec.ts:353-426` (updateMany/findFirst, sem delete, DTO `isActive`) |
| CA6 (contexto) — Pacientes inativados não aparecem na listagem ativa; listagem filtra por dono e ativos. | atendido | `patients.controller.spec.ts:817-835` (após inativar, `findMany` chamado com `{ where: { userId: 'user-1', isActive: true }, orderBy: { createdAt: 'desc' } }` e resposta não contém `patient-1`); `patients.controller.spec.ts:857-864` (após reativar, listagem contém `patient-1`) |
| CA8/RN01 — Inativar/reativar paciente de outro fisioterapeuta → 404, sem dados e sem confirmar/negar existência; regra de dono aplicada no Service. | atendido | `apps/api/src/modules/patients/patients.service.ts:129-144` (`updateMany` com `where: { id: patientId, userId }`; `count === 0` → `NotFoundException('Paciente não encontrado.')`; sem retorno de dados do paciente alheio); `patients.controller.spec.ts:867-897` (inactivate/reactivate de outro → 404, `erro` definido, `findFirst` não chamado); `patients.service.spec.ts:385-439` (NotFoundException para outro fisioterapeuta, `findFirst` não chamado) |
| CA12 (contexto de guarda) — Endpoints de inativar/reativar exigem autenticação. | atendido | `patients.controller.spec.ts:899-903` (PATCH inactivate/reactivate sem token → 401; `updateMany` não chamado) |
| Plano T8 — Contrato e escopo: `PATCH /patients/:id/inactivate` e `/reactivate`, arquivos previstos (`controller`, `service`, specs), sem exclusão física. | atendido | Diff toca apenas `patients.controller.ts`, `patients.service.ts`, `patients.controller.spec.ts`, `patients.service.spec.ts`; rotas expostas com `@Patch`, `@ApiBearerAuth` herdado do controller, respostas 200/401/404 documentadas (`patients.controller.ts:75-99`) |

## Apontamentos

Nenhum.

## Evidências de execução

- Diff inspecionado: `git diff 7b400ea35445b4595c2b49f2bc77339965552e8c` (4 arquivos, escopo de Tarefa 8).
- Testes executados: `cd apps/api; npx vitest run src/modules/patients` → **2 arquivos, 49 testes, todos passaram**.
