# Banco central de membros OMSF

O `data/saveData.json` continua sendo a fonte principal dos dados do clã.

Cada membro sincronizado também recebe uma ficha em `data/membros/wt_ID.json`.

A estrutura preserva os dados antigos e acrescenta:
- Discord
- formulários
- vínculos
- histórico de cargos
- eventos
- tickets
- metadata de sincronização

As escritas são serializadas e feitas de forma atômica para reduzir risco de corrupção do JSON.
