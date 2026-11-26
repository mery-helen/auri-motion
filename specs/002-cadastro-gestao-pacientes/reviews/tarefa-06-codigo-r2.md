# Parecer de Código — Tarefa 6 (rodada 2)

**Veredito:** APROVADO

## Escopo revisado

- Diff base: `git diff f6259c27ac539ed0caf1d3af1539d30f371cc7e3` (código da tarefa em `apps/api/src/modules/patients/**` + reviews/decisões R1).
- Spec: `specs/002-cadastro-gestao-pacientes/spec.md` — CA6 (listagem apenas do dono, busca parcial case-insensitive por nome, só ativos, CPF não exibido), CA15/CA8 (isolamento por `userId`).
- Arquitetura: `docs/architecture.md` — ID6 (camadas/DTO), ID7 (entrada validada via DTO + ValidationPipe), ID8 (Prisma), ID9 (JWT/`@CurrentUser`), ID14 (Swagger — não exigido nesta revisão, conforme despacho).
- Testes executados: `cd apps/api; npx vitest run src/modules/patients/patients.controller.spec.ts src/modules/patients/patients.service.spec.ts` → **2 arquivos, 27 testes, todos passando**.

## Verificação dos apontamentos R1

| # | Apontamento R1 | Situação | Evidência |
| --- | --- | --- | --- |
| 1 | Isolamento dois fisioterapeutas não provado | **Resolvido** | `patients.controller.spec.ts:392-425`: dois tokens distintos (`user-1`, `user-2`), mock `findMany` filtra por `where.userId && where.isActive`, asserts `nthCalledWith` por usuário e respostas sem vazamento de IDs cruzados. |
| 2a | Falta caso com paciente inativo no mock | **Resolvido** | `patients.controller.spec.ts:447-468`: mock contém ativo+inativo; resposta contém só `p-active`, `p-inactive` ausente; query assertada com `isActive: true`. |
| 2b | `search` sem DTO de validação (ID7) | **Resolvido** | `dto/list-patients-query.dto.ts:1-7` (`@IsOptional() @IsString()`); controller recebe `@Query() query: ListPatientsQueryDto` e repassa `query.search` (`patients.controller.ts:37-42`). |
| 2c | `userId` exposto no `PatientListItemDto` | **Resolvido** | `dto/patient-list-item.dto.ts` sem `userId/cpf`; `fromEntity` mapeia apenas campos permitidos; testes afirmam `not.toHaveProperty('userId')` e `not.toHaveProperty('cpf')` (`patients.controller.spec.ts:386-389`, `patients.service.spec.ts:193-194`). |

## Apontamentos (bloqueiam)

Nenhum.

## Sugestões (não bloqueiam)

1. **Normalização de busca vazia não coberta por teste** — `patients.service.ts:39,45-47`. `search?.trim()` torna `''`/espaços falsy e omite o filtro de nome, retornando todos os ativos do dono. Comportamento razoável e seguro, mas não há teste explícito para `search=''` ou `search='   '`. Se esse for o contrato desejado, um teste pequeno evitaria regressão; se não, vale definir o comportamento.

## Observações de conformidade/arquitetura

- **ID6/ID8**: Controller delega (`patients.controller.ts:41`); service concentra query/mapeamento (`patients.service.ts:38-53`); sem SQL bruto; retorno via DTO, não entidade Prisma bruta.
- **ID9/CA6/CA15**: identidade vem de `@CurrentUser()`; filtro `where: { userId, isActive: true, ... }` aplicado no service.
- **CA6 busca**: `name: { contains: normalizedSearch, mode: 'insensitive' }` (`patients.service.ts:46`), coberto por teste de service e controller.
- **Segurança/minimização**: sem segredo no código; Prisma parametriza `contains`; DTO de listagem não expõe `cpf` nem `userId`; 401 coberto (`patients.controller.spec.ts:481-484`).
- **Não exigido nesta rodada (conforme despacho)**: Swagger `@ApiProperty`/type na resposta e teste com banco real.
