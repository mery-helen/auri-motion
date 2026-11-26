# Plano — Issue #2

## Decisões técnicas

- **Schema (migração `prisma migrate dev`):**
  - `enum Role { CUSTOMER ADMIN }` no `User`; coluna `role` com `@default(CUSTOMER)`.
  - Novo model `Patient`: `id`, `userId` (FK → `User`, obrigatório), `name`, `cpf`, `phone`, `birthDate`, `complaint` (opcional), `clinicalHistory` (opcional), `comorbidities` (`String[]` — Postgres `text[]`), `active` (`@default(true)`), `createdAt`, `updatedAt`.
  - `@@unique([userId, cpf])` — unicidade de CPF por fisioterapeuta (CA3/RN12); `@@index([userId])` para a regra de dono.
  - Zero exclusão física; inativação = flag `active` (CA9/RN09).
- **API (apps/api/src):**
  - `common/decorators/public.decorator.ts` (`@Public()`), `common/decorators/roles.decorator.ts` (`@Roles(...)`), `common/guards/roles.guard.ts` (`RolesGuard` → 403).
  - Guard global de auth via `APP_GUARD` em `app.module.ts`; `JwtAuthGuard` respeita `@Public()` (JwtAuthGuard global → RolesGuard global).
  - Token/JWT: payload passa a incluir `role` (fixado no servidor no cadastro — `AuthService.register` ignora qualquer `role` do body); `validate()` do `JwtStrategy` devolve `{ userId, role }`.
  - Novo `modules/patients/`: `patients.module.ts`, `patients.controller.ts`, `patients.service.ts`, `dto/create-patient.dto.ts`, `dto/update-patient.dto.ts`, `cpf.ts` (validador com dígitos verificadores, módulo 11).
  - Dono no Service: toda query recebe `userId` do token e filtra por ele; paciente alheio → `NotFoundException` (404, CA8).
  - `auth.service.ts` (login, CA20): `bcrypt.compare` contra hash dummy pré-computado quando o e-mail não existe.
  - Rota mínima `GET /admin/ping` `@Roles(Role.ADMIN)` em controller próprio — só demonstração de 403 (CA14).
  - Swagger: `addBearerAuth()` no `DocumentBuilder` (`main.ts`) + `@ApiBearerAuth()` nos controllers protegidos (CA16).
- **Contrato da API:** `POST /patients` · `GET /patients?search=` (lista completa, ativos, sem CPF no payload) · `GET /patients/:id` · `PUT /patients/:id` · `PATCH /patients/:id/inactivate` · `PATCH /patients/:id/reactivate`. Erros via envelope `{ statusCode, erro }` (padrão já vigente).
- **Web (apps/web/src):** `features/patients/` substitui o `patients-stub`; rota `/patients` aponta para a feature real; componentes standalone no estilo existente. `jwtInterceptor` e leitura de `response.data` **não mudam** (CA19 — apenas verificação).
- **Specs que sobem `AppModule`** já passam pelos globais (`APP_PIPE`/`APP_INTERCEPTOR`/`APP_FILTER`); os que montam só o módulo de domínio devem registrar o mesmo trio (precedente de US01).

## Tarefas

- [x] **Tarefa 1 — Schema: enum Role + model Patient + migração**
  - Cobre: CA15 (parte do schema)
  - Teste primeiro: teste de schema/model (padrão `test/user-model.e2e-spec.ts`, contra `appdb_test`) falha antes da migração — tabela `Patient` não existe e `User.role` não existe; passa depois. Unicidade `[userId, cpf]` verificada no Postgres.
  - Arquivos previstos: `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/*`, `apps/api/test/patient-model.e2e-spec.ts`
  - Antes de propor o commit, mostrar ao usuário o SQL gerado pela migration (`migration.sql`) para revisão.

- [x] **Tarefa 2 — Guard global `@Public()` + papel no servidor e no token**
  - Cobre: CA12, CA13
  - Teste primeiro: spec de e2e/unitários — rota não-`@Public` sem token → 401; `/auth/register` e `/auth/login` acessíveis sem token; token emitido carrega `role`; body de cadastro com `role: 'ADMIN'` não eleva o papel (persistido como `CUSTOMER`). Falham antes (não há `@Public()`, guard global nem `role`).
  - Arquivos previstos: `apps/api/src/common/decorators/public.decorator.ts`, `apps/api/src/common/guards/jwt-auth.guard.ts`, `apps/api/src/modules/auth/strategies/jwt.strategy.ts`, `apps/api/src/modules/auth/auth.service.ts`, `apps/api/src/modules/auth/auth.controller.ts`, `apps/api/src/app.module.ts`, specs correspondentes

- [x] **Tarefa 3 — RolesGuard + @Roles + GET /admin/ping**
  - Cobre: CA14
  - Teste primeiro: `GET /admin/ping` com token de CUSTOMER → 403; com token de ADMIN → 200; sem token → 401 (via guard global). Falha antes (RolesGuard e rota não existem).
  - Arquivos previstos: `apps/api/src/common/decorators/roles.decorator.ts`, `apps/api/src/common/guards/roles.guard.ts`, controller mínimo de admin, `app.module.ts` (provider `APP_GUARD` do RolesGuard), specs

- [x] **Tarefa 4 — Login executa bcrypt também para e-mail inexistente**
  - Cobre: CA20
  - Teste primeiro: unitário de `AuthService.login` com e-mail inexistente verifica que `bcrypt.compare` foi chamado (spy/mock) contra um hash dummy e que a exceção é `UnauthorizedException('Credenciais inválidas')`. Falha antes (curto-circuito em `!user`).
  - Arquivos previstos: `apps/api/src/modules/auth/auth.service.ts`, `apps/api/src/modules/auth/auth.service.spec.ts`

- [x] **Tarefa 5 — POST /patients: cadastro com validação e CPF único por dono**
  - Cobre: CA1, CA2, CA3, CA4, CA15 (regra de dono no Service)
  - Teste primeiro: e2e/unitários do controller+service — cadastro válido → 201 vinculado ao `userId` do token; CPF com checksum inválido ou formato errado → 400 com erro específico de CPF; campos obrigatórios em branco → 400 apontando os campos; CPF já existente na carteira → 409; mesmo CPF para outro fisioterapeuta → 201; `PatientsService` sempre filtra por `userId`. Falham antes (módulo, DTO e validador não existem).
  - Arquivos previstos: `apps/api/src/modules/patients/*` (module, controller, service, dto, `cpf.ts`), specs `patients.controller.spec.ts` / `patients.service.spec.ts`

- [x] **Tarefa 6 — GET /patients: listagem do dono, busca por nome, só ativos**
  - Cobre: CA6 (backend)
  - Teste primeiro: e2e — dois fisioterapeutas com pacientes; listagem de um não retorna os do outro; `?search=ana` filtra parcial e case-insensitive; inativos não aparecem; payload da listagem não expõe `cpf`. Falha antes (endpoint não existe).
  - Arquivos previstos: `apps/api/src/modules/patients/patients.controller.ts`, `patients.service.ts`, DTO de saída da lista (sem CPF), specs

- [ ] **Tarefa 7 — Perfil e edição: queixa/histórico, regra de dono 404, edição com CA2/CA3**
  - Cobre: CA5, CA8, CA10
  - Teste primeiro: e2e — `GET /patients/:id` retorna comorbidades, queixa e histórico; `PUT /patients/:id` persiste as alterações e o perfil reflete; token de outro fisioterapeuta em GET/PUT → 404 sem dados; PUT com CPF inválido (CA2) e CPF duplicado na carteira (CA3) → 400/409; PUT de paciente alheio → 404. Falham antes (endpoints não existem).
  - Arquivos previstos: `patients.controller.ts`, `patients.service.ts`, `dto/update-patient.dto.ts`, specs

- [ ] **Tarefa 8 — Inativar e reativar paciente**
  - Cobre: CA9
  - Teste primeiro: e2e — inativar → paciente some da listagem (CA6), registro permanece no banco (sem delete); reativar → volta à listagem; inativar/reativar paciente de outro → 404. Falham antes (endpoints não existem).
  - Arquivos previstos: `patients.controller.ts`, `patients.service.ts`, specs

- [ ] **Tarefa 9 — Frontend: telas de pacientes (lista + busca + empty state, cadastro/edição, perfil, inativar/reativar, erro de rede)**
  - Cobre: CA1, CA2, CA3, CA4, CA5, CA6 (web), CA7, CA9, CA10, CA11 (web), CA19 (verificação)
  - Teste primeiro: specs dos componentes — lista exibe só os do dono e busca por nome (mock HTTP); empty state sugere o primeiro cadastro; formulário com campos inválidos/nome vazio exibe erros e não submete; erro de rede/timeout exibe mensagem de conectividade com campos preenchidos; inativar remove da lista; 401 cai no interceptor (teste do interceptor existente permanece verde; token lido de `response.data`). Falham antes (feature não existe).
  - Arquivos previstos: `apps/web/src/app/features/patients/**`, `app.routes.ts` (rota `/patients` real, remover TODO #2), `patients-stub` removido, specs

- [ ] **Tarefa 10 — Swagger Bearer + suíte negativa consolidada**
  - Cobre: CA16, CA17, CA18
  - Teste primeiro: verificação de `/docs` (config `addBearerAuth` presente no documento gerado); suíte negativa — sem token = 401, papel errado = 403, paciente de outro = 404, token expirado/ausente/adulterado = 401, e-mail inexistente × senha errada com a mesma mensagem genérica (garantido/estendido para expirado e adulterado). Testes novos falham antes; os antigos servem de rede de segurança.
  - Arquivos previstos: `apps/api/src/main.ts`, specs e2e `apps/api/test/` e/ou specs de pacientes, ajuste de `docs/architecture.md` se necessário

## Critérios sem tarefa

-
