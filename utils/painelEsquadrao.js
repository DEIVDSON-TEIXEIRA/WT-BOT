import { EmbedBuilder } from 'discord.js';
import fs from 'fs/promises';
import path from 'path';

import { log, logLinha } from '../utils/logger.js';


/**
 * Divide uma string em blocos de no máximo 1024 caracteres.
 * Limite dos campos de Embed do Discord.
 */
function chunkString(str, maxLength = 1024) {
  const chunks = [];
  let current = '';

  for (const line of str.split('\n')) {
    if ((current + '\n' + line).length > maxLength) {
      if (current) {
        chunks.push(current);
      }

      current = line;
    } else {
      current = current
        ? current + '\n' + line
        : line;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}


export async function atualizarPainelEsquadrao(
  client,
  channelId,
  messageId
) {
  try {

    /*
     * ============================================================
     * CARREGAR DADOS
     * ============================================================
     */

    const filePath =
      path.join('data', 'saveData.json');

    const file =
      await fs.readFile(
        filePath,
        'utf-8'
      );

    const dados =
      JSON.parse(file);

    const {
      clanName,
      members,
      squadronRating,
      globalPosition,
      statistics = {},
    } = dados;


    /*
     * ============================================================
     * ESTATÍSTICAS
     * ============================================================
     */

    const {
      airTargetsDestroyed = 0,
      groundTargetsDestroyed = 0,
      deaths = 0,
      flightTime = 'N/A',
    } = statistics;


    /*
     * ============================================================
     * VALIDAR MEMBROS
     * ============================================================
     */

    if (!Array.isArray(members)) {
      logLinha();
      log('⚠️ Nenhum membro encontrado no saveData.json.');
      return;
    }


    /*
     * ============================================================
     * MEMBROS ATIVOS
     * ============================================================
     *
     * Cria uma cópia antes de ordenar para não modificar
     * diretamente o array original do saveData.
     */

    const ativos =
      members.filter(
        (m) => Number(m.rating) > 0
      );

    const top =
      [...ativos].sort(
        (a, b) =>
          Number(b.rating) -
          Number(a.rating)
      );


    /*
     * ============================================================
     * VERIFICAR SE EXISTEM MEMBROS
     * ============================================================
     */

    if (top.length === 0) {
      logLinha();
      log(
        '⚠️ Nenhum membro com pontuação para o painel.'
      );
      return;
    }


    /*
     * ============================================================
     * BUSCAR CANAL E MENSAGEM
     * ============================================================
     */

    const canal =
      await client.channels.fetch(
        channelId
      );

    const mensagem =
      await canal.messages.fetch(
        messageId
      );


    /*
     * ============================================================
     * POSIÇÃO GLOBAL
     * ============================================================
     */

    let rankingGlobal;

    if (
      globalPosition !== null &&
      globalPosition !== undefined
    ) {
      rankingGlobal =
        `🌎 **Posição Global:** #${globalPosition}`;
    } else {
      rankingGlobal =
        '🌎 **Posição Global:** ⚠️ Não disponível';
    }


    /*
     * ============================================================
     * EMBED PRINCIPAL
     * ============================================================
     */

    const embed =
      new EmbedBuilder()
        .setColor(0xFFA500)

        .setTitle(
          `🏆 Top batalha clã — ${clanName}`
        )

        .setDescription(
          `${rankingGlobal}\n\n` +

          `⭐ **Pontuação do Esquadrão:** ${squadronRating}\n\n` +

          `📊 **Estatísticas Gerais (CB)**\n` +

          `✈️ Alvos Aéreos: **${airTargetsDestroyed}**\n` +

          `🚜 Alvos Terrestres: **${groundTargetsDestroyed}**\n` +

          `💀 Mortes: **${deaths}**\n` +

          `⏰ Tempo Jogado PvP: **${flightTime}**`
        )

        .setTimestamp();


    /*
     * ============================================================
     * LISTA DE MEMBROS
     * ============================================================
     */

    const linhas =
      top.map((m, idx) => {

        const numero =
          `${(idx + 1)
            .toString()
            .padStart(2, ' ')}.`;

        const rating =
          Number(m.rating) || 0;

        const score =
          `🏆 ${rating.toLocaleString('pt-BR')}`
            .padEnd(13, ' ');

        const nome =
          m.nickname || 'Desconhecido';

        return `${numero} ${score} — ${nome}`;

      }).join('\n');


    /*
     * ============================================================
     * DIVIDIR EM CAMPOS
     * ============================================================
     */

    const chunks =
      chunkString(
        linhas,
        1024
      );


    /*
     * ============================================================
     * ADICIONAR CAMPOS AO EMBED
     * ============================================================
     */

    for (const chunk of chunks) {

      embed.addFields({
        name: '\u200b',
        value: chunk,
        inline: false,
      });

    }


    /*
     * ============================================================
     * ATUALIZAR PAINEL
     * ============================================================
     */

    await mensagem.edit({
      embeds: [embed],
    });


  } catch (error) {

    logLinha();

    log(
      `❌ Erro ao atualizar painel Esquadrão: ${
        error.message || error
      }`
    );
  }
}