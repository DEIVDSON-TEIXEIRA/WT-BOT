import fs from 'fs/promises';
import path from 'path';
import { EmbedBuilder } from 'discord.js';

import { log, logLinha } from '../utils/logger.js'; // ajuste o caminho conforme necessário

const cargos = ["Comandante", "Vice-Comandante", "Oficial", "Sargento", "Soldado"];

const emojiPorCargo = {
  "Comandante": "<:marechal:1388229486574567568>",
  "Vice-Comandante": "<:general:1388229484032823496>",
  "Oficial": "<:capito:1388229488676044971>",
  "Sargento": "<:sargento:1388229490647502898>",
  "Soldado": "<:soldado:1388229493138919514>"
};

function dividirTexto(texto, limite = 1024) {
  const linhas = texto.split('\n');
  const blocos = [];
  let atual = '';

  for (const linha of linhas) {
    if ((atual + linha + '\n').length > limite) {
      blocos.push(atual);
      atual = '';
    }
    atual += linha + '\n';
  }

  if (atual) blocos.push(atual);
  return blocos;
}

export async function atualizarPainelHierarquia(client, channelId) {
  try {
    const filePath = path.join('data', 'saveData.json');
    const jsonData = await fs.readFile(filePath, 'utf-8');
    const clanData = JSON.parse(jsonData);

    const membrosFiltrados = clanData.members.filter(m => cargos.includes(m.role));
    if (membrosFiltrados.length === 0) {
      logLinha();
      log('⚠️ Nenhum membro encontrado.');
      return;
    }

    const canal = await client.channels.fetch(channelId);
    const mensagensAntigas = await canal.messages.fetch({ limit: 10 });
    const mensagensBot = mensagensAntigas.filter(m => m.author.id === client.user.id);
    for (const msg of mensagensBot.values()) {
      await msg.delete().catch(() => {});
    }

    const embeds = [];
    let embedAtual = new EmbedBuilder()
      .setTitle(`🔰 Hierarquia — ${clanData.clanName} 🔰`)
      .setColor(0x3498db);

    let campoCount = 0;
    let contadorGlobal = 1; // contador único

    for (const cargo of cargos) {
      const membros = membrosFiltrados.filter(m => m.role === cargo);
      if (!membros.length) continue;

      const lista = membros.map(m =>
        `#${contadorGlobal++} \`${m.nickname}\` | ${m.tag || '`sem tag`'}`
      ).join('\n');

      const partes = dividirTexto(lista);

      partes.forEach((parte, idx) => {
        embedAtual.addFields({
          name: idx === 0 ? `${emojiPorCargo[cargo]} ${cargo}` : '\u200b',
          value: parte
        });

        campoCount++;
        if (campoCount >= 25) {
          embeds.push(embedAtual);
          embedAtual = new EmbedBuilder()
            .setTitle(`🔰 Hierarquia — ${clanData.clanName} 🔰`)
            .setColor(0x3498db);
          campoCount = 0;
        }
      });
    }

    if (embedAtual.data.fields?.length) embeds.push(embedAtual);

    for (const embed of embeds) {
      await canal.send({ embeds: [embed] });
    }

    //logLinha();
    //log(`✅ Painel de Hierarquia (embed) enviado com ${embeds.length} embed(s).`);
  } catch (error) {
    logLinha();
    log(`❌ Erro ao atualizar painel de hierarquia (embed): ${error.message || error}`);
  }
}
