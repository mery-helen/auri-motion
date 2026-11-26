# Parecer de Código — Tarefa 6

**Veredito:** APROVADO

## Escopo revisado

- Diff: `git diff f6259c27ac539ed0caf1d3af1539d30f371cc7e3` (5 arquivos, +250 linhas).
- Spec: `specs/002-cadastro-gestao-pacientes/spec.md` — CA6 (listagem do dono, busca parcial case-insensitive por nome, só ativos, CPF não exibido na listagem), CA15/CA8 (isolamento por dono).
- Arquitetura: `docs/architecture.md` — ID6 (camadas/DTO), ID7 (entrada validada), ID8 (Prisma), ID9 (JWT/`@CurrentUser`), ID14 (Swagger — declarado, globalmente não implementado).
- Testes executados: `cd apps/api; npx vitest run src/modules/patients/patients.controller.spec.ts src/modules/patients/patients.service.spec.ts` → **2 arquivos, 26 testes, todos passando**.

## Apontamentos (bloqueiam)

Nenhum.

## Sugestões (não bloqueiam)

1. **Teste com nome/intent enganoso para isolamento entre fisioterapeutas** — `apps/api/src/modules/patients/patients.controller.spec.ts:392-406` (`GET /patients does not return patients from another physiotherapist (CA6/CA15)`). O caso monta mock e chamada para o mesmo `user-1`, e a asserção (`where: { userId: 'user-1', isActive: true }`) é idêntica à do teste anterior (`:345-356`). Ele não prova um acesso cross-user; apenas duplica a verificação de query. Prejuízo concreto: baixo hoje (a asserção pegaria remoção do filtro `userId`), mas o nome dá falsa confiança de cobertura CA8/CA15 cross-user. Sugestão: renomear para refletir o que realmente afirma, ou transformar em teste real cross-user (ex.: token de `user-2` e asserção de que a query usa `userId: 'user-2'`/não retorna dados de `user-1`).

2. **Parâmetro de query `search` sem DTO de validação** — `apps/api/src/modules/patients/patients.controller.ts:36-41`. ID7 (`docs/architecture.md:86`) declara “Todo endpoint recebe e valida entrada via DTO decorado com `class-validator`”. Aqui `search` é lido como `@Query('search') search?: string` cru. Não há prejuízo concreto imediato (string opcional, Prisma parametriza; `trim()` trata whitespace em `patients.service.ts:39,45-47`), mas foge do padrão declarado. Sugestão: introduzir um DTO de query (ex.: `ListPatientsQueryDto` com `@IsOptional() @IsString()`) para manter a convenção ID7/ValidationPipe.

3. **Documentação Swagger da resposta incompleta** — `apps/api/src/modules/patients/patients.controller.ts:34`. `@ApiResponse({ status: 200, description: 'Lista de pacientes ativos.' })` não declara `type: [PatientListItemDto]`; `PatientListItemDto` (`dto/patient-list-item.dto.ts`) também não tem `@ApiProperty`. Como ID14 está globalmente não implementado (`docs/architecture.md:89,99`), não bloqueio, mas quando `/docs` for habilitado a forma da resposta não será gerada.

4. **Cobertura “e2e” do plano × controller spec com mocks** — O plano citava e2e; a implementação usa controller specs com Nest testing module, guards/JWT reais, ValidationPipe, interceptor e Prisma mockado (`patients.controller.spec.ts:218-243,308-339`). Para CA6 isso cobre adequadamente: autenticação (401 sem token, `:439-442`), escopo por dono (`userId` no where, `:356-359,402-405`), `isActive: true`, busca `contains` + `mode: 'insensitive'` preservando filtros (`:418-425`), e ausência de `cpf` no payload (`:388-389`). O que **não** é provado é o comportamento real do Postgres/Prisma para `mode: 'insensitive'` e filtro `isActive` contra banco real; é uma lacuna aceitável dado o padrão atual do repo, mas vale registrar para quando houver suíte e2e com DB (ID18/CI ainda pendente no arch).

## Observações fora do escopo deste diff

- `docs/architecture.md` registra ID10/ID14/ID17(validationSchema)/ID18/ID20/ID21 como não implementados ou parciais; o controller já usa decoradores Swagger, mas o setup global `/docs` e envelope/filter globais seguem pendentes conforme o próprio doc — não causado por esta tarefa.
- `PatientListItemDto.fromEntity` e `PatientResponseDto.fromEntity` duplicam assinatura/atribuição manual; uma extração comum seria possível, mas é refatoração fora do escopo do diff.

## Evidências de conformidade (CA6 / arquitetura)

- **Isolamento por dono + só ativos**: `PatientsService.list` filtra `where: { userId, isActive: true, ... }` (`apps/api/src/modules/patients/patients.service.ts:41-48`); controller obtém identidade via `@CurrentUser()` e repassa `user.userId` (`patients.controller.ts:36-40`). ID6/ID8/ID9 atendidos.
- **Busca parcial case-insensitive por nome**: `name: { contains: normalizedSearch, mode: 'insensitive' }` com `trim()` (`patients.service.ts:39,45-47`). Teste afirma a query exata (`patients.service.spec.ts:202-214`, `patients.controller.spec.ts:408-426`).
- **CPF não exposto na listagem**: `PatientListItemDto` não possui campo `cpf` (`dto/patient-list-item.dto.ts:1-40`); testes afirmam `not.toHaveProperty('cpf')` (`patients.controller.spec.ts:388-389`, `patients.service.spec.ts:193`).
- **Sem SQL bruto / camadas separadas**: uso de `prisma.patient.findMany` e retorno de DTOs mapeados (`patients.service.ts:41-53`); controller sem lógica de negócio. ID6/ID8 atendidos.
