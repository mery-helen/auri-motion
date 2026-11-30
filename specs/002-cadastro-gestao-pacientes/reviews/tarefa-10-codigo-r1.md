</Revisor de Código>
<Parecer de Código — Tarefa 10>
**Veredito:** APROVADO

## Resumo da verificação

### Critérios da `spec.md` (CA16, CA17, CA18)
1. **CA16 (Swagger Bearer):**
   - `apps/api/src/swagger.config.ts:3-9` centraliza `buildSwaggerConfig()` com `.addBearerAuth()`.
   - `apps/api/src/main.ts:3,10-11` importa e utiliza `buildSwaggerConfig()` na montagem de `/docs` via `SwaggerModule.setup('docs', ...)`.
   - Os controllers protegidos (`apps/api/src/app.controller.ts:6`, `apps/api/src/modules/patients/patients.controller.ts:14`, `apps/api/src/modules/admin/admin.controller.ts:7`) declaram `@ApiBearerAuth()`, enquanto `apps/api/src/modules/auth/auth.controller.ts` (rotas `@Public()`) não exige Bearer.
   - `apps/api/test/security-negative.e2e-spec.ts:49-87` valida `/docs-json` usando a mesma função `buildSwaggerConfig()`, confirmando `components.securitySchemes.bearer` (`type: 'http'`, `scheme: 'bearer'`), exigência de `bearer` em `/patients`, `/admin/ping` e `/`, e ausência de exigência em `/auth/login`.
   - `docs/architecture.md` (§2, §2.2 ID14, §2.3, §3 e §5) foi atualizado para refletir a implementação viva do Swagger em `/docs` e `buildSwaggerConfig()`.
2. **CA17 (Suíte negativa de acesso contra `AppModule` real):**
   - `apps/api/test/security-negative.e2e-spec.ts:89-134` sobe o `AppModule` real (`Test.createTestingModule({ imports: [AppModule] })`, sobrescrevendo apenas `PrismaService` e `ConfigService`) e exercita os guards/pipes/interceptors/filters globais reais:
     - Sem token em rota protegida (`GET /patients`) → `401` (`erro: 'Unauthorized'`, linhas 112–115).
     - Token com papel insuficiente (`Role.CUSTOMER` em `GET /admin/ping`) → `403` (`erro: 'Forbidden'`, linhas 117–123).
     - Paciente de outro fisioterapeuta (`GET /patients/patient-of-other`) → `404` sem `data` e sem vazamento de dados (linhas 125–134).
3. **CA18 (Casos tristes de autenticação contra `AppModule` real):**
   - `apps/api/test/security-negative.e2e-spec.ts:136-173` valida contra `AppModule`:
     - E-mail inexistente × senha errada em `POST /auth/login` → `401` com a mesma mensagem genérica `'Credenciais inválidas'` (linhas 136–156).
     - Token expirado (`expiresIn: -10`) → `401` (linhas 158–162).
     - Token ausente → `401` (linhas 164–167).
     - Token adulterado (assinado com segredo diferente) → `401` (linhas 169–173).

### Execução das suítes de testes
- `cd apps/api; npm run test:e2e`: **4 arquivos passaram, 14 testes passaram** (incluindo `test/security-negative.e2e-spec.ts` com 8 testes).
- `cd apps/api; npx vitest run`: **8 arquivos passaram, 82 testes passaram**.

## Apontamentos (bloqueiam)
Nenhum apontamento bloqueante.

## Sugestões (não bloqueiam)
- **Import não utilizado** em `apps/api/test/security-negative.e2e-spec.ts:2`: `DocumentBuilder` é importado de `@nestjs/swagger`, mas não é utilizado no arquivo.
- **Simplificação do módulo de teste no bloco CA16** em `apps/api/test/security-negative.e2e-spec.ts:52-67`: o bloco `CA16` monta manualmente imports, controllers e providers globais (`AuthModule`, `PatientsModule`, `PassportModule`, `APP_GUARD`, `APP_INTERCEPTOR`, `APP_FILTER`, `APP_PIPE`), enquanto o bloco `CA17/CA18` (linha 96) importa `AppModule` diretamente. Usar `AppModule` também no bloco `CA16` eliminaria essa duplicação de bootstrap de módulo no arquivo de teste.

## Observações fora do escopo deste diff
- `docs/architecture.md:88,185,192-193`: as descrições de `ID10` e da árvore em `§5` ainda indicam que `GlobalExceptionFilter` (`common/filters/`) e `ResponseInterceptor` (`common/interceptors/`) não foram implementados e que o `ValidationPipe` vive em `main.ts`, embora `AllExceptionsFilter`, `TransformInterceptor` e `APP_PIPE` já existam e estejam registrados em `apps/api/src/app.module.ts`. Candidato a atualização documental em tarefa/issue de manutenção.
</Parecer de Código — Tarefa 10>
