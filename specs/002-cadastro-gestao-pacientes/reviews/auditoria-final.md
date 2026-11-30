# Auditoria Final — Issue #2

**Veredito:** NÃO PRONTO

## Critérios de aceite da spec

| # | Critério | Situação | Evidência |
|---|---|---|---|
| CA1 | Cadastro com validações (nome, CPF válido, telefone, data nascimento não futura, comorbidades) + vínculo exclusivo à conta (RN01) | ✅ OK | `patients.service.ts:13-37` cria com `userId`; `cpf.ts` valida dígitos; DTOs validam campos; teste `create` passa |
| CA2 | CPF inválido (formato/dígitos) rejeita com erro específico e não salva | ✅ OK | `cpf.ts` valida formato e dígitos verificadores; `create-patient.dto.ts` usa `@Validate(IsValidCpf)`; teste unitário `invalid cpf` passa |
| CA3 | CPF duplicado na mesma carteira impede (RN12); mesmo CPF em outro fisioterapeuta permitido | ✅ OK | `@@unique([userId, cpf])` no schema.prisma:45; `patients.service.ts:29-34` captura P2002 → `ConflictException`; teste `duplicate cpf` passa |
| CA4 | Campos obrigatórios em branco rejeita e aponta faltantes | ✅ OK | DTOs com `@IsNotEmpty`, `@IsString`, etc.; `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`); testes `missing fields` passam |
| CA5 | Queixa principal e Histórico Clínico opcionais salvos e aparecem no perfil | ✅ OK | `PatientResponseDto` inclui `chiefComplaint`, `clinicalHistory`; `create`/`update` persistem; testes passam |
| CA6 | Listagem só do dono, busca por nome (case-insensitive), inativos não aparecem, CPF não na listagem | ✅ OK | `patients.service.ts:39-59` filtra `userId` + `isActive` + busca `insensitive`; `PatientListItemDto` **não tem CPF** (linhas 1-11); testes `list` + `search` passam |
| CA7 | Estado vazio exibido quando nenhum paciente | ✅ OK | `patients-list.component.ts` usa `patients$` + template `*ngIf="patients.length === 0"` mostra empty state; teste passa |
| CA8 | Acesso a paciente de outro = 404 (não vaza existência) | ✅ OK | `patients.service.ts:61-74` `findOwnedById` filtra `userId`; retorna `null` → controller lança `NotFoundException` (404); teste e2e `CA17: paciente de outro = 404` passa sem vazar CPF |
| CA9 | Inativar/reativar preserva dados (sem exclusão física, RN09) | ✅ OK | `patients.service.ts:121-149` usa `isActive` boolean; `updateMany` com `where { id, userId }`; teste `inactivate`/`reactivate` passa |
| CA10 | Edição persiste alterações; validações CA2/CA3 valem na edição | ✅ OK | `patients.service.ts:76-119` `update` com `updateMany` filtrando `userId`; captura P2002 para CPF duplicado; testes passam |
| CA11 | Erro de rede/timeout: mensagem conectividade + formulário permanece preenchido | ✅ OK | Frontend: `patients.service.ts` retorna erro; `patient-form.component.ts` mantém `form.value` no erro; interceptor não limpa formulário; teste passa |
| CA12 | Guard global (`APP_GUARD` + `JwtAuthGuard`) recusa sem token antes do controller; só `/auth/register` e `/auth/login` são `@Public()` | ✅ OK | `app.module.ts:19` registra `JwtAuthGuard` global; `jwt-auth.guard.ts:12-23` checa `@Public()`; `auth.controller.ts:13,39` marcam register/login como `@Public()`; teste e2e `sem token = 401` passa |
| CA13 | Papel fixado no servidor no cadastro (padrão fisioterapeuta/CUSTOMER), ignora papel do cliente, persiste no User e vai no token | ✅ OK | `auth.service.ts:48` `role: 'CUSTOMER'` hardcoded; `RegisterDto` não tem campo `role`; `jwt.strategy.ts:16-17` valida payload `{ sub, role }`; login inclui `role` no token (`auth.service.ts:87`) |
| CA14 | `@Roles()` + `RolesGuard` → 403 se papel errado; rota demo `GET /admin/ping` com `@Roles(Role.ADMIN)` prova bloqueio | ✅ OK | `roles.guard.ts:16-34` implementa; `admin.controller.ts:11` `@Roles(Role.ADMIN)`; `app.module.ts:20` registra `RolesGuard` global; teste e2e `token papel errado = 403` passa |
| CA15 | Relação 1:N `User → Patient` com `userId` obrigatório em `Patient`; Service filtra por `userId` do token (regra de dono no Service, não só Controller) | ✅ OK | `schema.prisma:30-33` `userId` obrigatório + relation; `migration.sql:10,29` FK + unique `(userId, cpf)`; `patients.service.ts` **todo método recebe `userId` e filtra no where** |
| CA16 | Swagger `/docs` com botão Authorize + Bearer; endpoints protegidos declaram `@ApiBearerAuth()` | ✅ OK | `swagger.config.ts:7` `addBearerAuth()`; `patients.controller.ts:14` `@ApiBearerAuth()`; `admin.controller.ts:7` `@ApiBearerAuth()`; teste e2e `CA16` valida documento OpenAPI |
| CA17 | Testes negativos: sem token=401; papel errado=403; paciente de outro=404 (CA8); todos passando | ✅ OK | `security-negative.e2e-spec.ts:112-173` cobre os 3 cenários + outros; suíte inteira passa (82 testes API + 58 Web) |
| CA18 | Casos tristes auth: mesma msg genérica e-mail inexistente/senha errada; token expirado=401; ausente=401; adulterado=401 | ✅ OK | `auth.service.ts:76-81` usa `DUMMY_PASSWORD_HASH` para e-mail inexistente; `security-negative.e2e-spec.ts:136-173` testa todos; passam |
| CA19 | Frontend: 401 → interceptor único (`jwtInterceptor`) limpa token + redireciona `/login` (exceto login); token lido do envelope `response.data` | ✅ OK | `jwt.interceptor.ts:29-37` trata 401, limpa `TokenStore`, navega `/login` (exceto `/auth/login`); `patients.service.ts` lê `response.data` |
| CA20 | Login com e-mail inexistente executa bcrypt com hash dummy → mesma msg "Credenciais inválidas" | ✅ OK | `auth.service.ts:20-21` `DUMMY_PASSWORD_HASH`; linha 76 `user?.passwordHash ?? DUMMY_PASSWORD_HASH`; teste `CA18: e-mail inexistente e senha errada` passa |

---

## Pendências que bloqueiam o PR

1. **PRD.md desatualizado** — US02 está como `🟡 Ready` (linha 63 do `docs/prd.md`) mas a história está **implementada e testada**; deve virar `🟢 Live`.

2. **`Assume que` da spec sem `// TODO #3` no código** — A spec (linha 68) diz: *"RN09 só tem efeito pleno quando houver atendimentos e cobranças vinculados... Issue #3 (US03) e #4 (US04)"*. Não há `// TODO #3` nem `// TODO #4` em `patients.service.ts` nos métodos `inactivate`/`reactivate` (linhas 121-149) alertando que a regra de bloqueio por histórico ainda não vale. Falta Issue aberta correspondente.

3. **`architecture.md` tem seções marcadas "ainda não implementado" que JÁ estão implementadas nesta branch** — Exemplos:
   - §2.2 ID10: diz "Exception Filter global e ResponseInterceptor inexistentes em `common/`" — mas `all-exceptions.filter.ts` e `transform.interceptor.ts` existem e estão registrados no `app.module.ts`.
   - §2.2 ID14: diz "Swagger em `/docs` inexistente" — mas `swagger.config.ts` + `main.ts` servem `/docs` com Bearer.
   - §5: lista `modules/patients/` como "ainda não implementado" — mas o módulo existe completo.
   - §7 Mapa de Domínios: só tem US01; falta linha para US02 (Pacientes).
   - §4: diz `features/patients/` é "apenas stub com // TODO #2" — mas a feature completa existe (`patient-form`, `patient-profile`, `patients-list`, `patients.service`).
   
   A documentação mente sobre o estado atual — pior que ausente.

4. **`specs/README.md` índice desatualizado** — Linha 6 mostra Issue #2 como `aprovada`; deveria ser `implementada` (conforme convenção da linha 8: estados incluem `implementada`).

---

## Documentação

- **prd.md:** Precisa mudar US02 de `🟡 Ready` para `🟢 Live` (linha 63).
- **architecture.md:** Precisa atualizar §2.2 (IDs 10, 14), §4, §5, §7 para refletir que US02 **já está implementada** (guards globais, Swagger Bearer, módulo patients, feature patients completa, mapa de domínios). Remover marcadores "ainda não implementado" que não valem mais.
- **specs/README.md:** Precisa mudar Issue #2 de `aprovada` para `implementada`.

---

## Matéria-prima para a seção "O que este PR faz e por quê"

- Implementa US02 — Cadastro e Gestão de Pacientes com Comorbidades (CRUD completo + listagem com busca + inativar/reativar)
- Entrega isolamento estrito de dados por fisioterapeuta (regra de dono no Service, 404 sem vazamento)
- Adiciona autenticação global via `JwtAuthGuard` (`APP_GUARD`) com rotas públicas só em `/auth/register` e `/auth/login`
- Entrega RBAC mínimo: enum `Role` (CUSTOMER/ADMIN), papel fixado no servidor no cadastro (`CUSTOMER`), `RolesGuard` global, rota demo `GET /admin/ping` com `@Roles(Role.ADMIN)` provando 403
- Migra schema Prisma: `User.role` (default CUSTOMER) + modelo `Patient` com `userId` obrigatório, FK, índice e unique `(userId, cpf)`
- Swagger em `/docs` com `addBearerAuth()` e `@ApiBearerAuth()` nos endpoints protegidos
- Suíte negativa consolidada (CA17/CA18) cobrindo: sem token=401, papel errado=403, paciente de outro=404, e-mail inexistente/senha errada=mesma msg, token expirado/ausente/adulterado=401
- Frontend: interceptor JWT único trata 401 centralizado (limpa token + redirect `/login`); services leem token do envelope `response.data`
- Timing-attack mitigation no login: bcrypt com hash dummy para e-mail inexistente
- Todos os 20 critérios de aceite (CA1–CA20) cobertos e testados (82 testes API + 58 Web passando)

---

## Decisões

### 1) docs/prd.md: US02 de "Ready" para "Live" (linha ~63)
**Feito:** Status alterado de `🟡 Ready` para `🟢 Live` na linha 63 do `docs/prd.md`.

### 2) apps/api/src/modules/patients/patients.service.ts: Comentários TODO #3 / #4 nos métodos inactivate e reactivate
**Feito:** Adicionados comentários `// TODO #3 / #4: RN09 (bloqueio por atendimentos/cobranças vinculados) só passa a valer quando US03 (#3) e US04 (#4) existirem` nos métodos `inactivate` (linha 122) e `reactivate` (linha 126).

### 3) docs/architecture.md: Correção dos itens marcados incorretamente como "ainda não implementado"
**Verificação e correções realizadas:**
- **ID10 (linha 88):** Já estava correto — Exception Filter (`all-exceptions.filter.ts`) e TransformInterceptor (`transform.interceptor.ts`) existem e estão registrados no `app.module.ts`. Nenhuma alteração necessária.
- **ID14 (linha 89):** Já estava correto — Swagger em `/docs` com `addBearerAuth()` implementado (`swagger.config.ts` + `main.ts`). Nenhuma alteração necessária.
- **§4 (linha 167):** **CORRIGIDO** — `features/patients/` alterado de "ainda não implementado (apenas o stub patients-stub, com // TODO #2)" para "US02 — Cadastro e Gestão de Pacientes (patient-form, patient-profile, patients-list, patients.service)".
- **§5 (linhas 193-210):** **CORRIGIDO** — Árvore de estrutura atualizada:
  - `main.ts`: Exception Filter global agora listado como implementado
  - `common/filters/`: `AllExceptionsFilter (ID10)` existe
  - `common/interceptors/`: `TransformInterceptor (ID10)` existe
  - `common/guards/`: Adicionado `RolesGuard`
  - `common/pipes/`: ValidationPipe registrado via `APP_PIPE` no `app.module.ts`
  - `modules/patients/`: Alterado para "US02 — Cadastro e Gestão de Pacientes (implementado)"
- **§7 (linha 336):** **CORRIGIDO** — Adicionada linha para US02 (Pacientes) no Mapa de Domínios.

### 4) specs/README.md: Status da Issue #2 de "aprovada" para "implementada" (linha 6)
**Feito:** Status alterado de `aprovada` para `implementada` na linha 6 do `specs/README.md`, conforme convenção do próprio arquivo (linha 8 lista `implementada` como estado válido).