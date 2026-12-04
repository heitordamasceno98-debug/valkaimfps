# Extensão ValkAim — Sincronização VALOX

Extensão Manifest V3 para Chrome e Edge. O pacote de instalação é distribuído como arquivo ZIP separado. Extraia o ZIP em uma pasta permanente antes de carregar a extensão.

## Instalação
1. Abra `chrome://extensions` (Chrome) ou `edge://extensions` (Edge).
2. Ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta extraída `valkaim-valox-sync-extension`.
4. Abra o popup da extensão, informe a URL onde seu ValkAim está publicado e clique em **Salvar e conectar**. O navegador pedirá permissão somente para esse domínio.
5. Abra o VALOX, finalize um exercício e mantenha o relatório visível por alguns segundos.
6. Abra o ValkAim. Os resultados reconhecidos são importados em **VALOX → Histórico**.

## Como funciona
A extensão tenta ler os relatórios renderizados na página e respostas JSON relacionadas a sessões/resultados no próprio domínio do VALOX. A fila fica no armazenamento local da extensão e só é removida quando o ValkAim confirma a importação. Um identificador de origem impede duplicatas.

Quando a interface não expõe a pontuação em texto, o resultado fica aguardando revisão no popup para inserir nome e pontuação. O VALOX não tem uma API pública de resultados documentada; por isso, esta primeira versão precisa ser validada com um relatório real.

A extensão não solicita senha nem envia dados para um serviço externo.
