# Parecer de Conformidade — Tarefa 7

**Veredito:** APROVADO

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA5 — cadastro/edição guarda "Queixa principal" e "Histórico Clínico" opcionais; perfil exibe os dois textos junto com comorbidades | atendido | `apps/api/src/modules/patients/patients.service.ts:63-69,71-101`; `apps/api/src/modules/patients/dto/update-patient.dto.ts:1-4`; `apps/api/src/modules/patients/dto/create-patient.dto.ts:87-99`; `apps/api/src/modules/patients/patients.controller.spec.ts:560-585,604-659` |
| CA8 — GET/PUT/inativar de paciente de outro fisioterapeuta → 404, sem dados e sem confirmar/negar existência (regra de dono) | atendido (escopo desta tarefa: GET/PUT) | `apps/api/src/modules/patients/patients.service.ts:63-76`; `apps/api/src/modules/patients/patients.controller.spec.ts:587-602,661-672` |
| CA10 — edição de paciente próprio persiste alterações; perfil reflete novos dados; validações CA2 e CA3 valem na edição | atendido | `apps/api/src/modules/patients/patients.controller.ts:58-73`; `apps/api/src/modules/patients/patients.service.ts:71-101`; `apps/api/src/modules/patients/dto/update-patient.dto.ts:1-4` (herda validações de `CreatePatientDto`, incl. CPF); `apps/api/src/modules/patients/patients.controller.spec.ts:604-705` |

## Evidências observadas

- **Diff/base:** `git diff 828d073de81a90653a773cfba2e363aaf4932918` revisado; arquivos alterados limitados ao escopo de pacientes: `patients.controller.ts`, `patients.service.ts`, `patients.controller.spec.ts`, `patients.service.spec.ts` (+438/-5).
- **CA5:** `GET /patients/:id` retorna entidade do dono via `findFirst({ where: { id, userId } })` e DTO inclui `chiefComplaint`, `clinicalHistory`, `comorbidities` (`patients.service.ts:63-69`, `patient-response.dto.ts:8-10,36-38`). Teste HTTP afirma os três campos no perfil (`patients.controller.spec.ts:560-585`). `PUT` monta `data` com `chiefComplaint`, `clinicalHistory`, `comorbidities` e persiste via `prisma.patient.update`; teste verifica persistência/chamada e resposta refletida (`patients.controller.spec.ts:604-659`).
- **CA8:** dono aplicado no service por `findOwnedById(userId, patientId)` com filtro `{ id, userId }`; ausência resulta em `NotFoundException('Paciente não encontrado.')` (`patients.service.ts:55-69,71-76`). GET alheio retorna 404, sem `data`, sem CPF/nome no body (`patients.controller.spec.ts:587-602`). PUT alheio retorna 404 e não chama `prisma.patient.update` (`patients.controller.spec.ts:661-672`). Resposta não distingue inexistente de alheio pelo mesmo caminho 404.
- **CA10/CA2/CA3 na edição:** `UpdatePatientDto extends PartialType(CreatePatientDto)` reutiliza validações, incluindo CPF formato/checksum (`create-patient.dto.ts:71-75`, `cpf.ts:1-24`). PUT com CPF inválido retorna 400 com `CPF inválido.` e sem update (`patients.controller.spec.ts:674-685`). PUT com CPF duplicado na carteira mapeia Prisma `P2002` para `409 ConflictException('CPF já está em uso.')` (`patients.service.ts:87-101`); teste HTTP afirma 409 (`patients.controller.spec.ts:687-705`).
- **Testes executados:** `cd apps/api; npx vitest run src/modules/patients` → **2 arquivos, 38 testes, todos passando**.

## Apontamentos

Nenhum.
