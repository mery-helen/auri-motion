# Parecer de Código — Tarefa 5 (Rodada 2)

**Veredito:** APROVADO

## Escopo revisado
- Spec: `specs/002-cadastro-gestao-pacientes/spec.md` (CA1-CA4, CA15 parte Service).
- Arquitetura: `docs/architecture.md` (régua: ID6/ID7/ID10 envelope real, camadas NestJS).
- Diff: `git diff a97d432909dd00dd3a2b75bbf068ec94081525cb`.
- Testes executados: `cd apps/api; npx vitest run src/modules/patients/patients.service.spec.ts src/modules/patients/patients.controller.spec.ts` — **2 arquivos, 19 testes, todos passando**.

## Verificação dos apontamentos R1

1. **ID6 — DTO de resposta (resolvido).** `PatientsService.create` e `findOwnedById` retornam `PatientResponseDto` e mapeiam via `PatientResponseDto.fromEntity(...)`, sem devolver entidade Prisma bruta (`apps/api/src/modules/patients/patients.service.ts:11,25,37,41`). Controller tipa o retorno como `Promise<PatientResponseDto>` (`apps/api/src/modules/patients/patients.controller.ts:23-27`). O DTO mapeia campos explicitamente (`apps/api/src/modules/patients/dto/patient-response.dto.ts:15-43`), evitando vazamento acidental de shape do Prisma. Evidência de teste: service asserts `toBeInstanceOf(PatientResponseDto)` (`patients.service.spec.ts:78,163`).

2. **Encoding/mensagens exatas CA2/CA3/CA4 (resolvido).** Mensagens user-facing estão legíveis e acentuadas no código: `CPF inválido.` (`cpf.ts:24`, `create-patient.dto.ts:29,74`), `CPF já está em uso.` (`patients.service.ts:31`, `patients.controller.ts:22`), `Nome é obrigatório.`, `Telefone é obrigatório.`, `Data de nascimento é obrigatória.`, `Data de nascimento não pode ser futura.`, `Data de nascimento inválida.` (`create-patient.dto.ts:58,66-68,77-84`). Busca por padrões de mojibake nos arquivos do módulo não encontrou ocorrências. Testes agora assertam mensagens exatas/esperadas, não só substrings ASCII: controller usa `toContain('CPF inválido.')`, `toBe('CPF já está em uso.')`, e `toEqual(expect.arrayContaining([...mensagens exatas...]))` para campos faltantes (`patients.controller.spec.ts:153,164,175,186-195,215`); service valida constraints com mensagens exatas (`patients.service.spec.ts:191-195,206,217,228,240`).

3. **Cobertura promovida 3a/3b/3c (resolvida).** 
   - **3a userId no body:** `POST /patients rejects userId in body (forbidNonWhitelisted/CA15)` envia `userId: 'user-evil'`, espera 400 com erro contendo `userId` e `prisma.patient.create` não chamado (`patients.controller.spec.ts:218-229`). Prova `ValidationPipe forbidNonWhitelisted` e que `userId` não entra pelo body.
   - **3b CPF repetido:** controller e DTO validam `11111111111` com erro `CPF inválido.` e sem persistência (`patients.controller.spec.ts:168-177`, `patients.service.spec.ts:220-229`).
   - **3c código morto:** `normalizeCpf`/`CPF_LENGTH` não existem no módulo (`cpf.ts` contém apenas `isValidCpf`, `calculateVerifierDigit`, `CPF_INVALID_MESSAGE`).

## Verificações de qualidade/segurança (R2)

- **ID6/contrato:** Atendido pelo `PatientResponseDto` com mapeamento explícito.
- **Camadas NestJS:** Controller fino, delega ao service; DTO valida entrada; service usa PrismaService e mapeia P2002 para `ConflictException` (`patients.service.ts:24-33`). Sem acesso a DB no controller.
- **Segurança/CA15 parcial:** `userId` vem exclusivamente de `@CurrentUser()` e é passado explicitamente ao service (`patients.controller.ts:24-27`); `CreatePatientDto` não declara `userId`; service persiste com `userId` do argumento e `findOwnedById` filtra por `id` e `userId` (`patients.service.ts:15,39`).
- **Validação/CPF:** Módulo 11 com rejeição de formato, tamanho, não-dígitos e repetidos (`cpf.ts:1-22`). DTO aplica `@IsCpf`, `@Matches`, obrigatoriedade e mensagens específicas (`create-patient.dto.ts:71-75`).
- **400/409/envelope:** 400 coberto por ValidationPipe global + cenário de teste; 409 por `ConflictException` com mensagem exata. Testes de controller rodam com `ValidationPipe({ transform, whitelist, forbidNonWhitelisted })`, `TransformInterceptor` e `AllExceptionsFilter`, compatíveis com o comportamento real da API.
- **Escopo:** Apenas `POST /patients` exposto; `UpdatePatientDto` e `findOwnedById` permanecem sem endpoint/uso externo no diff, sem ampliar superfície HTTP.

## Sugestões (não bloqueiam)

- **Swagger no DTO:** `CreatePatientDto` e `PatientResponseDto` não têm `@ApiProperty`; o contrato vivo em `/docs` fica menos descritivo. Não bloqueia porque ID14 está marcado como não implementado no `architecture.md`, mas vale alinhar quando Swagger for endurecido.
- **Artefatos antecipados:** `UpdatePatientDto` e `findOwnedById` seguem fora do alvo mínimo da tarefa 5. Mantê-los é aceitável se já planejados para tarefas seguintes; caso contrário, podem ser removidos para reduzir superfície sem cobertura de endpoint.

## Observações fora do escopo deste diff

- `docs/architecture.md` segue desatualizado em relação ao estado real de ID10/ID14/ID17/ID18 e à estrutura de `common/`/Swagger (observação já registrada na R1). Candidato a issue de alinhamento documental, não defeito da tarefa 5.
