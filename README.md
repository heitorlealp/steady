# Steady — v3.0

PWA minimalista privado para acompanhar hábitos, com fundo preto, interface em português, cartões translúcidos com gradiente leve no topo e cor independente para cada hábito. Sem login, anúncios, dependências externas, frameworks ou backend.

## 1. Atualizar a versão anterior sem perder os hábitos

1. Na versão antiga, abra a engrenagem e **exporte o backup JSON** antes de alterar arquivos.
2. Extraia este ZIP. Se o app antigo estiver publicado no GitHub Pages, substitua os arquivos do repositório atual pelos arquivos extraídos (incluindo `motivation.js`, a pasta `icons`, manifest e Service Worker).
3. Faça commit, aguarde a publicação, abra novamente o app online e atualize/reabra até que a versão Steady apareça.
4. Se usar o mesmo domínio, navegador/perfil e instalação, o app tenta ler automaticamente os dados antigos: a chave localStorage original foi preservada. Se não aparecerem, importe o backup v1 na engrenagem do Steady.
5. Se estiver migrando para outro endereço, outro navegador ou outra instalação, importe o backup manualmente. **Nunca envie o JSON de backup para o GitHub.**
6. O sistema pode manter o nome/ícone anterior de um PWA já instalado. Depois de exportar os dados, se quiser, remova o ícone antigo e adicione o novo atalho; se o armazenamento não acompanhar a instalação, restaure o backup.

A v3 mantém o mesmo formato de dados da v2 e aceita backups v1 e v2. A migração de dados v1 é automática. A redução dos presets não exclui nenhum hábito já cadastrado.

## 2. Rodar gratuitamente no Windows

Extraia o ZIP e clique duas vezes em `INICIAR-WINDOWS.bat` (Python 3 necessário). No browser, abra `http://localhost:8000`. Se preferir usar terminal, na pasta do app execute:

    py -3 -m http.server 8000 --bind 127.0.0.1

Mantenha o terminal aberto enquanto usa o servidor. Ctrl+C encerra. Se não tiver Python, instale-o gratuitamente em https://www.python.org/downloads/windows/ ou use outro servidor HTTP estático.

Não abra index.html por duplo clique; módulos JavaScript e instalação offline precisam de HTTP local ou HTTPS.

## 3. Publicar no GitHub Pages

Faça commit dos arquivos extraídos (não só do ZIP) na raiz da branch main de um repositório. Abra Settings → Pages → Deploy from a branch → main → / (root) → Save. Após publicar, abra a URL HTTPS fornecida.

O código poderá ser público em um repositório gratuito. Os hábitos não fazem parte dos arquivos e o app não os envia ao servidor. Guarde backups fora do repositório.

### iPhone
Abra a URL HTTPS no Safari, toque Compartilhar → Adicionar à Tela de Início e confirme. Abra pelo ícone Steady.

### Windows
No Chrome ou Edge, use a opção Instalar aplicativo (ou o ícone de instalação, quando exibido).

O cache PWA torna o app disponível offline depois da instalação do Service Worker. O navegador pode limpar dados/caches; exporte backups periodicamente.

## Novidades do Steady 3.0

- Layout inspirado nas três referências: fundo preto, vidro discreto, gradientes leves no topo dos cartões, detalhe com anel e contador central.
- Navegação em três abas: Progresso, Check-in e Motivação. A tela de Progresso não tem mais o atalho inferior da revisão.
- Presets: Açúcar refinado, Refrigerante, Fast food e Criar do zero. Hábitos personalizados existentes são preservados.
- Até 364 dias, o resumo apresenta dias e horas (por exemplo, 14 dias, 6h). A partir de 365 dias, usa anos de 365 dias e o total bruto, por exemplo: 1 ano e 12 dias (377d). O cronômetro secundário continua atualizado.
- O detalhe mostra as ações Tô firme e Recaída/Interrompi. Uma recaída continua a exigir a escolha da data real e a confirmação antes de reiniciar.

## 4. Datas reais de início e recaída

Ao criar um hábito, selecione a data e hora reais em que o ciclo começou, mesmo que tenha sido há meses ou anos. Na edição, é possível corrigir o início do ciclo atual sem sobrepor ciclos arquivados; check-ins anteriores ao novo início são excluídos desse ciclo.

Em Check-in → Tive recaída, selecione a data e hora do acontecimento. O app pede confirmação antes de salvar. A tentativa anterior termina nesse instante; a tentativa atual começa nesse mesmo instante. Por isso, se a recaída ocorreu ontem, o contador já contabiliza o tempo decorrido desde ontem, e não começa do zero no instante do registro.

O recorde é calculado a partir dos ciclos encerrados. Não é necessário abrir o app para o tempo avançar. As datas não podem estar no futuro nem antes do início do ciclo atual. O relógio/fuso do próprio dispositivo determina o tempo e as datas locais.

Check-ins anteriores à data de recaída são arquivados; os dos dias posteriores permanecem no novo ciclo. A data da recaída fica neutra até uma nova confirmação, pois a v1 armazenava somente o dia do check-in, sem sua hora precisa.

## 5. Metas

A meta não muda automaticamente. Ao alcançar 100%, o cartão sinaliza a conclusão e, no detalhe, aparece **Definir próxima meta**. Escolha 14, 21, 30, 50, 60 dias ou outro total que seja maior que o tempo já alcançado. Se já passou de um ano, as sugestões serão compatíveis com esse tempo.

A meta é o total em dias desde o início do ciclo, não dias adicionais. A escolha não reinicia o contador. Se ocorrer uma recaída confirmada, o próximo ciclo volta à meta inicial cadastrada.

## 6. Motivação

A aba Motivação exibe uma das 120 frases originais, selecionada pelo dia local, sem chamadas à internet. A frase de uma data específica é estável; a lista dos dias anteriores pode ser expandida até 365 dias. As frases se repetem em um ciclo de 120 dias.

## 7. Revisão diária e lembretes

Na barra inferior, toque **Check-in** para revisar os hábitos. A aba Progresso contém apenas os hábitos e seus progressos. Você pode confirmar, registrar uma recaída na data real, ou deixar em branco. Não confirmar um hábito nunca causa punição ou reinício automático.

Na engrenagem, escolha um horário e ative Lembrete no app. Salve. Quando o app estiver aberto e houver revisão pendente, ele mostra um aviso no horário ou quando você voltar ao app, no máximo uma vez por dia. Se autorizar as notificações e o navegador tiver suporte, ele também tenta exibir uma notificação do sistema pelo Service Worker enquanto o app estiver aberto.

### Aviso com o iPhone fechado, sem backend

Esta versão é estática: não existe um servidor de Web Push. O iPhone não garante execução de temporizadores de um PWA fechado.

1. Em Configurações, escolha um horário e toque **Baixar lembrete diário (.ics)**.
2. Salve/abra o arquivo em um aplicativo de calendário que suporte importação iCalendar. Confirme o evento recorrente e o alerta.
3. Verifique se as notificações do calendário estão ativadas. Se o iPhone não oferecer importação do arquivo, crie um lembrete recorrente no aplicativo Lembretes da Apple: nome “Steady — Revisão diária”, horário escolhido e repetição diária.
4. O calendário ou Lembretes é que enviará o alerta mesmo com o Steady fechado, conforme as configurações do sistema. O Steady não controla nem remove automaticamente esses eventos. Exclua o evento anterior se mudar de horário e importar outro.

O evento não inclui nomes de hábitos, recaídas ou motivos. A autorização/teste de notificação depende do navegador, instalação, HTTPS, permissões e configurações do sistema. Em iOS, Web Push para apps de tela inicial está disponível a partir do iOS 16.4; a entrega em segundo plano exige infraestrutura push (não implementada).

## 8. Privacidade

- Mesmo armazenamento local e modelo de backup JSON, sem transmissão de hábitos à rede.
- Sem login ou criptografia do backup/localStorage. Proteja o arquivo de backup.
- O cache do SW armazena apenas o shell, não os dados de hábitos.
- Sem sincronização automática; exporte e importe JSON entre dispositivos.
- A importação substitui os dados existentes após confirmação.
- O nome inglês e tema negro são fixos; a cor selecionada para cada hábito forma o gradiente do cartão e do progresso.

## 9. Estrutura

- `index.html`: estrutura e navegação.
- `styles.css`: estilo preto e vidro/gradientes.
- `app.js`: interface e eventos.
- `model.js`: datas, metas, ciclos, revisão e calendário.
- `storage.js`: dados, validação e migração de backups.
- `motivation.js`: frases originais e calendário de motivação.
- `manifest.json`, `sw.js`, `icons/`: instalação e cache PWA.
- `tests/model.test.js`: 27 testes automatizados de regras e dados.
- `INICIAR-WINDOWS.bat`, `package.json`, `.nojekyll`: execução/desenvolvimento e publicação.

## 10. Validação

Execute `npm test` com Node.js 18+ instalado (não há dependências). Os 27 testes passaram no ambiente de desenvolvimento, incluindo datas retroativas, início de 500 dias atrás, recaída ontem, metas, recorde, migração v1, frases e lembretes ICS.

O navegador gráfico de teste não estava disponível no ambiente. Verifique no iPhone físico e no Windows:

- Cadastrar um hábito com início de um ano atrás, confirmando o contador.
- Definir uma cor personalizada, conferir o gradiente no cartão e no detalhe.
- Abrir a aba Check-in, registrar um hábito e voltar à aba Progresso.
- Simular uma recaída de ontem, verificando ciclo anterior, recorde e tempo atual.
- Chegar a 100% e definir nova meta, sem reiniciar o contador.
- Conferir as abas, a frase de hoje e a lista de dias anteriores.
- Acionar revisão diária; deixar outros hábitos sem check-in.
- Exportar, importar e conferir o backup antigo.
- Instalar em HTTPS, abrir uma vez online, ativar modo avião e reabrir.
- Autorizar/testar notificação e conferir o lembrete do calendário do celular.

Ao publicar alterações futuras, troque o identificador CACHE em sw.js para garantir atualização coordenada de HTML, JS e CSS. Não apague localStorage.
