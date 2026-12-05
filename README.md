# ValkAim

Painel pessoal de treino e acompanhamento para VALORANT, com módulo de treinamento VALOX, rotinas A/B/C/D, registro de pontuação por exercício, histórico, recordes, mediana das últimas sessões, partidas, diário e acompanhamento de hábitos.

**Seus dados ficam no seu navegador.** O ValkAim é um site estático: não tem servidor, login nem banco de dados online. Você pode baixar seus dados em um backup JSON e carregá-los em outro navegador ou computador.

## Treinamento VALOX

Acesse **VALOX** no menu para usar as rotinas:

- **A — Precisão e primeiro tiro:** Quick fine-tune, Accurate recognition, Move Counter-strafe Sheriff practice e Quick-paced target confirmation.
- **B — Duelos e ângulos:** Peek practice, Strafe Duel e Bot lateral segurando ângulo.
- **C — Mira dinâmica:** Flick practice range, Smooth aim control, TRACKING / KOzzy Tracking practice e DESTINY bot duel V2 / Gun training combination v1.
- **D — Duelos 1x1 e leitura de strafe:** Strafe Duel (12 min, comece no Platina), Peek practice (7 min) e Bot lateral segurando ângulo (6 min).

Ao registrar uma sessão, informe a pontuação exibida pelo exercício. O ValkAim mantém pontuação separada do tempo de sessão. Na aba **Evolução**, cada exercício mostra a última pontuação, recorde pessoal e mediana das últimas cinco sessões registradas com o mesmo nome.

A página pública do VALOX é https://valox.gg/aim. Para registrar resultados automaticamente, instale a extensão descrita em [extension/README.md](extension/README.md). Ela tenta ler o relatório final e sincroniza quando o ValkAim está aberto; resultados não reconhecidos ficam aguardando revisão.

## Migrar histórico do ValoTrack

1. Abra **Dados e ajustes → Importar histórico do ValoTrack**.
2. Selecione o backup JSON exportado do ValoTrack.
3. Confira a prévia e clique em **Importar sem apagar dados**.

A importação preserva datas, tipo de sessão, duração, energia, resultados, notas e resumo das partidas. IDs de origem já importados são ignorados para evitar duplicação. Resultados de exercícios são normalizados como **pontuação**; atividades registradas em minutos ou segundos continuam como tempo.

## Partidas e acompanhamento

A área **Histórico** mantém partidas do Valorant, anotações e diário de mentalidade. Os dados de ranked importados do ValoTrack permanecem anexados à sessão correspondente. O painel diário calcula o tempo de treino a partir da duração das sessões VALOX.

## Backup e privacidade

Em **Dados e ajustes → Baixar backup**, baixe uma cópia periódica. No Chrome/Edge também é possível escolher um arquivo para gravação automática.

Limpar os dados do navegador apaga o que está nele. O backup é a sua cópia. A sincronização entre aparelhos, quando ativada, envia somente uma cópia criptografada para o espaço KV configurado pelo responsável pela hospedagem.

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # gera o site em dist/
```

## Formato dos dados

O backup é um JSON documentado em [docs/formato-dados.md](docs/formato-dados.md). O campo `valox_sessions` guarda as sessões VALOX e os resultados individuais dos exercícios.

O ValkAim não é endossado pela Riot Games e não reflete as opiniões da Riot Games nem de ninguém envolvido na produção ou gestão de Valorant.


## Extensão de sincronização VALOX

A integração com o navegador mantém uma fila local dos resultados capturados no VALOX e os importa no módulo VALOX do ValkAim. Consulte [extension/README.md](extension/README.md) para instalar e configurar a extensão.
