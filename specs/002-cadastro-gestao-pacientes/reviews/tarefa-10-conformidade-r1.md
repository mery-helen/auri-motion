</Revisor de Conformidade>
<Parecer de Conformidade — Tarefa 10>
**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA16 — Swagger (`/docs`) com botão *Authorize* / `addBearerAuth` e `@ApiBearerAuth` nos endpoints protegidos | atendido | `apps/api/src/swagger.config.ts:3-9`, `apps/api/src/main.ts:10-11`, `apps/api/src/app.controller.ts:6`, `apps/api/src/modules/patients/patients.controller.ts:14`, `apps/api/src/modules/admin/admin.controller.ts:7`, `apps/api/test/security-negative.e2e-spec.ts:49-87` |
| CA17 — Testes negativos de acesso: sem token = 401; papel errado = 403; paciente de outro fisioterapeuta = 404 (CA8) | atendido | `apps/api/test/security-negative.e2e-spec.ts:89-134` |
| CA18 — Casos tristes de autenticação: mesma mensagem genérica para e-mail inexistente e senha errada; token expirado = 401; token ausente = 401; token adulterado = 401 | atendido | `apps/api/test/security-negative.e2e-spec.ts:136-173` |

### Verificações adicionais solicitadas
- **`buildSwaggerConfig()` no `main.ts` e no teste:** `apps/api/src/swagger.config.ts:3-9` define `buildSwaggerConfig()` com `.addBearerAuth()`. Tanto `apps/api/src/main.ts:10-11` quanto `apps/api/test/security-negative.e2e-spec.ts:70-71` consomem essa mesma função para montar o documento Swagger em `/docs` (`/docs-json`), validando que `components.securitySchemes.bearer` existe e que `/patients`, `/admin/ping` e `/` declaram `bearer`, enquanto `/auth/login` (`@Public()`) não declara.
- **`security-negative.e2e-spec.ts` contra `AppModule` real:** O bloco `CA17/CA18 - negativos contra AppModule real` (`apps/api/test/security-negative.e2e-spec.ts:89-174`) instancia `Test.createTestingModule({ imports: [AppModule] })`, sobrescrevendo apenas `PrismaService` e `ConfigService`, exercitando os guards (`JwtAuthGuard`, `RolesGuard`), pipe, filter e interceptor globais reais do `AppModule`.
- **Execução dos testes:**
  - `cd apps/api; npm run test:e2e`: **4 arquivos, 14 testes passaram** (incluindo os 8 testes de `test/security-negative.e2e-spec.ts`).
  - `cd apps/api; npx vitest run`: **8 arquivos, 82 testes passaram**.

## Apontamentos

</Parecer de Conformidade — Tarefa 10>
