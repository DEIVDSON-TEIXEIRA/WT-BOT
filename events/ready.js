import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

import { atualizarDadosClan } from '../utils/atualizarClan.js';
import { atualizarPainelEsquadrao } from '../utils/painelEsquadrao.js';
import { atualizarPainelAtividade } from '../utils/painelAtividade.js';
import { atualizarPainelHierarquia } from '../utils/painelHierarquia.js';
import { log, logTitulo } from '../utils/logger.js';
import { syncClanDatabase } from '../utils/membros.js';
import { sincronizarSugestoesVinculo } from '../utils/vinculos.js';
import { iniciarAlertasClan } from '../utils/alertasClan.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const configPath = path.join(__dirname, '..', 'config.json');

// 🔧 Carrega config.json
let canais = {};
let mensagens = {};

try {
  const data = await fs.readFile(configPath, 'utf8');
  const config = JSON.parse(data);
  canais = config.canais;
  mensagens = config.mensagens;
} catch (err) {
  log('❌ Erro ao carregar config.json:', err);
  process.exit(1);
}

// 🔁 Atualiza todos os painéis
async function atualizarTudo(client) {
  await atualizarDadosClan();
  const banco = await syncClanDatabase();
  log(`🗃️ Banco central: ${banco.total} membro(s) sincronizado(s).`);
  if (canais?.painelEsquadrao && mensagens?.painelEsquadrao)
    await atualizarPainelEsquadrao(client, canais.painelEsquadrao, mensagens.painelEsquadrao);
  if (canais?.painelAtividade && mensagens?.painelAtividade)
    await atualizarPainelAtividade(client, canais.painelAtividade, mensagens.painelAtividade);
  if (canais?.painelHierarquia)
    await atualizarPainelHierarquia(client, canais.painelHierarquia);
  try {
    await sincronizarSugestoesVinculo(client);
  } catch (error) {
    log(`⚠️ Busca automática de vínculos não executada: ${error?.message || error}`);
  }
}

// 🧠 Evento ready
export default {
  name: 'ready',
  once: true,
  async execute(client) {
    logTitulo(`✅ Bot conectado como ${client.user.tag} (ID: ${client.user.id})`);
    client.user.setActivity('War Thunder', { type: 'PLAYING' });

    client.guilds.cache.forEach(guild => {
      log(`${`🟢 Servidor: ${guild.name} (ID: ${guild.id}) - Membros: ${guild.memberCount}`}`);
    });

    try {
      await atualizarTudo(client);
      log('🔄 Painéis atualizados na inicialização.');
    } catch (error) {
      log(`⚠️ Falha na atualização inicial dos painéis: ${error?.message || error}`);
    }

    // 🔔 Inicia os alertas mesmo que a atualização do clã falhe.
    try {
      await iniciarAlertasClan(client);
    } catch (error) {
      log(`❌ Falha ao iniciar os alertas de batalha: ${error?.message || error}`);
    }

    // ⏱️ Atualiza a cada 10 minutos
    setInterval(() => {
      atualizarTudo(client).catch(error => log(`❌ Erro na atualização automática: ${error?.stack || error}`));
      const proxima = new Date(Date.now() + 1000 * 60 * 10).toLocaleTimeString('pt-BR');
      log(`⏱️ Painéis atualizados próxima atualização programada para: ${proxima}`);
    }, 1000 * 60 * 10); // 10 minutos
  }
};


// 🔁 Exemplos de intervalos para atualização automática:
// | Tempo      | Cálculo           | Código setInterval                        |
// | ---------- | ----------------- | ----------------------------------------- |
// | 5 minutos  | 1000 * 60 * 5     | setInterval(atualizarDadosClan, 300000)   |
// | 10 minutos | 1000 * 60 * 10    | setInterval(atualizarDadosClan, 600000)   |
// | 30 minutos | 1000 * 60 * 30    | setInterval(atualizarDadosClan, 1800000)  |
// | 1 hora     | 1000 * 60 * 60    | setInterval(atualizarDadosClan, 3600000)  |
// | 2 horas    | 1000 * 60 * 120   | setInterval(atualizarDadosClan, 7200000)  |