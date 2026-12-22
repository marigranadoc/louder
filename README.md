# Louder

## Configuração para Supabase

O servidor Node 24 serve a interface, a API e a fila de e-mails. Use um serviço Node persistente com HTTPS. O GitHub guarda o código. O GitHub Actions utiliza um banco efêmero para testes.

1. Execute `supabase/migrations/202612210001_louder.sql` no SQL Editor de um projeto dedicado. O esquema privado `louder` tem RLS e o servidor deve usar a conexão do proprietário. Mantenha o esquema fora da API pública. A migração cria tabelas vazias e preserva o arquivo SQLite local.
2. Nas variáveis privadas do servidor, configure `LOUDER_DATABASE_URL` com a URI PostgreSQL da conexão direta ou do pool de sessão, incluindo senha codificada e TLS verificado. Configure `SUPABASE_URL` com a origem HTTPS do projeto e `SUPABASE_PUBLISHABLE_KEY` com a chave publicável. Nunca inclua credenciais no Git ou em variáveis VITE.
3. Habilite login por e-mail e cadastro de novos usuários. Em Authentication → URL Configuration, defina Site URL como a origem HTTPS do app. Abra o link no mesmo navegador que solicitou a entrada. Para usar código, ajuste o modelo Magic Link para mostrar `{{ .Token }}`. Configure o provedor SMTP do Auth para destinatários externos. A interface aceita de 6 a 10 dígitos. Após verificar o código, o servidor mantém uma sessão própria por sete dias. Sair invalida a sessão local.
4. Configure `PUBLIC_URL` com a origem HTTPS do app e `SMTP_URL`, `MAIL_FROM` e `SUPPORT_EMAIL` para os convites, lembretes e verificações da equipe. Sem esse SMTP a fila fica pendente.
5. Execute `npm ci`, `npm run build` e `npm start`. Verifique /entrar com uma caixa real, teste código inválido e válido, recarregue a página, saia e confirme a entrega de um convite. Sem as variáveis do Supabase, o app usa o fluxo local descrito abaixo.

### Testes de integração

Use `npm run qa` com Chromium disponível. O comando inclui um servidor simulado para validar o contrato HTTP de autenticação em /auth/v1/otp e /auth/v1/verify na porta local do simulador. O aplicativo desse teste usa a porta 3982. A captura é gravada em scratch/login-qa.png. Para PostgreSQL defina LOUDER_TEST_DATABASE_URL em um banco local descartável após aplicar a migração. O teste cria dados. A integração hospedada e a entrega externa de e-mails ainda dependem de um projeto disponível.

Aplicação web para coordenar campanhas musicais privadas. A interface usa português brasileiro, reais e horário de Brasília. Os pagamentos são externos.

## Executar

Use Node.js 24 ou superior. Na pasta do projeto, execute `npm ci`, `npm run build` e `npm start`. Abra http://localhost:3000. As alterações do front-end exigem nova build. A API Express serve a pasta dist. O banco SQLite fica em louder.sqlite por padrão. A variável DB permite escolher outro arquivo persistente.

Sem Supabase Auth e sem SMTP, cada navegador novo recebe um escritório fictício separado. A demonstração permite alternar identidades e não deve receber dados reais. Os perfis e campanhas são fictícios. As fotos ilustrativas vieram do Unsplash. O áudio é um exemplo sintético, sem relação com os títulos apresentados.

## Experimentar

1. Abra Nova campanha, preencha a faixa e avance. Use public/demo.mp3 se não tiver áudio próprio e um endereço HTTPS de referência. A confirmação de direitos em um piloto real exige autorização efetiva.
2. Selecione um contato e gere o convite. Em Criadores, abra o item e escolha Ver como criador. No modo demonstração, o link isolado em outro navegador não autentica o destinatário.
3. Ouça, revise, aceite e envie um link do formato combinado. Para trocar de lado, use o seletor de conta ou Perfil → Minha conta no celular.
4. Em Entregas, confira ou devolva o material. Para testar a coleta sem esperar uma semana, abra Medições pendentes no painel inicial e escolha um dos posts de exemplo. Envie uma captura na janela informada.
5. Confira os dados como gestor. Registre o pagamento externo em Cachês e confirme o recebimento como criador. A exportação CSV usa os itens filtrados.

## Operação com e-mail local sem Supabase Auth

Configure SMTP_URL, MAIL_FROM, PUBLIC_URL com a origem HTTPS acessível aos convidados e SUPPORT_EMAIL para a operação. Reinicie o servidor. O login em /entrar usa um código de seis dígitos com validade de dez minutos. A fila SQLite é processada a cada minuto enquanto o servidor está ativo. Não inclua segredos no pacote ou no navegador.

O proprietário cria o escritório e cadastra o artista. A operação deve confirmar o vínculo por canal independente antes de autorizar convites. Em um terminal administrativo com acesso ao banco, use `node operations.mjs list` para localizar os identificadores. Execute `node operations.mjs verify ID_ESCRITORIO ID_ARTISTA "motivo"` após a checagem. A ação suspend interrompe convites do artista. As ações resume e revoke recebem o identificador de um convite suspenso e um motivo. Restrinja o acesso ao terminal e ao banco.

## Verificação

- `npm test` usa banco em memória para testar isolamento, reserva concorrente, revogação de mídia, revisão, contestação, URLs, arredondamento e indicadores.
- `npm run e2e` requer o servidor local na porta 3000, sem SMTP, e Chromium em /usr/bin/chromium ou no caminho definido por CHROMIUM. O teste cria uma demonstração e percorre campanha, aceite, post, revisão, captura, conferência e pagamento externo.

## Limites do piloto

O PRD refinado está em PRD-Louder-refinado.md. Acesse /sistema após entrar para testar tipografia, cores, controles e transições. A grade, a lista e a fila de audição usam o catálogo privado. Em Convidar, personalize as propostas depois de selecionar os contatos. Cada pessoa pode receber um convite por formato na campanha. Acordos em curso permitem negociação e cancelamento bilateral antes da aprovação. A contestação de valor dura 48 horas após a apuração. Atrasos podem ser sinalizados após o vencimento.

Execute `npm run visual` nas mesmas condições do teste de navegador. A rotina verifica dimensões e navegação, testa larguras de 360 a 1.363 px e cria capturas em scratch/screens.

O banco armazena cada escritório em um documento JSON transacionado e mantém tabelas próprias para sessões, arquivos privados, códigos e fila. A implantação requer controles de volume e retenção, revisão de segurança e LGPD, termos, backups testados, monitoramento e ensaio de carga. O servidor verifica o tipo declarado e a duração do áudio. A conferência do conteúdo, dos direitos e das métricas é humana. Não há validação externa do endereço oficial. SMTP e entrega de e-mails precisam ser testados com o provedor escolhido.

## Testes integrados

Com as dependências instaladas, execute `npm run qa` para compilar a interface e rodar as regras, os cenários complementares, o fluxo completo e a verificação responsiva. São usados bancos temporários, SMTP local sem encaminhamento e as portas 3978, 3979 e 3999. O navegador padrão é /usr/bin/chromium. A variável CHROMIUM permite apontar para outro executável compatível. O comando gera capturas em scratch/screens.

Após a compilação, `node desempenho.mjs` cria uma demonstração isolada na porta 3977 com 100 entregas aceitas e mede 30 recarregamentos do painel. As durações são apresentadas em milissegundos.
