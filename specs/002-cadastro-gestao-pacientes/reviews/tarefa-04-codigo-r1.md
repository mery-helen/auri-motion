# Parecer de Código — Tarefa 4

**Veredito:** APROVADO

## Apontamentos (bloqueiam)

Nenhum.

## Sugestões (não bloqueiam)

1. **Teste valida só o prefixo do hash dummy, não a identidade/validade completa** — `apps/api/src/modules/auth/auth.service.spec.ts:257`
   Regra violada: nenhuma violação de `docs/architecture.md`; sugestão de robustez de teste.
   Prejuízo concreto: `expect(hashArg).toMatch(/^\$2[aby]\$\d{2}\$/)` aceitaria qualquer hash bcrypt, inclusive um hash inválido ou diferente do `DUMMY_PASSWORD_HASH`. Hoje isso não quebra porque o mock envolve `actual.compare` e o teste passou (o `bcrypt.compare` real aceitou o hash e o serviço retornou `UnauthorizedException('Credenciais inválidas')`), mas uma regressão futura que trocasse o dummy por string malformada poderia passar despercebida dependendo do mock. Sugestão: validar formato completo (`/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/`) ou exportar/referenciar a constante em contexto de teste, mantendo o foco no comportamento.

2. **`compareSpy.mockClear()` sem restauração explícita** — `apps/api/src/modules/auth/auth.service.spec.ts:248`
   Regra violada: nenhuma; higiene de teste.
   Prejuízo concreto: baixo no estado atual, pois nenhum outro teste inspeciona contagem de chamadas de `bcrypt.compare`. Se testes futuros passarem a depender do histórico do spy, pode haver acoplamento implícito entre testes. Sugestão: considerar `afterEach(() => vi.mocked(bcrypt.compare).mockClear())` ou garantir isolamento local quando necessário.

## Observações fora do escopo deste diff

- `apps/api/src/main.ts` segue registrando apenas `ValidationPipe` global; ID10/ID14/ID17(validationSchema)/ID18 continuam pendentes conforme `docs/architecture.md` v1.7.0. Não faz parte deste diff, mas permanece como dívida conhecida.

## Evidência

- **Diff revisado (tarefa 4, CA20):** `git diff 276a58d7c86d67951226c4296874836ffe40e16b` limita-se a `apps/api/src/modules/auth/auth.service.ts` e `apps/api/src/modules/auth/auth.service.spec.ts`.
- **Escopo:** alinhado à tarefa 4/CA20 da spec (`specs/002-cadastro-gestao-pacientes/spec.md:39`) — “bcrypt é executado mesmo assim, utilizando um hash dummy pré-computado... mensagem genérica”.
- **Segurança/timing:** `auth.service.ts` passou a calcular `passwordHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH` e sempre executar `await bcrypt.compare(dto.password, passwordHash)`, lançando `UnauthorizedException('Credenciais inválidas')` quando usuário não existe ou senha não confere. Isso remove o early-return que evitava o bcrypt no caso de e-mail inexistente, mitigando enumeração por diferença de tempo/caminho.
- **Dummy hash:** constante pré-computada em módulo (`DUMMY_PASSWORD_HASH`, `$2b$10$...`, 60 chars, prefixo `$2b$10$`) — não é segredo, evita custo de gerar hash por requisição. O formato observado é estruturalmente compatível com bcrypt; não executei verificação runtime isolada além da suíte por restrição de comandos permitidos, mas a suíte passou exercendo o caminho real via `vi.fn(actual.compare)`.
- **Mensagem genérica:** permanece `Credenciais inválidas` no caminho de usuário inexistente/senha inválida, conforme CA20.
- **Vitest/ESM:** mock usa `vi.mock('bcrypt', async (importOriginal) => { const actual = await importOriginal<typeof import('bcrypt')>(); return { ...actual, compare: vi.fn(actual.compare) }; });` — padrão adequado para preservar exportações e espiar `compare` em ESM. O teste afirma chamada única e argumentos (`passwordArg`, `hashArg`), provando que o compare ocorreu no caso de e-mail inexistente.
- **Testes executados:** `cd apps/api; npx vitest run src/modules/auth/auth.service.spec.ts` — **1 arquivo, 11 testes, todos passando**. Saída: `Test Files  1 passed (1)`, `Tests  11 passed (11)`.
