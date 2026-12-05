import { MessageFlags, PermissionFlagsBits } from 'discord.js';
import config from '../config/recrutamento.js';
import { getConfig, setConfig, parseTimes } from '../utils/alertasClan.js';
import { drafts } from './clanAlertaModal.js';

function isStaff(i) {
  return i.member?.roles?.cache?.has(config.cargoStaff) || i.member?.permissions?.has(PermissionFlagsBits.Administrator);
}

export default {
  customId: 'clan_alerta_horarios',
  async execute(i) {
    if (!isStaff(i)) return i.reply({ content: '🚫 Apenas a Staff pode configurar os alertas.', flags: MessageFlags.Ephemeral });

    const draft = drafts.get(i.user.id);
    if (!draft || draft.guildId !== i.guildId) {
      return i.reply({ content: '⚠️ Essa configuração expirou. Abra **Alertas de batalha** na Central novamente.', flags: MessageFlags.Ephemeral });
    }

    try {
      const times = parseTimes(i.fields.getTextInputValue('horarios'));
      const channel = await i.guild.channels.fetch(draft.channelId).catch(() => null);
      if (!channel?.isTextBased() || channel.isThread()) throw new Error('O canal da Central não é um canal de texto válido.');

      const me = i.guild.members.me ?? await i.guild.members.fetchMe().catch(() => null);
      if (!me?.permissionsIn(channel).has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages])) {
        throw new Error(`Não tenho permissão para enviar mensagens em ${channel}.`);
      }

      const previous = await getConfig(i.guildId);
      const saved = await setConfig(i.guildId, {
        enabled: true,
        channelId: draft.channelId,
        message: draft.message,
        mentionRoleId: draft.mentionRoleId ?? null,
        times,
        sent: previous?.sent ?? null,
      });

      drafts.delete(i.user.id);
      return i.reply({
        flags: MessageFlags.Ephemeral,
        content: [
          '✅ **Alertas de batalha configurados!**',
          '',
          `📢 Canal: ${channel}`,
          `🕐 Horários: ${times.map(t => `\`${t}\``).join(', ')}`,
          '🟢 Status: **Ativo**',
          '🇧🇷 Fuso: **Brasília (America/Sao_Paulo)**',
          '',
          '🤖 O bot fará os disparos automaticamente.',
        ].join('\n'),
      });
    } catch (error) {
      return i.reply({ content: `❌ ${error.message || error}`, flags: MessageFlags.Ephemeral });
    }
  },
};
