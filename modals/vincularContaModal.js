import fs from 'fs';
import path from 'path';
import { EmbedBuilder } from 'discord.js';
import { log } from '../utils/logger.js';

const config = JSON.parse(fs.readFileSync('./config.json', 'utf8'));
const dataPath = path.resolve('./data/saveData.json');

export default {
  customId: 'vincular_modal',

  async execute(interaction, client) {
    const nickname = interaction.fields.getTextInputValue('nickname_input');

    await interaction.deferReply({ flags: 64 });

    let clanData;
    try {
      const fileContent = fs.readFileSync(dataPath, 'utf-8');
      clanData = JSON.parse(fileContent);
    } catch (error) {
      return interaction.editReply({ content: '❌ Erro ao ler os dados do clã.' });
    }

    const member = clanData.members.find(m =>
      m.nickname.toLowerCase() === nickname.toLowerCase()
    );

    if (!member) {
      return interaction.editReply({
        content: `❌ Nickname "${nickname}" não encontrado no clã.`
      });
    }

    // Atualiza os dados do membro
    member.tag = `<@${interaction.user.id}>`;
    member.discordtag = interaction.user.tag;

    try {
      fs.writeFileSync(dataPath, JSON.stringify(clanData, null, 2), 'utf-8');
    } catch {
      return interaction.editReply({
        content: '❌ Falha ao salvar os dados.'
      });
    }

    // ✅ Vínculo bem-sucedido
    await interaction.editReply({
      content: `✅ Sua conta Discord foi vinculada ao nickname **${nickname}** com sucesso!`
    });

    log(`✅ ${interaction.user.tag} (${interaction.user.id}) vinculou com o nickname "${nickname}"`);

    // 📌 Log no canal de administração
    const logChannelId = config.canais.logInatividade;
    const logChannel = client.channels.cache.get(logChannelId);
    if (logChannel) {
      const embed = new EmbedBuilder()
        .setColor(0x3498db)
        .setTitle(`📌 Novo vínculo: ${member.nickname}`)
        .setDescription([
          `🧷 **Discord**: <@${interaction.user.id}> (${interaction.user.tag})`,
          `🆔 **ID**: ${member.id}`,
          `🎖️ **Cargo**: ${member.role}`,
          `📅 **Entrou em**: ${member.joinedAt}`,
          `🏆 **Pontuação batalha de clã**: ${member.rating}`,
          `🔥 **Atividade esquadrão**: ${member.activity}`,
          `📆 **Última verificação**: ${new Date(member.lastActivityCheck).toLocaleString('pt-BR')}`
        ].join('\n'))
        .setTimestamp();

      logChannel.send({ embeds: [embed] });
    } else {
      log(`⚠️ Canal de log (${logChannelId}) não encontrado. Verifique o config.json`);
    }

    // 🎖️ Atribuir cargo de membro
    const cargoId = config.cargos?.membro;
    const cargo = interaction.guild.roles.cache.get(cargoId);
    const membroDiscord = interaction.member;

    if (!cargo) {
      log(`⚠️ Cargo de membro (${cargoId}) não encontrado no servidor.`);
      return;
    }

    if (membroDiscord.roles.cache.has(cargo.id)) {
      log(`🔔 ${interaction.user.tag} já possui o cargo de membro.`);
      return;
    }

    try {
      await membroDiscord.roles.add(cargo);
      log(`🟢 Cargo de membro atribuído a ${interaction.user.tag}`);
    } catch (error) {
      log(`❌ Erro ao atribuir cargo de membro: ${error.message || error}`);
    }
  }
};
