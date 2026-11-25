# Parecer de Código — Tarefa 3

**Veredito:** APROVADO

## Apontamentos (bloqueiam)
- Nenhum.

## Sugestões (não bloqueiam)
- **`AdminController` registrado direto no `AppModule`** — `apps/api/src/app.module.ts:15,11`. A rota mínima de CA14 não tem dependências, então não há prejuízo concreto agora; mas o padrão declarado do backend é organização por módulo de domínio (`docs/architecture.md:183-204`, ID6 em `:82-86`). Quando `admin` ganhar comportamento real, vale extrair para `AdminModule` em `modules/admin/` para manter a mesma convenção de `AuthModule`.
- **Teste de CA14 valida envelope, mas não o contrato HTTP completo** — `apps/api/src/modules/admin/admin.controller.spec.ts:69,83,97`. Os casos cobrem bem 401/403/200 e o corpo (`erro`/`data`). Como sugestão, poderia também afirmar o shape de erro completo quando o filtro global o padroniza (ex.: presença/forma de `statusCode`/`message` conforme contrato do projeto), reduzindo chance de regressão silenciosa no envelope de erro. Não bloqueia porque o comportamento essencial de CA14 está provado e a suíte passou.

## Evidências
- Diff revisado: `git diff 41a08016b830f41cabe415733bec6366f806e756` (5 arquivos: `app.module.ts`, `roles.decorator.ts`, `roles.guard.ts`, `admin.controller.ts`, `admin.controller.spec.ts`).
- **Ordem dos guards correta**: `JwtAuthGuard` registrado antes de `RolesGuard` em `apps/api/src/app.module.ts:18-19`, garantindo 401 antes da checagem de papel; `JwtAuthGuard` respeita `@Public` (`apps/api/src/common/guards/jwt-auth.guard.ts:13-23`).
- **`RolesGuard` alinhado ao CA14/ID9**: usa `Reflector.getAllAndOverride` em handler/classe (`roles.guard.ts:17-20`), libera rota sem `@Roles` (`:22-24`), lê `request.user.role` e lança `ForbiddenException` quando papel ausente/incompatível (`:26-31`). Usa `Role` do Prisma (`roles.guard.ts:3`, `roles.decorator.ts:2`), compatível com payload `{ sub, role }` do ID9 (`docs/architecture.md:87`).
- **Rota mínima CA14**: `GET /admin/ping` protegido por `@Roles(Role.ADMIN)` e `@ApiBearerAuth()` (`apps/api/src/modules/admin/admin.controller.ts:10-18`), sem funcionalidade administrativa, conforme `specs/002-cadastro-gestao-pacientes/spec.md:33`.
- **Testes cobrem os 3 cenários com clareza**: sem token = 401, token `CUSTOMER` = 403, token `ADMIN` = 200 com `{ ok: true }` no envelope `data` (`apps/api/src/modules/admin/admin.controller.spec.ts:66-98`). Montagem de teste inclui guards globais, interceptor, filtro e validation pipe, próximos do comportamento real.
- Execução solicitada:
  - `cd apps/api; npx vitest run src/modules/admin/admin.controller.spec.ts` → **1 arquivo, 3 testes, todos passando**.
  - `cd apps/api; npx vitest run src/modules/auth/auth.controller.spec.ts src/modules/auth/auth.service.spec.ts` → **2 arquivos, 21 testes, todos passando** (sem regressão percebida no escopo auth).

## Observações fora do escopo deste diff
- `docs/architecture.md` marca Swagger/ID14 como “ainda não implementado” (`:56,89,99-101`), mas o código já possui `@nestjs/swagger` no `package.json`, setup em `main.ts` e decorators em controllers existentes. Não é problema deste diff; é drift de documentação candidato a ajuste/Issue de manutenção.
- O working tree já continha mudanças além do commit revisado (`git status --short` mostrou os mesmos arquivos do diff como adicionados/modificados). A revisão considerou o diff exato informado e o estado atual desses arquivos; não validei outros arquivos fora do escopo.
