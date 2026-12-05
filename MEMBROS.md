# Banco individual de membros OMSF

Cada membro deve possuir um JSON em `data/membros/`.

Campos recomendados:
- `discord`: identidade e cargos do Discord
- `warThunder`: dados do jogador no WT
- `status`: estados de vínculo/recrutamento
- `formularios`: respostas completas
- `cargos`: estado/histórico de cargos
- `vinculos`: vínculo atual/histórico
- `tickets`: tickets relacionados
- `eventos`: histórico de alterações

O comando `/ficha_membro` abre o resumo e os botões administrativos.
As ações da ficha exigem `STAFF_ROLE_ID` no `.env`.
