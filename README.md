# NUV PRO - Números Virtuais Pro

## 🚀 Sistema de Automação e Revenda de SMS

Plataforma completa para compra, aluguel e gestão de números virtuais para verificação em Telegram e WhatsApp.

## ✨ Funcionalidades Principais

### 📱 Compra de Números
- Filtro inteligente para Telegram e WhatsApp
- Verificação de disponibilidade em tempo real
- Timer de 20 minutos para recebimento de SMS
- Estorno automático se SMS não for recebido
- Suporte a múltiplos países (Rússia, Ucrânia, Índia, Indonésia)

### 📅 Aluguel Mensal
- Números dedicados com renovação recorrente
- Planos: Mensal, Trimestral, Anual
- SMS ilimitados durante o período
- Ideal para empresas e automação

### 💰 Carteira Digital
- Adicionar saldo via PIX
- QR Code dinâmico gerado automaticamente
- Atualização em tempo real via webhook
- Histórico completo de transações

### ⚙️ Painel Administrativo
- Gestão de usuários
- Configuração de margens de lucro
- Alertas de saldo baixo no provedor
- Logs detalhados de todas ativações
- Estatísticas de receita e uso

### 💬 Suporte
- Chat flutuante
- FAQ dinâmico
- Integração com Telegram (@nuvpro_support)
- Resposta rápida (média de 2 horas)

## 🎨 Design

### Estética Futurista
- **Dark Mode** com fundo #050505
- **Azul Neon** (#00D9FF) como cor primária
- Efeitos de **glassmorphism** e **glow**
- Animações suaves em todas interações

### Fontes
- **Montserrat**: Headings
- **Inter**: Body text
- **JetBrains Mono**: Código e números

## 🔧 Tecnologias

### Backend
- **FastAPI** (Python)
- **MongoDB** (Database)
- **Motor** (Async MongoDB driver)
- **httpx** (Async HTTP client)
- **qrcode** (Geração de QR Code PIX)

### Frontend
- **React 19**
- **Tailwind CSS**
- **Shadcn/UI** (Components)
- **Lucide React** (Icons)
- **Recharts** (Gráficos)
- **Sonner** (Toast notifications)

### Integrações (Demo Mode)
- **SMS-Activate**: Provisão de números virtuais
- **SyncPay**: Pagamentos PIX
- **Telegram OAuth**: Autenticação

## 📋 Estrutura do Projeto

```
/app
├── backend/
│   ├── server.py              # API principal
│   ├── services/
│   │   ├── sms_activate_client.py
│   │   ├── syncpay_client.py
│   │   ├── qrcode_generator.py
│   │   └── polling_service.py
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── App.js
│   │   ├── components/
│   │   │   └── Sidebar.js
│   │   └── pages/
│   │       ├── Dashboard.js
│   │       ├── BuyNumbers.js
│   │       ├── RentNumbers.js
│   │       ├── Wallet.js
│   │       ├── AdminPanel.js
│   │       └── Support.js
│   └── package.json
└── README.md
```

## 🔑 Variáveis de Ambiente

### Backend (.env)
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=nuvpro_database
SMS_ACTIVATE_API_KEY=demo_key
SYNCPAY_API_KEY=demo_key
SYNCPAY_SECRET_KEY=demo_secret
SYNCPAY_WEBHOOK_SECRET=demo_webhook_secret
```

### Frontend (.env)
```
REACT_APP_BACKEND_URL=https://your-app.preview.emergentagent.com
```

## 🚦 Como Usar

### 1. Dashboard
- Visualize seu saldo atual
- Veja ativações ativas
- Acompanhe taxa de sucesso

### 2. Comprar Número
1. Selecione o serviço (Telegram, WhatsApp ou Ambos)
2. Escolha o país
3. Clique em "Comprar Agora"
4. Aguarde até 20 minutos pelo SMS
5. Código será exibido automaticamente quando recebido

### 3. Adicionar Saldo
1. Vá em "Carteira"
2. Digite o valor desejado
3. Clique em "Gerar QR Code PIX"
4. Escaneie o QR Code com seu app bancário
5. Saldo é creditado automaticamente após confirmação

### 4. Administração
1. Acesse "Admin" na sidebar
2. Configure margem de lucro (%)
3. Defina limite de alerta de saldo
4. Monitore logs e estatísticas

## 🔄 Fluxo de Compra

```
1. Usuário seleciona serviço + país
   ↓
2. Sistema verifica saldo do usuário
   ↓
3. Consulta disponibilidade no SMS-Activate
   ↓
4. Aplica margem de lucro configurada
   ↓
5. Debita valor da carteira
   ↓
6. Cria ativação com timer de 20 min
   ↓
7. Inicia polling assíncrono de SMS
   ↓
8. [SMS recebido] → Exibe código
   [Timeout] → Estorno automático
```

## 💡 Diferenciais

### ✅ Estorno Automático
Se o SMS não chegar em 20 minutos, o valor é devolvido automaticamente para sua carteira.

### ✅ Polling Inteligente
Sistema verifica o status do SMS a cada 5 segundos sem bloquear outras operações.

### ✅ Filtro de Compatibilidade
Apenas números compatíveis com Telegram/WhatsApp são oferecidos, reduzindo falhas.

### ✅ Admin Completo
Controle total sobre margens, usuários e monitoramento de lucro.

### ✅ Design Premium
Interface moderna e profissional que transmite confiança.

## 📊 Modo Demo

Por padrão, o sistema opera em **modo demo** com:
- Usuário demo: R$ 50.00 de saldo inicial
- SMS-Activate simulado (70% de taxa de sucesso)
- SyncPay PIX simulado
- Números virtuais gerados aleatoriamente

Para usar em produção, configure as chaves reais no `.env`:
- `SMS_ACTIVATE_API_KEY`: Obtenha em sms-activate.org
- `SYNCPAY_API_KEY`: Obtenha em syncpay.com
- `SYNCPAY_SECRET_KEY`: Obtenha em syncpay.com

## 🛡️ Segurança

- ✅ Validação HMAC-SHA256 em webhooks
- ✅ Constant-time comparison para prevenir timing attacks
- ✅ Credentials em variáveis de ambiente
- ✅ Proteção contra CORS
- ✅ Validação de dados com Pydantic

## 📈 Próximas Melhorias

- [ ] Telegram OAuth real (atualmente mock)
- [ ] Histórico de transações PIX
- [ ] Gráficos de uso e receita
- [ ] Sistema de notificações push
- [ ] API para integração externa
- [ ] Suporte a mais países e serviços
- [ ] Dashboard de analytics avançado

## 🤝 Suporte

- **Chat**: @nuvpro_support no Telegram
- **Email**: suporte@nuvpro.com
- **Tempo de resposta**: 2 horas (média)
- **Disponibilidade**: 24/7

## 📝 Licença

© 2026 NUV PRO - Todos os direitos reservados

---

**Desenvolvido com ❤️ usando Emergent AI**
