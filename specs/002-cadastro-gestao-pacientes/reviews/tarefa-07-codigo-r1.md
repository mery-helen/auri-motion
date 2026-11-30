# Parecer de Código — Tarefa 7

**Veredito:** APONTAMENTOS

## Apontamentos (bloqueiam)

1. **Alteração de paciente não filtra por `userId` na query de escrita** — `apps/api/src/modules/patients/patients.service.ts:76-92`
   Regra violada: CA15 da spec (`specs/002-cadastro-gestao-pacientes/spec.md:34`) — “toda consulta/alteração de pacientes no Service filtra por `userId` do token (regra de dono aplicada na camada de serviço, não só no controller)”. O `architecture.md` reforça a regra de dono/isolamento por `userId` (ID9/§2.2).
   Prejuízo concreto: `update()` valida posse com `findOne(userId, patientId)`, mas persiste com `prisma.patient.update({ where: { id: patientId }, data })`, sem `userId` no `where` da alteração. A regra de dono fica dividida entre leitura e escrita; uma refatoração futura que remova/altere o guard prévio pode transformar a escrita em alteração por ID sem escopo de dono. O critério da CA15 exige que a própria alteração seja filtrada por `userId`.

## Sugestões (não bloqueiam)

- **Semântica PUT com DTO parcial** — `apps/api/src/modules/patients/patients.controller.ts:58`, `apps/api/src/modules/patients/dto/update-patient.dto.ts:4`. O endpoint é `PUT`, mas `UpdatePatientDto` estende `PartialType(CreatePatientDto)`, permitindo atualização parcial. O plano declara PUT; não é violação arquitetural, mas vale confirmar se a semântica desejada é substituição completa (PUT) ou atualização parcial (PATCH) para evitar ambiguidade de contrato.
- **Cobertura de edge case de update vazio** — `apps/api/src/modules/patients/patients.service.spec.ts`, `apps/api/src/modules/patients/patients.controller.spec.ts`. Não há teste para `PUT` com corpo sem campos efetivos. Não é exigido pelos CAs da tarefa, mas ajudaria a fixar o comportamento esperado (no-op, 400 ou atualização sem alterações).

## Observações fora do escopo deste diff

- **Formato global de resposta/erros ainda não implementado (ID10)** — `docs/architecture.md` marca ID10 como ainda não implementado; os testes atuais do módulo validam o formato vigente (`erro`/`data`) do projeto. Não é introduzido por este diff, mas permanece dívida arquitetural conhecida.

## Evidências consideradas

- Diff revisado: `git diff 828d073de81a90653a773cfba2e363aaf4932918` (4 arquivos no escopo da tarefa 7).
- Testes executados: `cd apps/api; npx vitest run src/modules/patients` — **2 arquivos, 38 testes, todos passando**.
- Insumos lidos: `.agents/agents/revisor-codigo.md`, `.agents/rules/utf-rules.md`, `docs/architecture.md`, `specs/002-cadastro-gestao-pacientes/spec.md`, `specs/002-cadastro-gestao-pacientes/plan.md`, DTOs/service/controller/specs do módulo `patients`.

## Verificação de escopo e segurança (tarefa 7)

- **CA8/anti-enumeração:** `findOwnedById` filtra por `{ id: patientId, userId }` e `findOne` lança `NotFoundException('Paciente não encontrado.')`; testes de controller verificam 404 sem dados e ausência de CPF/nome no corpo. Adequado no fluxo de leitura e no guard prévio de update.
- **Origem do usuário:** `userId` vem de `@CurrentUser()` no controller e é passado ao service; não há `userId` vindo do body/query.
- **Camadas:** Controller delega ao Service; Service usa Prisma; respostas passam por DTOs (`PatientResponseDto`/`PatientListItemDto`), sem retorno de entidade Prisma bruta. Alinhado ao ID6/ID8.
- **Validação:** `UpdatePatientDto` herda validações de `CreatePatientDto` via `PartialType`; testes cobrem CPF inválido (400) e duplicado na carteira (409/P2002).
