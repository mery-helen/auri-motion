# Parecer de Conformidade — Tarefa 6 (rodada 2)

**Veredito:** APROVADO

## Escopo revisado

- Spec: `specs/002-cadastro-gestao-pacientes/spec.md` — CA6 (linha 25), com CA15/isolamento por dono como suporte.
- Diff base: `git diff f6259c27ac539ed0caf1d3af1539d30f371cc7e3` (módulo `apps/api/src/modules/patients` + artefatos de review em `specs/002-cadastro-gestao-pacientes/reviews/`).
- Testes executados: `cd apps/api; npx vitest run src/modules/patients/patients.controller.spec.ts src/modules/patients/patients.service.spec.ts` → **2 arquivos, 27 testes, todos passando**.

## Verificação dos apontamentos R1 aceitos

| # | Apontamento aceito (decisões R1) | Situação | Evidência |
| --- | --- | --- | --- |
| 1 | Isolamento real com dois fisioterapeutas/tokens distintos; mock `findMany` por `userId` do `where`; prova que cada um recebe só os seus | **Atendido** | `patients.controller.spec.ts:392-425`: `allPatients` contém `user-1/p1` e `user-2/p2`; `findMany` mock filtra por `where.userId && where.isActive`; duas requisições com `authHeader('user-1')` e `authHeader('user-2')`; asserts `nthCalledWith` com `where.userId` de cada dono; `responseUser1` só contém `p1` e não contém `p2`; `responseUser2` só contém `p2` e não contém `p1`. |
| 2a | Caso com paciente inativo no mock, provando que não aparece na resposta | **Atendido** | `patients.controller.spec.ts:447-468`: mock contém ativo `p-active` e inativo `p-inactive` para `user-1`; implementação de mock filtra por `isActive === where.isActive`; resposta tem 1 item (`p-active`) e não contém `p-inactive`; query afirma `isActive: true`. |
| 2b | Criar `ListPatientsQueryDto` com `@IsOptional() @IsString()` para `search` | **Atendido** | `dto/list-patients-query.dto.ts:1-7`: `@IsOptional()` + `@IsString({ message: 'Busca deve ser texto.' }) search?: string`. `patients.controller.ts:5,38-41`: recebe `@Query() query: ListPatientsQueryDto` e repassa `query.search` ao service. |
| 2c | Remover `userId` do `PatientListItemDto` | **Atendido** | `dto/patient-list-item.dto.ts:1-38`: DTO não declara `userId` e `fromEntity` não o mapeia. `patients.controller.spec.ts:386-389`: asserts `not.toHaveProperty('userId')` nos itens. `patients.service.spec.ts:194`: idem. |

## Critérios CA6 (spec.md:25)

| Critério | Situação | Onde |
| --- | --- | --- |
| Apenas pacientes que pertencem a mim | atendido | `patients.controller.ts:38,41` usa `@CurrentUser()`; `patients.service.ts:43` filtra `userId`; teste de dois usuários `patients.controller.spec.ts:392-425`. |
| Busca por nome parcial, case-insensitive (`?search`) | atendido | `patients.service.ts:39,45-47` `trim()` + `name: { contains: normalizedSearch, mode: 'insensitive' }`; `patients.controller.spec.ts:427-445`; `patients.service.spec.ts:202-215`. |
| Pacientes inativados não aparecem | atendido | `patients.service.ts:44` `isActive: true`; `patients.controller.spec.ts:447-468` prova por dado observável na resposta. |
| CPF não é exibido na listagem | atendido | `dto/patient-list-item.dto.ts` sem campo `cpf`; `patients.controller.spec.ts:386-387`; `patients.service.spec.ts:193`. |

## Apontamentos

Nenhum.

## Observações (não bloqueantes)

1. **Swagger `type` da resposta 200 não declarado** — `patients.controller.ts:35` mantém apenas descrição, sem `type: [PatientListItemDto]`. Explicitamente fora de exigência nesta rodada (T10 / decisão R1 item 3 recusado). Não bloqueia.
2. **Cobertura de isolamento depende de mock Prisma** — coerente com o padrão atual do repositório e com a decisão R1 item 4 (e2e com banco real recusado por ora). O teste R1#1 agora exerce o cenário de dois donos de forma observável na resposta, que é o máximo possível dentro desse padrão.
