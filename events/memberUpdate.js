import { Events } from 'discord.js';
import { syncDiscordMember } from '../utils/membros.js';
export default {name:Events.GuildMemberUpdate,async execute(oldMember,newMember){try{await syncDiscordMember(newMember);}catch(e){console.error('❌ Erro ao sincronizar ficha:',e.message||e);}}};
