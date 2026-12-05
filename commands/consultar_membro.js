import {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  PermissionFlagsBits,
} from 'discord.js';

import { findMember } from '../utils/membros.js';
import config from '../config/recrutamento.js';

const clean = (value) => String(value ?? '').trim().toLowerCase();

function staff(interaction) {
  return Boolean(
    interaction.member?.permissions?.has(PermissionFlagsBits.Administrator) ||
    interaction.member?.roles?.cache?.has(config.cargoStaff)
  );
}

function roleNames(roles = []) {
  if (!roles.length) return 'Nenhum cargo registrado';
  return roles
    .sort((a, b) => (b.position ?? 0) - (a.position ?? 0))
    .slice(0, 12)
    .map((r) => r.name ? `• ${r.name}` : `• <@&${r.id}>`)
    .join('\n');
}

function statusLabel(value) {
  const v = clean(value);
  if (['aprovado', 'aprovada', 'aprovado'].includes(v)) return '🟢 Aprovado';
  if (['reprovado', 'reprovada'].includes(v)) return '🔴 Reprovado';
  if (['pendente', 'em_analise', 'em análise'].includes(v)) return '🟡 Em análise';
  if (v === 'nao_registrado' || v === 'não registrado') return '⚪ Não registrado';
  return value || 'Não informado';
}

function formCount(member) {
  return Object.values(member.formularios ?? {})
    .reduce((total, value) => total + (Array.isArray(value) ? value.length : value ? 1 : 0), 0);
}

function latestForm(member) {
  const forms = Object.entries(member.formularios ?? {})
    .flatMap(([tipo, values]) => (Array.isArray(values) ? values : values ? [values] : []).map((form) => ({ tipo, ...form })));
  return forms.sort((a, b) => String(b.submittedAt ?? '').localeCompare(String(a.submittedAt ?? '')))[0] ?? null;
}

function formField(form, key, label) {
  const value = form?.data?.[key] ?? form?.[key];
  return value === undefined || value === null || value === '' ? null : `**${label}:** ${String(value)}`;
}

function formatForm(form) {
  if (!form) return 'Nenhum formulário registrado.';

  const lines = [
    formField(form, 'idade', 'Idade'),
    formField(form, 'nick', 'Nick'),
    formField(form, 'nacao', 'Nação'),
    formField(form, 'veiculos', 'Veículos'),
    formField(form, 'tier', 'Tier'),
    formField(form, 'conheceu', 'Onde conheceu'),
    formField(form, 'solicitou', 'Solicitou entrada antes'),
    formField(form, 'competitivo', 'Competitivo'),
    formField(form, 'batalhas', 'Batalhas de clã'),
    formField(form, 'disponibilidade', 'Disponibilidade'),
    formField(form, 'experiencia', 'Experiência'),
    formField(form, 'criticas', 'Aceita críticas'),
    formField(form, 'treinos', 'Treinos/reuniões'),
    formField(form, 'objetivo', 'Objetivo'),
    formField(form, 'observacao', 'Observação'),
    formField(form, 'amigo', 'Amigo informado'),
    formField(form, 'relacionamento', 'Relacionamento'),
  ].filter(Boolean);

  const meta = [
    form.tipo ? `**Tipo:** ${form.tipo}` : null,
    form.result ? `**Resultado:** ${statusLabel(form.result)}` : null,
    form.submittedAt ? `**Enviado:** ${new Date(form.submittedAt).toLocaleString('pt-BR')}` : null,
  ].filter(Boolean);

  return [...meta, ...lines].join('\n') || 'Formulário registrado sem detalhes.';
}

function formatHistory(member) {
  const events = [
    ...(member.eventos ?? []).map((e) => ({ ...e, origem: 'Evento' })),
    ...(member.tickets ?? []).map((e) => ({ ...e, origem: 'Ticket' })),
    ...(member.vinculos?.historico ?? []).map((e) => ({ ...e, origem: 'Vínculo' })),
  ].sort((a, b) => String(b.at ?? b.createdAt ?? '').localeCompare(String(a.at ?? a.createdAt ?? '')));

  if (!events.length) return 'Nenhum histórico registrado.';

  return events.slice(0, 8).map((e) => {
    const date = e.at ? new Date(e.at).toLocaleString('pt-BR') : 'Data não informada';
    const details = e.action ?? e.type ?? e.result ?? e.status ?? 'Atualização';
    return `• **${date}** — ${e.origem}: ${details}`;
  }).join('\n');
}

export default {
  data: new SlashCommandBuilder()
    .setName('consultar_membro')
    .setDescription('Consulta a ficha completa de um membro OMSF.')
    .addStringOption((o) => o
      .setName('membro')
      .setDescription('Nick WT, ID/tag Discord, username ou apelido')
      .setRequired(false))
    .addUserOption((o) => o
      .setName('discord')
      .setDescription('Selecione diretamente o membro do Discord')
      .setRequired(false)),

  async execute(interaction) {
    if (!staff(interaction)) {
      return interaction.reply({
        content: '🚫 Apenas a Staff pode consultar fichas de membros.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const query = interaction.options.getString('membro');
    const discordUser = interaction.options.getUser('discord');
    const search = discordUser?.id ?? query;

    if (!search) {
      return interaction.reply({
        content: '❌ Informe o nick do War Thunder, ID/tag do Discord ou selecione um usuário.',
        flags: MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const candidates = [
      search,
      String(search).replace(/^<@!?|>$/g, ''),
      String(search).replace(/^@/, ''),
    ].filter(Boolean);

    let found = null;
    for (const candidate of candidates) {
      found = await findMember(candidate);
      if (found) break;
    }

    if (!found) {
      return interaction.editReply({
        content: `❌ Nenhuma ficha encontrada para **${search}**.`,
      });
    }

    const member = found.data;
    const wt = member.warThunder ?? {};
    const dc = member.discord ?? {};
    const status = member.status ?? {};
    const roles = dc.roles ?? member.cargos?.atuais ?? [];
    const forms = member.formularios ?? {};
    const totalForms = formCount(member);
    const lastForm = latestForm(member);
    const currentLink = member.vinculos?.atual;

    const embed = new EmbedBuilder()
      .setColor(status.vinculado ? 0x57f287 : 0xf1c40f)
      .setTitle(`🎖️ Ficha do Membro • ${wt.nickname ?? 'Sem nickname'}`)
      .setDescription(
        `Registro **${found.key}** • última atualização ${member.updatedAt ? new Date(member.updatedAt).toLocaleString('pt-BR') : 'não informada'}`
      )
      .addFields(
        {
          name: '🎮 War Thunder',
          value: [
            `**Nick:** ${wt.nickname ?? 'Não informado'}`,
            `**ID:** ${wt.id ?? 'Não informado'}`,
            `**Cargo no clã:** ${wt.role ?? 'Não informado'}`,
            `**Entrada:** ${wt.joinedAt ?? 'Não informado'}`,
            `**Rating:** ${wt.rating ?? 0}`,
            `**Atividade:** ${wt.activity ?? 0}`,
            `**Última verificação:** ${wt.lastActivityCheck ? new Date(wt.lastActivityCheck).toLocaleString('pt-BR') : 'Não informado'}`,
          ].join('\n'),
          inline: true,
        },
        {
          name: '💬 Discord',
          value: dc.id
            ? [
                `**Usuário:** <@${dc.id}>`,
                `**ID:** ${dc.id}`,
                `**Username:** ${dc.username ?? 'Não informado'}`,
                `**Apelido:** ${dc.nickname ?? dc.displayName ?? 'Não informado'}`,
                `**Entrada:** ${dc.joinedServerAt ? new Date(dc.joinedServerAt).toLocaleString('pt-BR') : 'Não informado'}`,
              ].join('\n')
            : '🔴 **Não vinculado**',
          inline: true,
        },
        {
          name: '📊 Status',
          value: [
            `**Vínculo:** ${status.vinculado ? '🟢 Vinculado' : '🔴 Não vinculado'}`,
            `**Recrutamento:** ${statusLabel(status.recrutamento)}`,
            `**Amigos:** ${statusLabel(status.amigo)}`,
            `**Formulários:** ${totalForms}`,
            `**Tickets:** ${member.tickets?.length ?? 0}`,
            `**Eventos:** ${member.eventos?.length ?? 0}`,
          ].join('\n'),
          inline: true,
        },
        {
          name: '🎖️ Cargos atuais',
          value: roleNames(roles),
          inline: false,
        },
        {
          name: '🔗 Vínculo',
          value: currentLink
            ? `**Discord:** ${currentLink.discordId ? `<@${currentLink.discordId}>` : 'Não informado'}\n**Data:** ${currentLink.linkedAt ? new Date(currentLink.linkedAt).toLocaleString('pt-BR') : 'Não informado'}\n**Responsável:** ${currentLink.by ? `<@${currentLink.by}>` : 'Não informado'}`
            : status.vinculado
              ? '🟢 Marcado como vinculado, mas sem registro detalhado do vínculo atual.'
              : '🔴 Nenhum vínculo registrado.',
          inline: true,
        },
        {
          name: '📋 Último formulário',
          value: lastForm ? formatForm({ ...lastForm, tipo: lastForm.tipo }) .slice(0, 1024) : 'Nenhum formulário registrado.',
          inline: true,
        },
        {
          name: '📜 Histórico recente',
          value: formatHistory(member).slice(0, 1024),
          inline: false,
        },
      )
      .setFooter({ text: 'OMSF • Ficha central do membro' })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`ficha_formulario:${found.key}`)
        .setLabel('Formulários')
        .setEmoji('📋')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`ficha_cargos:${found.key}`)
        .setLabel('Cargos')
        .setEmoji('🎖️')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`ficha_historico:${found.key}`)
        .setLabel('Histórico')
        .setEmoji('📜')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`ficha_vinculo:${found.key}`)
        .setLabel('Vínculo')
        .setEmoji('🔗')
        .setStyle(ButtonStyle.Primary),
    );

    return interaction.editReply({ embeds: [embed], components: [row] });
  },
};
