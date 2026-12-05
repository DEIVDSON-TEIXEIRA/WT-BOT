import { SlashCommandBuilder, EmbedBuilder, PermissionsBitField } from 'discord.js';
import fs from 'fs/promises';
import path from 'path';

export const data = new SlashCommandBuilder()
  .setName('esquadrão')
  .setDescription('Exibe o top 25 por Personal Clan Rating')
  .setDefaultMemberPermissions(PermissionsBitField.Flags.Administrator); // só admins

export async function execute(interaction) {
  // Verifica permissão admin
  if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    await interaction.reply({ content: '❌ Você precisa ser administrador para usar este comando.', ephemeral: true });
    return;
  }

  await interaction.deferReply();

  try {
    const filePath = path.join('data', 'saveData.json');
    const file = await fs.readFile(filePath, 'utf-8');
    const { clanName, members } = JSON.parse(file);

    const ativos = members.filter(m => m.rating > 0);

    if (ativos.length === 0) {
      await interaction.editReply('⚠️ Nenhum membro com rating acima de 0.');
      return;
    }

    const top = ativos.sort((a, b) => b.rating - a.rating).slice(0, 25);

    const embed = new EmbedBuilder()
      .setTitle(`🏆 Top 25 Personal Clan Rating - ${clanName}`)
      .setColor(0x00BFFF)
      .setTimestamp();

    top.forEach((m, i) => {
      embed.addFields({
        name: `${i + 1}. ${m.nickname}`,
        value: `🏆 **Rating:** ${m.rating}\n🎖️ **Cargo:** ${m.role}`,
        inline: false,
      });
    });

    await interaction.editReply({ embeds: [embed] });
  } catch (error) {
    console.error('❌ Erro:', error);
    await interaction.editReply('❌ Erro ao buscar os dados.');
  }
}

export default { data, execute };
