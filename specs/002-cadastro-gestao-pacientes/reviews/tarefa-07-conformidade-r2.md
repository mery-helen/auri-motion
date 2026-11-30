# Parecer de Conformidade — Tarefa 7 (R2)

**Veredito:** APROVADO

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA5 — cadastro/edição guarda "Queixa principal" e "Histórico Clínico" opcionais; perfil exibe os dois textos junto com comorbidades | atendido | `apps/api/src/modules/patients/patients.service.ts` (`findOne` retorna perfil do dono; `update` persiste `chiefComplaint`, `clinicalHistory`, `comorbidities`); `apps/api/src/modules/patients/dto/update-patient.dto.ts` (`PartialType(CreatePatientDto)` inclui os campos); `apps/api/src/modules/patients/patients.controller.spec.ts` (GET perfil CA5, PUT persiste/reflete CA5/CA10) |
| CA8 — consultar/editar paciente de outro fisioterapeuta → 404, sem dados e sem confirmar/negar existência (escopo T7: GET/PUT) | atendido | `apps/api/src/modules/patients/patients.service.ts` (`findFirst({ where: { id, userId } })` + `NotFoundException`; `updateMany({ where: { id, userId }, data })`, `count===0` → 404); `apps/api/src/modules/patients/patients.controller.spec.ts` (GET/PUT alheio 404 sem dados, escrita escopada por userId) |
| CA10 — edição de paciente próprio persiste alterações; perfil reflete novos dados; validações CA2 e CA3 valem na edição | atendido | `apps/api/src/modules/patients/patients.controller.ts` (PUT delega ao service); `apps/api/src/modules/patients/patients.service.ts` (escrita escopada por dono, releitura por dono, `P2002` → `ConflictException('CPF já está em uso.')`); `apps/api/src/modules/patients/patients.controller.spec.ts` (persiste/reflete, CA2 400, CA3 409) |
| CA15 (relevante) — consulta/alteração de pacientes no Service filtra por `userId` do token | atendido | `apps/api/src/modules/patients/patients.service.ts` (`findOne`/`findOwnedById` por `id,userId`; `update` usa `updateMany` e `findFirst` por `id,userId`); testes afirmam `where` com `userId` na escrita |

## Apontamentos R1 verificados

| # | Decisão R1 | Situação | Evidência |
| --- | --- | --- | --- |
| 1 | Escrita do update escopada ao dono (`updateMany` por `id,userId`, `count===0` → 404, depois `findFirst` por dono; mantém P2002→409) | corrigido | `patients.service.ts`: `updateMany({ where: { id: patientId, userId }, data })`, `count===0` → `NotFoundException`, `findFirst({ where: { id: patientId, userId } })`, catch `P2002` → `ConflictException`. Testes: PUT alheio 404 e `updateMany` com `where { id, userId }`, sem `findFirst`/`update`; service idem. |
| S2 (promovido) | PUT com corpo vazio retorna 400, com teste | corrigido | `patients.service.ts`: `Object.keys(data).length === 0` → `BadRequestException('Nenhum campo informado para atualização.')`. Testes controller/service afirmam 400 e ausência de escrita/leitura. |
| S1 | PUT parcial (`PartialType`) — semântica mantida; registrar em `architecture.md` no fechamento | recusado (não apontamento) | `UpdatePatientDto` permanece `PartialType(CreatePatientDto)`. Sem ação de conformidade nesta tarefa. |

## Evidências observadas

- Diff/base revisado: `git diff 828d073de81a90653a773cfba2e363aaf4932918`; escopo limitado a `patients.controller.ts`, `patients.service.ts`, `patients.controller.spec.ts`, `patients.service.spec.ts`.
- CA5: GET `/patients/:id` retorna `chiefComplaint`, `clinicalHistory`, `comorbidities`; PUT persiste e resposta reflete campos clínicos/comorbidades.
- CA8/anti-enumeração: GET alheio 404 sem `data` e sem CPF/nome no corpo; PUT alheio 404 com escrita escopada por `userId`, sem `findFirst`/`update` posterior; mesma mensagem de não encontrado.
- CA10/CA2/CA3: PUT próprio persiste/reflete; CPF inválido 400 `CPF inválido.` sem escrita; CPF duplicado 409 `CPF já está em uso.` com escrita escopada e tratamento P2002.
- Testes executados: `cd apps/api; npx vitest run src/modules/patients` → **2 arquivos, 40 testes, todos passando**.

## Apontamentos

Nenhum.
