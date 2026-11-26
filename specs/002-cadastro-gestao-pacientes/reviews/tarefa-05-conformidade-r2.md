# Parecer de Conformidade — Tarefa 5 (rodada 2)

**Veredito:** APROVADO

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — cadastro válido cria paciente vinculado exclusivamente ao `userId` do token (RN01) | atendido | `apps/api/src/modules/patients/patients.controller.ts:23-28`, `apps/api/src/modules/patients/patients.service.ts:11-25`, `apps/api/src/modules/patients/patients.controller.spec.ts:106-144` |
| CA2 — CPF com dígitos verificadores/formato inválido rejeita com erro específico de CPF; nada salvo | atendido | `apps/api/src/modules/patients/cpf.ts:1-24`, `apps/api/src/modules/patients/dto/create-patient.dto.ts:71-75`, `apps/api/src/modules/patients/patients.controller.spec.ts:146-177`, `apps/api/src/modules/patients/patients.service.spec.ts:198-229` |
| CA3 — CPF duplicado na mesma carteira = 409 com mensagem exata; mesmo CPF em carteira de outro fisioterapeuta permitido | atendido | `apps/api/src/modules/patients/patients.service.ts:26-34`, `apps/api/src/modules/patients/patients.controller.spec.ts:199-264`, `apps/api/src/modules/patients/patients.service.spec.ts:95-140` |
| CA4 — campos obrigatórios em branco rejeitados, campos faltantes apontados; nada salvo | atendido | `apps/api/src/modules/patients/dto/create-patient.dto.ts:66-85`, `apps/api/src/modules/patients/patients.controller.spec.ts:179-197`, `apps/api/src/modules/patients/patients.service.spec.ts:176-196` |
| CA15 (escopo Tarefa 5: regra de dono no Service) — `userId` vem do token, operações de paciente filtram por `userId` na camada de serviço | atendido no escopo do diff | `apps/api/src/modules/patients/patients.controller.ts:23-28`, `apps/api/src/modules/patients/patients.service.ts:11,37-41`, `apps/api/src/modules/patients/patients.service.spec.ts:142-164` |

## Apontamentos R1 — verificação

| # | Apontamento R1 | Situação | Evidência |
| --- | --- | --- | --- |
| 1 | Encoding/mojibake nas mensagens CA2/CA3/CA4; testes devem assertar mensagem exata acentuada | atendido | Mensagens legíveis em UTF-8 no código: `CPF inválido.` (`cpf.ts:24`, `create-patient.dto.ts:73-74`), `CPF já está em uso.` (`patients.service.ts:31`), campos obrigatórios acentuados (`create-patient.dto.ts:66-85`). Testes assertam exato: `toContain('CPF inválido.')` (`patients.controller.spec.ts:153,164,175`), `toBe('CPF já está em uso.')` (`patients.controller.spec.ts:215`), `arrayContaining(['Nome é obrigatório.', 'CPF é obrigatório.', 'Telefone é obrigatório.', 'Data de nascimento é obrigatória.', 'CPF inválido.', 'Data de nascimento inválida.'])` (`patients.controller.spec.ts:186-194`), `toThrow(new ConflictException('CPF já está em uso.'))` (`patients.service.spec.ts:104-106`), constraints exatas no DTO (`patients.service.spec.ts:191-195,206,217,228,239-241`). `git grep` não encontrou `normalizeCpf|CPF_LENGTH` nem padrões de mojibake nos arquivos da tarefa. |
| 2 | Service retornava entidade Prisma bruta; criar `PatientResponseDto` e mapear (ID6) | atendido | `PatientResponseDto.fromEntity` criado (`dto/patient-response.dto.ts:1-44`). `PatientsService.create` e `findOwnedById` retornam `Promise<PatientResponseDto>` / `Promise<PatientResponseDto \| null>` e mapeiam via `PatientResponseDto.fromEntity` (`patients.service.ts:11,25,37,41`). Controller tipa retorno como `Promise<PatientResponseDto>` (`patients.controller.ts:26`). Testes verificam `toBeInstanceOf(PatientResponseDto)` (`patients.service.spec.ts:78,163`). |
| 3a | Teste com `userId` no body esperando 400 (forbidNonWhitelisted/CA15) | atendido | `POST /patients rejects userId in body (forbidNonWhitelisted/CA15)` envia `userId: 'user-evil'`, espera 400, `erro` contém `userId`, e `prisma.patient.create` não é chamado (`patients.controller.spec.ts:218-229`). |
| 3b | Teste CPF com dígitos repetidos | atendido | Controller: `rejects CPF with repeated digits (CA2)` com `11111111111`, espera 400 e `CPF inválido.` (`patients.controller.spec.ts:168-177`). DTO/service spec: `rejects CPF with repeated digits` espera constraint `CPF inválido.` (`patients.service.spec.ts:220-229`). |
| 3c | Remover `normalizeCpf` e `CPF_LENGTH` se não usados | atendido | `grep -n "normalizeCpf|CPF_LENGTH" apps/api/src/modules/patients` sem resultados; `cpf.ts` contém apenas `isValidCpf`, `calculateVerifierDigit` e `CPF_INVALID_MESSAGE` (`cpf.ts:1-24`). |

## Evidência de execução

- Diff revisado: `git diff a97d432909dd00dd3a2b75bbf068ec94081525cb` (módulo `patients`, wiring em `app.module.ts`, reviews R1).
- Testes executados: `cd apps/api; npx vitest run src/modules/patients/patients.service.spec.ts src/modules/patients/patients.controller.spec.ts` → **2 arquivos, 19 testes, 19 passaram**.

## Verificações de conformidade/escopo

- **userId do token, nunca do body:** `@CurrentUser() user` → `this.patientsService.create(user.userId, dto)` (`patients.controller.ts:23-28`). `CreatePatientDto` não declara `userId` (`create-patient.dto.ts:65-100`). `ValidationPipe` do teste tem `whitelist: true, forbidNonWhitelisted: true` (`patients.controller.spec.ts:83-88`) e há teste dedicado rejeitando `userId` no body.
- **Sem endpoints fora do escopo da Tarefa 5:** `PatientsController` expõe apenas `POST /patients` (`patients.controller.ts:16-28`). Não há GET/PUT/PATCH/DELETE.
- **CA1-CA4 preservados:** criação vincula `userId`; CPF validado por formato, checksum e dígitos repetidos; P2002 mapeado para 409 `CPF já está em uso.`; campos obrigatórios rejeitados com mensagens específicas.

## Apontamentos

Nenhum.

## Observações (não bloqueantes)

1. **`UpdatePatientDto` e `findOwnedById` permanecem como antecipação fora do alvo mínimo da Tarefa 5.** — `apps/api/src/modules/patients/dto/update-patient.dto.ts`, `apps/api/src/modules/patients/patients.service.ts:37-41`. Não foram objeto dos apontamentos R1 aceitos; não introduzem endpoint/escopo indevido e `findOwnedById` mantém filtro por `userId`. Podem ser mantidos se já previstos para tarefas seguintes, mas seguem sendo superfície além do POST CA1-CA4.
