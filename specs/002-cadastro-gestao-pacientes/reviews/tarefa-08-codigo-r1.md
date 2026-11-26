# Parecer de Código — Tarefa 8

**Veredito:** APROVADO

## Apontamentos (bloqueiam)

Nenhum.

## Evidências consideradas

- Diff revisado: `git diff 7b400ea35445b4595c2b49f2bc77339965552e8c` (somente escopo da Tarefa 8: `patients.controller.ts`, `patients.service.ts`, `patients.controller.spec.ts`, `patients.service.spec.ts`).
- Testes executados: `cd apps/api; npx vitest run src/modules/patients` → **2 arquivos, 49 testes, todos passando**.
- Arquitetura/regra conferidas: `docs/architecture.md` (ID6, ID7, ID8, ID9; RN09), `spec.md` CA6/CA8/CA9, `plan.md` Tarefa 8.

## Verificação de conformidade

1. **Segurança / dono do dado (CA8, CA15, ID9).** `setActiveStatus` faz escrita escopada por dono: `updateMany({ where: { id: patientId, userId }, data: { isActive } })` (`patients.service.ts:129-132`). `count === 0` resulta em `NotFoundException('Paciente não encontrado.')` (`:133-135`), sem confirmar existência. O `userId` vem de `@CurrentUser()` no controller, não do body. Anti-enumeração consistente com o padrão já usado em `update/findOne`.
2. **Sem exclusão física (CA9/RN09).** Não há uso de `delete/deleteMany` no fluxo; a inativação é apenas flag `isActive`. Os testes cobrem explicitamente a ausência de delete.
3. **Camadas e DTO (ID6).** Controller fino, delega para service. Service contém a regra e retorna `PatientResponseDto.fromEntity(...)`, sem expor entidade Prisma bruta.
4. **Persistência (ID8).** Acesso via Prisma (`updateMany`, `findFirst`); sem SQL bruto.
5. **Contrato/validação (ID7).** Endpoints não recebem body; parâmetros de rota são apenas `id`. Não há superfície de input não validada introduzida pelo diff.
6. **Cobertura de testes da tarefa.** Controller spec cobre: inativar remove da listagem ativa e não deleta (CA6/CA9/RN09), reativar devolve à listagem (CA9), 404 para paciente de outro fisioterapeuta em inativar/reativar (CA8), e 401 sem autenticação. Service spec cobre: inativar/reativar com escopo por `userId`, retorno DTO, `isActive` correto, 404 cross-tenant e ausência de delete.

## Sugestões (não bloqueiam)

- **Duplicação de helpers nos testes do controller.** O novo `describe` da Tarefa 8 redeclara `authHeader`, `patientEntity`, `createdAt/updatedAt` e o `beforeEach/afterEach` com setup semelhante aos describes anteriores. Não prejudica a correção, mas aumenta custo de manutenção; extrair helpers/factory compartilhados do arquivo reduziria repetição.

## Observações fora do escopo deste diff

- **ID10 ainda não implementado no projeto** (envelope/interceptor/filter globais declarados, mas ausentes conforme `docs/architecture.md`). Não foi introduzido por esta tarefa; dívida já conhecida da arquitetura.
