# Changelog

All notable changes to Evolution Manager v2 will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- "Gerar Código de Pareamento" volta a mostrar o código de 8 caracteres (2026-12-30). Com o número em "Conectando", a Evolution ignora o telefone e devolve o código vazio, e o painel não avisava. Agora o painel fecha a tentativa sem vínculo, abre pelo número (com o 55, que faltava no cadastro) e espera o código; o mesmo código vale por cerca de 3 minutos (a Evolution trocava a cada 45 s e invalidava o anterior; corrigido na imagem da VPS, `/docker/evolution/build-codigo`), o código só aparece depois que o WhatsApp confirma o pedido (antes, recusado com 429, aparecia um código sem valor), a tela segue o formato do WhatsApp Web (`src/components/conexao-por-codigo.tsx`), com "Copiar código" e Ctrl+C que pegam os 8 caracteres juntos, e qualquer falha aparece escrita. Número já vinculado que só oscilou nunca é fechado. Regras em `src/lib/codigoPareamento.ts`.
- Login, histórico e diagnóstico apontam para a API do Gestão na VPS (2026-12-30). O build ainda usava o Supabase hospedado, aposentado em 12/12, e o login recusava qualquer senha com "Não foi possível entrar".
- Login com e-mail e senha do Gestão (2026-11-15). A tela de login pede só e-mail e senha e usa o Supabase Auth do Gestão; a tela e a lógica de "URL do servidor + API key" foram removidas, junto com a entrada por `?acesso=<token>`. A URL da Evolution é fixa (`https://evo.luminaresc.com.br`). Depois do login o painel busca a API key global na edge `evolution-manager-key` (só master_admin; os demais veem "Sem permissão") e guarda só em memória. A sessão do Supabase fica salva no navegador: abrir `/manager` de novo entra direto até clicar em "Sair" (signOut + limpa a chave). Todas as rotas `/manager/*` exigem sessão. Detalhe em `docs/login-supabase.md`.
- Logs e Diagnóstico refeita como log do que aconteceu (2026-11-14). Um cartão por número (selo Tempo real / Atrasado / Reconectando / Desconectado, última recebida e enviada, quedas, reinícios, mensagens atrasadas e falhas no período) e a linha do tempo "O que aconteceu": queda e reconexão com o tempo que levou, reinício com quem fez (painel, Gestão ou vigia automático, com o motivo), "Evolution reiniciou" quando 3 ou mais números voltam juntos em 90 s, alerta de atraso e de silêncio, lote de mensagens atrasadas, envio que falhou e mídia que não baixou. Filtros: período (6 h a 7 dias), número e tipo (Problemas, Quedas e conexão, Reinícios, Mensagens e mídia, Tudo). Bloco Mensagens lista cada mensagem com a hora de chegada, contato, prévia e situação (na hora, atrasada, mídia com erro). Atualiza sozinha a cada 1 min. Os dados vêm do Gestão pela edge `evolution-painel-acesso` (ação `diagnostico`, função SQL `wa_log_diagnostico`), autorizada pela chave global da sessão; com chave de instância a tela avisa que o log só abre pelo Gestão. A conferência de webhook e proxy virou o bloco "Configuração na Evolution", abaixo do log. Regras em `src/lib/diagnostics/log.ts` (testadas em `log.test.ts`).
- "Reiniciar" mostra o estado real: badge "Reiniciando…" no card, no bloco de conexão, na lista e nos contadores. Confere a conexão a cada 2 s; "Conectado" só com a troca de estado depois do clique (ou conexão recente após 8 s). Sem resposta em 60 s, com botão "Tentar de novo". O horário do clique fica em sessionStorage por instância. Só front; a regra é a mesma do Gestão (`faseReinicio`).

### Added
- Histórico de reinício, desconexão e reconexão por instância, com horário e quem fez, em Diagnóstico (ao escolher a instância). Grava e lê pela edge `evolution-painel-acesso` (ações `registrar` e `eventos`), autorizada pela chave da própria instância.
- Open source preparation with comprehensive documentation
- GitHub issue templates and PR templates
- Security policy and vulnerability reporting process
- Docker Compose setup for easy deployment
- Code quality tools (Prettier, ESLint configurations)

### Changed
- Updated package.json with proper metadata and repository information
- Improved project structure for open source development

## [2.0.0] - develop

### Added
- Modern React + TypeScript + Vite architecture
- Comprehensive dashboard for Evolution API management
- Multi-language support (PT-BR, EN-US, ES-ES, FR-FR)
- Dark/Light theme support with system preference detection
- Real-time WebSocket integration for live updates
- Responsive design for desktop and mobile devices

#### Chat Management
- WhatsApp chat interface with message history
- Media file handling and preview
- Contact management and search
- Message status tracking

#### Chatbot Integrations
- **OpenAI** - GPT-powered conversations with customizable settings
- **Dify** - AI workflow automation platform integration
- **Typebot** - Visual flow builder for conversational experiences
- **Chatwoot** - Customer support platform integration
- **Flowise** - Low-code AI application builder
- **N8N** - Workflow automation platform
- **Evolution Bot** - Built-in chatbot functionality

#### Event Integrations
- **Webhook** - HTTP event delivery with retry logic
- **WebSocket** - Real-time event streaming
- **RabbitMQ** - Message queue integration
- **SQS** - Amazon Simple Queue Service integration
- **Apache Kafka** - Event streaming platform support

#### Instance Management
- Multi-instance dashboard with status monitoring
- Instance creation and configuration
- QR code display for WhatsApp connection
- Connection status and health monitoring
- Bulk operations for multiple instances

#### User Interface
- Modern UI components built with Radix UI
- Tailwind CSS for consistent styling
- Accessible design following WCAG guidelines
- Keyboard navigation support
- Loading states and error handling

#### Configuration Management
- Instance settings and behavior configuration
- Proxy configuration for network routing
- Authentication and security settings
- Integration-specific configurations

### Technical Features
- TypeScript for type safety and better developer experience
- React Query for efficient data fetching and caching
- React Hook Form with Zod validation
- Socket.io client for real-time communication
- Recharts for data visualization
- Internationalization with react-i18next

### Security
- Input validation and sanitization
- CSRF protection
- Secure authentication handling
- Content Security Policy support

### Performance
- Code splitting and lazy loading
- Optimized bundle size
- Efficient re-rendering with React optimization
- Caching strategies for API responses

## [1.x.x] - Legacy Versions

Previous versions of Evolution Manager (v1.x.x) are now considered legacy.
For migration guides and legacy documentation, please refer to the
[Migration Guide](docs/MIGRATION.md).

---

## Release Notes Format

### Types of Changes
- **Added** for new features
- **Changed** for changes in existing functionality
- **Deprecated** for soon-to-be removed features
- **Removed** for now removed features
- **Fixed** for any bug fixes
- **Security** for vulnerability fixes

### Version Numbering
We follow [Semantic Versioning](https://semver.org/):
- **MAJOR** version for incompatible API changes
- **MINOR** version for backwards-compatible functionality additions
- **PATCH** version for backwards-compatible bug fixes

### Contributing to Changelog
When contributing to the project, please update the `[Unreleased]` section
with your changes. The maintainers will move entries to the appropriate
version section during release preparation.

---

**Evolution Manager v2** - Built with ❤️ by the Evolution API Team
