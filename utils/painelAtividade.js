import { EmbedBuilder } from 'discord.js';
import fs from 'fs/promises';
import path from 'path';

import { log, logLinha } from '../utils/logger.js'; // ajuste o caminho conforme seu projeto

function chunkString(str, maxLength = 1024) {
  const chunks = [];
  let current = '';
  for (const line of str.split('\n')) {
    if ((current + '\n' + line).length > maxLength) {
      chunks.push(current);
      current = line;
    } else {
      current = current ? current + '\n' + line : line;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export async function atualizarPainelAtividade(client, channelId, messageId) {
  try {
    const filePath = path.join('data', 'saveData.json');
    const file = await fs.readFile(filePath, 'utf-8');
    const { clanName, members, totalActivity } = JSON.parse(file);

    const ativos = members.filter(m => m.activity > 0);
    const top = ativos.sort((a, b) => b.activity - a.activity);

    if (top.length === 0) {
      logLinha();
      log('⚠️ Nenhum membro com atividade acima de 0 para o painel.');
      return;
    }

    const canal = await client.channels.fetch(channelId);
    const mensagem = await canal.messages.fetch(messageId);

    const embed = new EmbedBuilder()
      .setColor(0xFFA500)
      .setTitle(`🔥 Top Atividade Clã - ${clanName}`)
      .setDescription(`📊 **Atividade Total do Clã:** ${totalActivity.toLocaleString('pt-BR')}`)
      .setTimestamp();

    const emojiPorCargo = {
      "Comandante": "🎖️ Comandante",
      "Vice-Comandante": "🎖️ Vice-Comandante",
      "Oficial": "🎖️ Oficial",
      "Sargento": "🎖️ Sargento",
      "Soldado": "🎖️ Soldado"
    };

    // Monta o texto completo em linhas
    //const linhas = top.map((m, idx) =>
    //  `**${idx + 1}. ${m.nickname}** — 🔥 ${m.activity.toLocaleString('pt-BR')} — ${emojiPorCargo[m.role] || m.role}`
    //).join('\n');

    const linhas = top.map((m, idx) => {
      const numero = `${(idx + 1).toString().padStart(2, ' ')}.`; // " 1.", "10."
      const atividade = `🔥 ${m.activity.toLocaleString('pt-BR')}`.padEnd(13, ' ');
      const nome = m.nickname;
      return `${numero} ${atividade} — ${nome}`;
    }).join('\n');


    // Divide o texto em chunks <= 1024 caracteres
    const chunks = chunkString(linhas, 1024);

    // Adiciona cada chunk como um campo separado
    for (const chunk of chunks) {
      embed.addFields({ name: '\u200b', value: chunk, inline: false });
    }

    await mensagem.edit({ embeds: [embed] });
    //logLinha();
    //log('✅ Painel de Atividade atualizado.');
  } catch (error) {
    logLinha();
    log(`❌ Erro ao atualizar painel de Atividade: ${error.message || error}`);
  }
}
