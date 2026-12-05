import {SlashCommandBuilder,PermissionFlagsBits} from 'discord.js';
import {syncAllGuildMembers} from '../utils/membros.js';
export default {data:new SlashCommandBuilder().setName('sincronizar_membros').setDescription('Sincroniza fichas conhecidas com cargos atuais do Discord.').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),async execute(i){await i.deferReply({flags:64});const n=await syncAllGuildMembers(i.guild);await i.editReply(`✅ ${n} ficha(s) sincronizada(s).`);}};
