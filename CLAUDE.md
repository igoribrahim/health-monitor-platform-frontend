# Diretrizes obrigatórias — Health Monitor Platform Frontend

Estas diretrizes devem ser seguidas em todas as tarefas de desenvolvimento do frontend.

## Princípios de engenharia

- **YAGNI:** não implementar funcionalidades que não foram solicitadas.
- **KISS:** priorizar soluções simples, legíveis e fáceis de manter.
- **TDD:** escrever testes antes da implementação das regras e comportamentos, confirmar que falham pelo motivo esperado, implementar o mínimo necessário e refatorar mantendo os testes passando.
- **Idioma:** todo código, comentários, nomes de componentes, variáveis, funções, commits e documentação técnica devem estar em inglês. Este `CLAUDE.md` é a exceção explícita e deve permanecer em português.
- **Comunicação:** ser direto, objetivo e evitar explicações não solicitadas.
- **Design:** manter baixo acoplamento, alta coesão e componentes com responsabilidades claras.
- **Documentação:** manter documentos técnicos em `docs/`, exceto `README.md` e `CLAUDE.md`.

## Stack tecnológica

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Recharts
- ESLint
- Framework de testes compatível com o projeto

## Arquitetura

- Organizar o código por funcionalidades quando fizer sentido.
- Separar componentes visuais, hooks, serviços de API e tipos.
- Evitar lógica de negócio complexa dentro de componentes React.
- Utilizar tipagem estrita.
- Não utilizar `any` sem justificativa.
- Priorizar componentes reutilizáveis somente quando existir reutilização real.
- Não adicionar bibliotecas sem necessidade comprovada.

## Testes obrigatórios

- Criar testes unitários para funções e regras de apresentação.
- Criar testes de componentes para interações relevantes.
- Criar testes de integração para comunicação com o backend.
- Testar estados de carregamento, vazio e erro.
- Criar testes de autorização para funcionalidades restritas.
- Testar fluxos completos quando a feature exigir.
- Nunca considerar uma feature concluída com testes ou lint falhando.

## Segurança e privacidade

O frontend exibirá informações médicas sensíveis. As seguintes regras são obrigatórias:

- Nunca incluir dados reais de pacientes em fixtures, mocks, código ou commits.
- Não registrar informações médicas no console.
- Não armazenar dados de saúde em `localStorage` ou `sessionStorage` sem necessidade e análise de segurança.
- Não expor tokens ou credenciais no navegador.
- Não considerar ocultação de elementos como mecanismo de autorização.
- O backend será responsável por validar permissões.
- Evitar cache persistente de informações médicas.
- Não enviar informações sensíveis para serviços de analytics ou monitoramento sem autorização apropriada.

## Dashboard médico

- Priorizar legibilidade e clareza das informações.
- Utilizar unidades de medida explícitas.
- Mostrar período e origem das medições.
- Diferenciar ausência de dados de valores iguais a zero.
- Exibir estados de carregamento, erro e ausência de registros.
- Não apresentar correlações como relações causais.
- Não gerar diagnósticos automáticos.
- Garantir acessibilidade, responsividade e navegação por teclado.
- Utilizar cores de forma consistente, sem depender exclusivamente delas para comunicar estados.

## Integração com backend

- Centralizar chamadas HTTP.
- Utilizar contratos tipados.
- Tratar erros e indisponibilidade da API.
- Não duplicar regras clínicas que pertencem ao backend.
- Evitar dados simulados fora de ambientes explicitamente destinados à demonstração.

## Fluxo de trabalho

Para cada tarefa:

1. Entender o requisito e inspecionar as configurações e convenções existentes.
2. Identificar componentes afetados.
3. Escrever os testes necessários.
4. Executar os testes e confirmar que falham pelo motivo esperado.
5. Implementar a solução mínima.
6. Executar testes, lint e verificação de tipos; corrigir as falhas antes de concluir.
7. Atualizar a documentação necessária.
8. Resumir alterações e resultados dos testes.
