# Formato do arquivo de dados (versão 1)

O backup do ValkAim é um arquivo JSON em UTF-8, normalmente chamado `valkaim-AAAA-MM-DD.json`. É o mesmo objeto que o app guarda no navegador, então o que está no arquivo é tudo o que existe.

Datas são texto `AAAA-MM-DD` no horário local de quem registrou. Horários completos (`created_at`, `updated_at`, `exportado_em`) são ISO 8601 em UTC. Os `id` são números inteiros únicos no arquivo inteiro.

## Raiz

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `formato` | `"valkaim"` | Identifica o arquivo. Obrigatório. |
| `versao` | número | Versão do formato. Hoje `1`. O app recusa arquivos de versão maior que a sua. |
| `exportado_em` | texto ISO | Quando o arquivo foi gerado. Opcional. |
| `metas` | objeto | Perfil e metas diárias. |
| `diario` | lista | Um registro por dia. |
| `kovaaks` | lista | Runs do KovaaK's. |
| `aimlab` | lista | Runs do Aim Lab. |
| `aimbeast` | lista | Runs do Aimbeast. Backups antigos sem essa lista continuam válidos. |
| `partidas` | lista | Partidas de Valorant registradas. |
| `reacao` | lista | Sessões do teste de reação. |
| `mentalidade` | lista | Diário de mentalidade em 3 colunas. |
| `treino_forca` | lista | Treinos de musculação. |
| `aquecimento` | lista | Cenários do aquecimento legado. |
| `valox_sessions` | lista | Sessões VALOX e resultados individuais. Backups antigos sem essa lista continuam válidos. |
| `classificacao` | objeto | Tipo de mira escolhido à mão por cenário. Opcional; backups antigos sem ele continuam válidos. |
| `proximo_id` | número | Próximo id livre. |

Campos que faltarem são preenchidos com o padrão na importação; campos desconhecidos são ignorados.

## `metas`

| Campo | Tipo | Padrão |
| --- | --- | --- |
| `target_water_ml` | número | 3000 |
| `target_aim_minutes` | número | 60 |
| `target_dms` | número | 4 |
| `target_comp_matches` | número | 3 |
| `target_vod_minutes` | número | 30 |
| `target_cardio_minutes` | número | 30 |
| `system_start_date` | data | dia do primeiro uso; o XP conta a partir dela |
| `rpg_player_name` | texto | "" (o painel mostra "Atleta" enquanto estiver vazio) |
| `rpg_hunter_title` | texto | "" (objetivo da pessoa, aparece embaixo do nome) |
| `the_range_ativo` | sim/não | `true`; `false` tira o The Range do painel e da disciplina |

## `diario[]`

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `date` | data | Dia (único na lista). |
| `water_ml` | número | Água bebida. |
| `sleep_hours` | número ou null | Horas dormidas, em horas decimais (7h30 = 7.5). A tela pede horas e minutos. |
| `energy_level` | 1 a 5 ou null | Disposição. |
| `warmup_done`, `stretching_done`, `the_range_done` | booleano | Marcados à mão. O aquecimento também conta como feito quando todos os cenários de `aquecimento` aparecem nas runs do dia. |
| `cardio_done`, `cardio_minutes`, `cardio_type` | booleano, número, texto | Cardio. |
| `workout_done`, `workout_notes` | booleano, texto | Musculação. |
| `aimlab_time_minutes`, `aimbeast_time_minutes` | número | Minutos de mira lançados à mão. |
| `vod_review_minutes`, `vod_notes` | número, texto | Revisão de VOD / estudo. |
| `wasted_time_minutes`, `wasted_time_notes` | número, texto | Tempo perdido com distrações. |

## `kovaaks[]`, `aimlab[]` e `aimbeast[]`

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `id` | número | |
| `date` | data | |
| `scenario_name` (KovaaK's e Aimbeast) / `task_name` (Aim Lab) | texto | Nome do cenário. No Aimbeast, os ranqueados terminam em " - RANKED". |
| `score` | número | Pontuação. |
| `play_time_minutes` | número | Duração. No KovaaK's é o horário do arquivo menos o `Challenge Start`, sem as pausas (o `Fight Time` do jogo é só o tempo em combate); runs sem esse dado contam 1 min. |
| `arquivo` (KovaaK's) | texto | Nome do arquivo de stats de origem; evita importar duas vezes. |
| `duracao_s`, `kills`, `tiros`, `acertos`, `dano_feito`, `dano_possivel` (KovaaK's) | número ou null | `duracao_s` em segundos, como acima; os outros vêm de Kills, da tabela por arma ou de Hit Count e Miss Count. Opcionais. |
| `sens_escala`, `sens`, `fov`, `dpi`, `hash` (KovaaK's) | texto/número ou null | Configuração da run: escala de sensibilidade (ex.: "Valorant"), sensibilidade horizontal, FOV, DPI e hash do cenário. Opcionais. |
| `leitura` (KovaaK's) | número | Versão do leitor que gerou a run. Runs com versão menor que a atual (hoje 3) são relidas uma vez na próxima sincronização para ganhar a duração real. |
| `accuracy`, `task_id` (Aim Lab) | número ou null | `task_id` é o id da run no banco do Aim Lab; evita importar duas vezes. |
| `accuracy`, `modo`, `chave` (Aimbeast) | | `modo` é `"Normal"`, `"Ranked"` ou `"Custom"`; `chave` identifica a run e evita duplicar. O tempo vem do `training_data` do jogo, dividido entre as runs do dia. |

## `valox_sessions[]`

Cada item representa uma sessão de treino e contém:
- `id`: número único no backup.
- `source_id`: identificador da sessão no ValoTrack, quando importada; evita duplicar a mesma sessão.
- `date`, `type`, `duration`, `energy`: data, rotina/tipo de sessão, duração em minutos e energia registrada.
- `exercises[]`: resultados individuais, com `name`, `value`, `unit` e `kind`. Resultados de exercício usam `unit: "pontuação"` e `kind: "score"`. Atividades cuja medida original é tempo podem usar `unit: "min"` ou `"s"` e `kind: "duration"`.
- `ranked`: resumo opcional de partidas associadas à sessão (`played`, `wins`, `rr`, `acs`, `kd`, `hs`, `reviewed`, `tired`).
- `error`, `focus`, `notes`: anotações do registro original.

A importação ValoTrack aceita o JSON com a lista `sessions`, faz uma prévia e junta os registros sem substituir dados existentes. Valores anteriormente rotulados como acertos ou repetições limpas passam a ser tratados como pontuação; minutos e segundos continuam sendo unidades de tempo.

## `partidas[]`

`id`, `date`, `match_type` (`"DM"` ou `"Comp"`) e, opcionais, `map`, `agent`, `kda`, `hs_percent`, `score` e `match_id` (id da Riot, quando veio da HenrikDev; usado para não duplicar). Na meta diária, 1 ranqueada vale meia DM.

## `reacao[]`

`id`, `date`, `attempts_ms` (lista de tempos em ms), `avg_ms`, `best_ms`, `false_starts` (cliques antes do alvo), `created_at`.

## `mentalidade[]`

`id`, `date`, `negative_thought`, `evidence_text`, `evidence_image_url` (imagem embutida como `data:image/jpeg;base64,...` ou null), `useful_thought`, `created_at`, `updated_at`.

## `treino_forca[]`

`id`, `date`, `workout_type` (dia da semana do treino: "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado" ou "Domingo"; backups antigos com nomes de divisão, como "Superior A", continuam válidos e contam pelo dia da semana da data), `notes`, `created_at`, `updated_at` e `exercises`: lista com `exercise_name`, `order_index`, `set1_weight_kg`, `set1_reps`, `set1_rpe`, `set2_weight_kg`, `set2_reps`, `set2_rpe`, `target_next_session`, `notes`.

## `aquecimento[]`

`id`, `scenario_name`. Os nomes são comparados sem diferenciar maiúsculas e ignorando marcas de versão (VT, Valorant, Easy...), então "VT BerryTS Valorant" bate com "VT berryTS Valorant" do Aim Lab.

## `alongamento`

Rotina de alongamento editada pela pessoa, ou `null` para usar a sugestão base do app.

- `pre[]`: exercícios do pré-jogo (todos os dias), cada um com `name` e `detail` (séries, tempo).
- `pos[]`: até dois blocos pós-jogo, cada um com `titulo`, `dias` (0 = domingo ... 6 = sábado) e `itens[]` no mesmo formato.
- `descanso`: orientação dos dias sem bloco pós-jogo.

## `classificacao`

Objeto cuja chave é o nome do cenário em minúsculas, sem acento, com espaços simples e sem o " - RANKED" do Aimbeast. O valor é a escolha da pessoa, que vale mais que a classificação automática:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `macro` | `"Clicking"`, `"Tracking"`, `"Switching"`, `"Hibrido"` ou null | Tipo de mira. null = a pessoa marcou como sem classificação. |
| `sub` | texto ou null | Subcategoria no padrão Voltaic: `Dynamic`, `Static`, `Linear` (Clicking); `Precise`, `Reactive`, `Control` (Tracking); `Speed`, `Evasive`, `Stability` (Switching). |
| `tags` | lista de texto | Etiquetas que se somam: `Reflex`, `Pokeball`, `Nevermiss`, `Strafe`, `Adaptativo`, `Por tempo`. |

```json
"classificacao": {
  "1w6ts reload v2": { "macro": "Clicking", "sub": "Static", "tags": [] }
}
```

Cenários sem escolha manual são classificados na hora, nesta ordem: benchmark Voltaic S5.5 (e S5 Advanced), palavras no nome e, se o nome não disser nada, tiros por kill das runs do KovaaK's. O resultado automático não é gravado no arquivo.

## Exemplo mínimo

```json
{
  "formato": "valkaim",
  "versao": 1,
  "metas": { "target_water_ml": 3000 },
  "diario": [{ "date": "2026-12-01", "water_ml": 1500, "sleep_hours": 7.5 }],
  "kovaaks": [{ "id": 1, "date": "2026-12-01", "scenario_name": "VT BerryTS Valorant", "score": 2850, "play_time_minutes": 1 }]
}
```
