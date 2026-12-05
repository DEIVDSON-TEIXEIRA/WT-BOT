import {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
} from 'discord.js';
import { findMember, recordLink } from '../utils/membros.js';
import config from '../config/recrutamento.js';

function isStaff(interaction) {
  return Boolean(
    interaction.member?.permissions?.has(PermissionFlagsBits.Administrator) ||
    interaction.member?.roles?.cache?.has(config.cargoStaff) ||
    interaction.member?.roles?.cache?.has(config.cargoRecrutador)
  );
}

export const data = new SlashCommandBuilder()
  .setName('link')
  .setDescription('Associa um nickname do War Thunder a um membro do Discord')
  .addStringOption(option => option
    .setName('nickname')
    .setDescription('Nickname do jogador no War Thunder')
    .setRequired(true))
  .addUserOption(option => option
    .setName('membro')
    .setDescription('Membro do Discord a ser vinculado')
    .setRequired(true));

export async function execute(interaction) {
  if (!isStaff(interaction)) {
    return interaction.reply({
      content: '🚫 Apenas a Staff pode realizar vínculos.',
      flags: MessageFlags.Ephemeral,
    });
  }

  const nickname = interaction.options.getString('nickname')?.trim();
  const discordUser = interaction.options.getUser('membro');

  if (!nickname || !discordUser) {
    return interaction.reply({
      content: '❌ Informe o nickname e o membro do Discord.',
      flags: MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const found = await findMember(nickname);
  if (!found?.data?.warThunder?.nickname) {
    return interaction.editReply(`❌ Jogador **${nickname}** não encontrado no banco.`);
  }

  const existingDiscord = found.data.discord?.id;
  if (existingDiscord && String(existingDiscord) !== String(discordUser.id)) {
    return interaction.editReply(
      `⚠️ **${found.data.warThunder.nickname}** já está vinculado a <@${existingDiscord}>.`
    );
  }

  const guildMember = await interaction.guild.members.fetch(discordUser.id).catch(() => null);
  const saved = await recordLink({
    key: found.key,
    discordMember: guildMember ?? discordUser,
    responsible: interaction.user.id,
  });

  const wt = saved.warThunder;
  const logChannel = interaction.client.channels.cache.get(
    config.canais?.logInatividade || config.canalLogs
  );

  if (logChannel) {
    await logChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0x3498db)
          .setTitle(`🔗 Novo vínculo • ${wt.nickname}`)
          .addFields(
            { name: '🎮 Nick', value: wt.nickname || 'Não informado', inline: true },
            { name: '💬 Discord', value: `<@${discordUser.id}>`, inline: true },
            { name: '🆔 ID WT', value: String(wt.id ?? 'Não informado'), inline: true },
            { name: '🎖️ Cargo', value: wt.role || 'Não informado', inline: true },
            { name: '👮 Responsável', value: `<@${interaction.user.id}>`, inline: true },
          )
          .setTimestamp(),
      ],
    }).catch(() => {});
  }

  return interaction.editReply(
    `✅ **${wt.nickname}** foi vinculado a <@${discordUser.id}> e a ficha central foi atualizada.`
  );
}

export default { data, execute };
