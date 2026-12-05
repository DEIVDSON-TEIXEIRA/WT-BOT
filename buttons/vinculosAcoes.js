import { EmbedBuilder } from 'discord.js';
import recrutamentoConfig from '../config/recrutamento.js';
import { aprovarSugestaoVinculo, ignorarSugestaoVinculo, sincronizarSugestoesVinculo } from '../utils/vinculos.js';
import { log } from '../utils/logger.js';

export default {
  customId: 'vinculos_acoes',

  async execute(interaction, client) {
    if (!interaction.member?.roles?.cache?.has(recrutamentoConfig.cargoStaff)) {
      return interaction.reply({ content: '🚫 **Acesso negado.** Apenas a Staff pode realizar esta ação.', flags: 64 });
    }

    if (interaction.customId === 'vinculos_atualizar') {
      await interaction.deferReply({ flags: 64 });
      const result = await sincronizarSugestoesVinculo(client);
      return interaction.editReply({ content: `🔄 Busca concluída. **${result.unlinked}** não vinculado(s), **${result.suggestions}** com correspondência e **${result.sent}** nova(s) sugestão(ões).` });
    }

    const match = interaction.customId.match(/^vinculo_(aprovar|ignorar)_(.+)$/);
    if (!match) return;

    const [, action, id] = match;
    await interaction.deferReply({ flags: 64 });

    try {
      const result = action === 'aprovar'
        ? await aprovarSugestaoVinculo(interaction, id, client)
        : await ignorarSugestaoVinculo(id, interaction.user.id);

      await interaction.editReply({ content: result.message });

      if (result.ok && interaction.message) {
        const oldEmbed = interaction.message.embeds[0];
        const embed = oldEmbed
          ? EmbedBuilder.from(oldEmbed)
              .setColor(action === 'aprovar' ? 0x2ecc71 : 0x7f8c8d)
              .setFooter({ text: action === 'aprovar' ? `Vínculo aprovado por ${interaction.user.tag}` : `Ignorado por ${interaction.user.tag}` })
          : null;

        await interaction.message.edit({
          embeds: embed ? [embed] : undefined,
          components: [],
        }).catch(() => {});
      }
    } catch (error) {
      log(`❌ Erro na ação de vínculo: ${error.message || error}`);
      await interaction.editReply({ content: '❌ Erro ao processar o vínculo.' }).catch(() => {});
    }
  },
};
