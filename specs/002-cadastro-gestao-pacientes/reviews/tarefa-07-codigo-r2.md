# Parecer de Código — Tarefa 7 (R2)

**Veredito:** APROVADO

## Apontamentos (bloqueiam)

Nenhum.

## Sugestões (não bloqueiam)

- **`findFirst` defensivo pós-`updateMany`** — `apps/api/src/modules/patients/patients.service.ts:98-103`. Após `updateMany` com `count > 0`, o serviço faz `findFirst` e lança `NotFoundException` se vier `null`. Defesa razoável contra condição de corrida rara; sem prejuízo concreto hoje. Se quiser simplificar, vale documentar a intenção no código ou teste.

## Observações fora do escopo deste diff

- **ID10 ainda não implementado** — `docs/architecture.md` marca interceptor/filter global de envelope como não implementado; testes do módulo validam o formato vigente (`data`/`erro`). Dívida conhecida, não introduzida por este diff.
- **S1 (PUT parcial via `PartialType`)** — sugestão recusada na R1 (`reviews/tarefa-07-decisoes-r1.md`); manter PUT parcial e registrar em `docs/architecture.md` no fechamento, conforme decidido. Não reaberto.

## Evidências consideradas

- Insumos: `.agents/agents/revisor-codigo.md`, `.agents/rules/utf-rules.md`, `docs/architecture.md`, `specs/002-cadastro-gestao-pacientes/spec.md`, `specs/002-cadastro-gestao-pacientes/plan.md`, `specs/002-cadastro-gestao-pacientes/reviews/tarefa-07-decisoes-r1.md`.
- Diff: `git diff 828d073de81a90653a773cfba2e363aaf4932918` (escopo T7: controller, service, specs controller/service).
- Testes: `cd apps/api; npx vitest run src/modules/patients` — **2 arquivos, 40 testes, todos passando**.

## Verificação dos apontamentos R1

| Item R1 | Situação | Evidência |
| --- | --- | --- |
| 1. Escrita do update escopada ao dono (`updateMany` com `{ id, userId }`, `count===0` → 404, depois `findFirst` por dono para DTO; mantém P2002→409) | corrigido | `patients.service.ts:89-113` usa `updateMany({ where: { id: patientId, userId }, data })`, lança `NotFoundException` em `count === 0`, relê com `findFirst({ where: { id: patientId, userId } })` e mapeia `P2002` para `ConflictException('CPF já está em uso.')`. Testes controller/service afirmam `where` com `userId`, 404, e ausência de `findFirst`/`update` no caso alheio. |
| S2. `PUT` com corpo vazio retorna 400, com teste | corrigido | `patients.service.ts:76-87` monta `data` apenas com campos definidos e lança `BadRequestException('Nenhum campo informado para atualização.')` quando vazio, antes de escrita. Testes controller/service cobrem 400, mensagem e `updateMany` não chamado. |

## Verificação de conformidade técnica (escopo T7)

- **Regra de dono/anti-enumeração (CA8, ID9):** `findOne` e `update` filtram por `userId` do token (`@CurrentUser()` no controller); service filtra por `id,userId`. Respostas 404 sem dados do paciente; teste de GET alheio afirma ausência de CPF/nome no corpo.
- **Camadas/DTOs (ID6):** Controller delega ao `PatientsService`; service usa Prisma e retorna DTOs, sem entidade Prisma bruta exposta.
- **Validação (ID7):** `UpdatePatientDto extends PartialType(CreatePatientDto)` herda validações; testes cobrem CPF inválido (400) e duplicado na carteira (409).
- **Prisma/erros (ID8):** acesso via `PrismaService`; P2002 tratado explicitamente.
- **Segurança:** sem segredos; `userId` não vem do body/query, apenas do contexto autenticado.
