import {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';

import recrutamentoConfig from '../config/recrutamento.js';
import { procurarMembrosNaoVinculados, getVinculoResumo } from '../utils/vinculos.js';

export default {
  data: new SlashCommandBuilder()
    .setName('naovinculados')
    .setDescription('Procura membros do clã que ainda não estão vinculados ao Discord.'),

  async execute(interaction) {
    const staffRole = recrutamentoConfig.cargoStaff;
    if (!interaction.member?.roles?.cache?.has(staffRole)) {
      return interaction.reply({
        content: '🚫 **Acesso negado.** Apenas a Staff pode usar este comando.',
        flags: 64,
      });
    }

    await interaction.deferReply({ flags: 64 });

    try {
      const [results, resumo] = await Promise.all([
        procurarMembrosNaoVinculados(interaction.guild),
        getVinculoResumo(interaction.guild),
      ]);

      const withCandidates = results.filter(r => r.candidates.length);
      const strong = withCandidates.filter(r => r.candidates[0].score >= 90);

      const displayed = withCandidates.slice(0, 15);
      const lines = displayed.map((item, index) => {
        const candidate = item.candidates[0];
        return `${index + 1}. 🎮 **${item.clanMember.nickname}** → <@${candidate.discordId}> — **${candidate.score}%**`;
      });

      const embed = new EmbedBuilder()
        .setColor(0x3498db)
        .setTitle('🔎 Membros não vinculados')
        .setDescription([
          `👥 **Total no clã:** ${resumo.total}`,
          `🔗 **Vinculados:** ${resumo.linked}`,
          `🔴 **Não vinculados:** ${resumo.unlinked}`,
          `🟢 **Correspondências fortes:** ${strong.length}`,
          '',
          lines.length ? lines.join('\n') : 'ℹ️ Nenhuma correspondência automática encontrada.',
          '',
          withCandidates.length > 15 ? `... e mais ${withCandidates.length - 15} resultado(s).` : '',
        ].filter(Boolean).join('\n'))
        .setFooter({ text: 'Use o log de vínculos para aprovar ou ignorar as sugestões.' })
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('vinculos_atualizar')
          .setLabel('Procurar novamente')
          .setEmoji('🔄')
          .setStyle(ButtonStyle.Primary),
      );

      await interaction.editReply({ embeds: [embed], components: [row] });
    } catch (error) {
      await interaction.editReply({ content: `❌ Erro ao procurar membros: ${error.message || error}` });
    }
  },
};
