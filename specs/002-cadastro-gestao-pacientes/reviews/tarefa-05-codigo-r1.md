# Parecer de Código — Tarefa 5

**Veredito:** APONTAMENTOS

## Escopo revisado
- Spec: `specs/002-cadastro-gestao-pacientes/spec.md` (CA1-CA4, CA15 parte Service)
- Arquitetura: `docs/architecture.md`
- Diff: `git diff a97d432909dd00dd3a2b75bbf068ec94081525cb`
- Testes executados: `cd apps/api; npx vitest run src/modules/patients/patients.service.spec.ts src/modules/patients/patients.controller.spec.ts` — **2 arquivos, 16 testes, todos passando**.

## Apontamentos (bloqueiam)

1. **Service retorna entidade Prisma bruta ao controller** — `apps/api/src/modules/patients/patients.service.ts:10-23,35-39`
   Regra violada: `docs/architecture.md` ID6 — "Service jamais retorna entidade Prisma bruta para o controller — usa DTO de resposta."
   Evidência: `create()` retorna `prisma.patient.create(...)` diretamente e `findOwnedById()` retorna `prisma.patient.findFirst(...)`. O controller repassa o resultado sem mapear para DTO de resposta (`patients.controller.ts:22-24`).
   Prejuízo concreto: o contrato HTTP fica acoplado ao shape do Prisma/modelo; qualquer campo interno futuro (ou mudança de schema) vaza sem revisão explícita de contrato. Também dificulta controlar o que é exposto por endpoint.

2. **Mensagens de validação/erro estão corrompidas (encoding), quebrando o feedback exigido por CA2/CA3/CA4** — `apps/api/src/modules/patients/cpf.ts:30`, `apps/api/src/modules/patients/dto/create-patient.dto.ts:59,67-100`, `apps/api/src/modules/patients/patients.service.ts:29`, e espelhado nos testes (`patients.service.spec.ts:41,95,195,201`, `patients.controller.spec.ts:58,171-179,201`).
   Regra violada: CA2/CA3/CA4 exigem erro específico de CPF/campos faltantes; qualidade/sustentabilidade — mensagens user-facing precisam ser legíveis.
   Evidência: no código lido, as strings aparecem como `CPF invǭlido.`, `Nome Ǹ obrigat��rio.`, `Data de nascimento nǜo pode ser futura.`, `CPF jǭ estǭ em uso.`, `Hist��rico cl��nico...`. Os testes passam porque verificam substrings como `CPF`, `Nome`, `nascimento`, `futura`, mascarando a corrupção.
   Prejuízo concreto: o cliente/Swagger/UI exibirá texto ilegível ao usuário final, invalidando a clareza de erro exigida pelos critérios de aceite. A suite atual não detecta a regressão.

## Sugestões (não bloqueiam)

- **DTO Swagger incompleto** — `apps/api/src/modules/patients/dto/create-patient.dto.ts`. O controller tem `@ApiBody/@ApiResponse`, mas o DTO não declara `@ApiProperty`/descrições/exemplos. Como `main.ts` já expõe Swagger em `/docs`, documentar os campos melhora a contrato vivo; não é bloqueio de ID14 porque o próprio `architecture.md` marca ID14 como ainda não implementado.
- **`UpdatePatientDto` e `findOwnedById` são esqueleto fora do alvo mínimo da tarefa** — `dto/update-patient.dto.ts`, `patients.service.ts:35-39`. Não introduzem escopo indevido perigoso: `UpdatePatientDto` não é usado e `findOwnedById` filtra por `id` e `userId`. Ainda assim, como não são exigidos por CA1-CA4/CA15 parcial, vale manter apenas se já houver tarefa seguinte consumindo; caso contrário, aumentam superfície sem cobertura de endpoint.
- **Cobertura de testes pode ser mais incisiva** — Os testes cobrem bem CA1-CA4, 409 por duplicidade na mesma carteira, permissão para outro fisioterapeuta, auth 401 e escopo por `userId` no service. Faltam casos úteis: rejeição de campo extra/`userId` no body (prova `forbidNonWhitelisted`), CPF com todos dígitos iguais, `comorbidities` com item não-string/duplicado no nível controller, e asserção do conteúdo exato das mensagens após corrigir encoding.
- **`normalizeCpf`/`CPF_LENGTH` sem uso** — `apps/api/src/modules/patients/cpf.ts:1-5`. Código morto pequeno; remover ou usar para normalização explícita evita ambiguidade sobre aceitar CPF formatado.

## Observações fora do escopo deste diff

- `docs/architecture.md` está desatualizado em vários pontos frente ao código atual: marca ID10/ID14/ID17-validationSchema como não implementados, mas `main.ts` já configura Swagger, `app.module.ts` já registra `ValidationPipe`/`AllExceptionsFilter`/`TransformInterceptor` como APP_* e há filtro/interceptor em `common/`. Não é problema deste diff, mas gera ruído para revisões futuras; candidato a Issue de alinhamento documental.
- O envelope de erro real do repo é `{ statusCode, erro }` (`AllExceptionsFilter`), enquanto ID10 no architecture descreve `{ error: { code, message } }`. Divergência pré-existente; não avaliada como defeito da tarefa 5.

## Verificação de segurança/aderência solicitada

- **userId do token, nunca do body:** OK. `PatientsController.create` recebe `@CurrentUser()` e passa `user.userId` ao service (`patients.controller.ts:22-23`); `CreatePatientDto` não contém `userId`.
- **Service recebe userId explícito:** OK (`patients.service.ts:10`).
- **Validação CPF módulo 11:** Implementada em `cpf.ts` (11 dígitos, rejeita repetidos, dois dígitos verificadores). Testes cobrem checksum e formato inválidos.
- **Mapeamento 400/409:** 400 via ValidationPipe/global filter para DTO inválido; 409 via `ConflictException` no service para P2002. Controller documenta 400/409.
- **Aderência NestJS camadas:** Controller fino e delega; validação em DTO; persistência via PrismaService. **Ressalva bloqueante:** falta DTO de resposta (ID6).
- **ValidationPipe/envelope:** ValidationPipe global com `transform`, `whitelist`, `forbidNonWhitelisted` registrado em `app.module.ts`; teste de controller replica configuração. Envelope de sucesso via `TransformInterceptor`.
- **Swagger:** Decorators presentes no controller; DTO sem `@ApiProperty`.
- **UpdatePatientDto/findOwnedById sem escopo indevido:** Não introduzem acesso indevido. `findOwnedById` inclui `userId` no where; `UpdatePatientDto` é apenas tipo derivado, sem endpoint. Ambos são antecipação fora do escopo mínimo da tarefa 5.
