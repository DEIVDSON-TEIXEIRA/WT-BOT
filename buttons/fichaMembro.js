import { EmbedBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';
import recrutamentoConfig from '../config/recrutamento.js';
import { findMember } from '../utils/membros.js';

const STAFF_ROLE_ID = recrutamentoConfig.cargoStaff;
const staff = (i) => Boolean(
  i.member?.permissions?.has(PermissionFlagsBits.Administrator) ||
  i.member?.roles?.cache?.has(STAFF_ROLE_ID)
);

const text = (v, fallback = 'Não informado') => {
  if (v === undefined || v === null || String(v).trim() === '') return fallback;
  return String(v);
};

const date = (v) => {
  if (!v) return 'Não informado';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString('pt-BR');
};

function formEntries(member) {
  return Object.entries(member.formularios ?? {})
    .flatMap(([tipo, values]) => {
      const list = Array.isArray(values) ? values : values ? [values] : [];
      return list.map((form) => ({ tipo, ...form }));
    })
    .sort((a, b) => String(b.submittedAt ?? '').localeCompare(String(a.submittedAt ?? '')));
}

function formText(form) {
  const d = form?.data ?? form ?? {};
  const fields = [
    ['Idade', d.idade], ['Nick', d.nick], ['Nação', d.nacao], ['Veículos', d.veiculos],
    ['Tier', d.tier], ['Onde conheceu', d.conheceu], ['Já solicitou entrada', d.solicitou],
    ['Competitivo', d.competitivo], ['Batalhas de clã', d.batalhas], ['Disponibilidade', d.disponibilidade],
    ['Experiência', d.experiencia], ['Aceita críticas', d.criticas], ['Treinos/reuniões', d.treinos],
    ['Objetivo', d.objetivo], ['Observação', d.observacao],
    ['Amigo informado', d.amigo], ['Relacionamento', d.relacionamento],
  ].filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== '');

  return [
    `**Tipo:** ${text(form?.tipo)}`,
    `**Resultado:** ${text(form?.result)}`,
    `**Enviado:** ${date(form?.submittedAt)}`,
    '',
    ...(fields.length ? fields.map(([label, value]) => `**${label}:** ${value}`) : ['Nenhum campo preenchido.']),
  ].join('\n');
}

function cargoText(member) {
  const roles = member.discord?.roles ?? member.cargos?.atuais ?? [];
  if (!roles.length) return 'Nenhum cargo registrado.';
  return roles
    .slice()
    .sort((a, b) => (b.position ?? 0) - (a.position ?? 0))
    .map((r) => `• ${r.name ?? `<@&${r.id}>`}`)
    .join('\n');
}

function historyText(member) {
  const items = [
    ...(member.eventos ?? []).map((x) => ({ ...x, origem: 'Evento' })),
    ...(member.tickets ?? []).map((x) => ({ ...x, origem: 'Ticket' })),
    ...(member.cargos?.historico ?? []).map((x) => ({ ...x, origem: 'Cargo' })),
    ...(member.vinculos?.historico ?? []).map((x) => ({ ...x, origem: 'Vínculo' })),
  ].sort((a, b) => String(b.at ?? b.createdAt ?? '').localeCompare(String(a.at ?? a.createdAt ?? '')));

  if (!items.length) return 'Nenhum histórico registrado.';

  return items.slice(0, 15).map((x) => {
    const action = x.action ?? x.type ?? x.result ?? x.status ?? 'Atualização';
    return `• **${date(x.at ?? x.createdAt)}** — ${x.origem}: ${action}${x.by ? ` • por <@${x.by}>` : ''}`;
  }).join('\n');
}

export default {
  customId: 'ficha_acoes',

  async execute(interaction) {
    if (!staff(interaction)) {
      return interaction.reply({
        content: '⛔ Apenas a Staff pode consultar fichas de membros.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const match = interaction.customId.match(/^ficha_(formulario|cargos|historico|vinculo):(.+)$/);
    if (!match) {
      return interaction.reply({ content: '❌ Ação inválida.', flags: MessageFlags.Ephemeral });
    }

    const [, action, key] = match;
    const found = await findMember(key);
    const member = found?.data;

    if (!member) {
      return interaction.reply({ content: '❌ Ficha não encontrada.', flags: MessageFlags.Ephemeral });
    }

    const nick = member.warThunder?.nickname ?? 'Membro';

    if (action === 'formulario') {
      const forms = formEntries(member);
      if (!forms.length) {
        return interaction.reply({
          embeds: [new EmbedBuilder().setTitle(`📋 Formulários • ${nick}`).setDescription('Nenhum formulário registrado.').setTimestamp()],
          flags: MessageFlags.Ephemeral,
        });
      }

      const embeds = forms.slice(0, 3).map((form, index) => new EmbedBuilder()
        .setTitle(`📋 Formulário ${index + 1} • ${nick}`)
        .setDescription(formText(form).slice(0, 4000))
        .setTimestamp());

      return interaction.reply({ embeds, flags: MessageFlags.Ephemeral });
    }

    if (action === 'cargos') {
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setTitle(`🎖️ Cargos • ${nick}`)
          .addFields(
            { name: 'Atuais', value: cargoText(member), inline: false },
            { name: 'Histórico', value: (member.cargos?.historico?.length ? historyText({ cargos: { historico: member.cargos.historico } }) : 'Nenhuma alteração de cargo registrada.'), inline: false },
          )
          .setTimestamp()],
        flags: MessageFlags.Ephemeral,
      });
    }

    if (action === 'historico') {
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setTitle(`📜 Histórico • ${nick}`)
          .setDescription(historyText(member).slice(0, 4000))
          .setTimestamp()],
        flags: MessageFlags.Ephemeral,
      });
    }

    const dc = member.discord ?? {};
    const link = member.vinculos?.atual;
    return interaction.reply({
      embeds: [new EmbedBuilder()
        .setTitle(`🔗 Vínculo • ${nick}`)
        .addFields(
          { name: 'Status', value: member.status?.vinculado ? '🟢 Vinculado' : '🔴 Não vinculado', inline: true },
          { name: 'Discord', value: dc.id ? `<@${dc.id}>` : 'Não vinculado', inline: true },
          { name: 'ID Discord', value: text(dc.id), inline: true },
          { name: 'Username', value: text(dc.username), inline: true },
          { name: 'Vinculado em', value: date(link?.linkedAt), inline: true },
          { name: 'Responsável', value: link?.by ? `<@${link.by}>` : 'Não registrado', inline: true },
        )
        .setTimestamp()],
      flags: MessageFlags.Ephemeral,
    });
  },
};
