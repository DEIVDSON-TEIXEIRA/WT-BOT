import fs from 'node:fs/promises';
import path from 'node:path';

const DIR = path.resolve('./data/membros');
const SAVE = path.resolve('./data/saveData.json');
const now = () => new Date().toISOString();

const base = () => ({
  schemaVersion: 4,
  createdAt: now(),
  updatedAt: now(),
  discord: {
    id: null, username: null, displayName: null, nickname: null,
    mention: null, joinedServerAt: null, roles: [],
  },
  warThunder: {
    id: null, nickname: null, role: null, joinedAt: null,
    rating: 0, activity: 0, lastActivityCheck: null,
  },
  status: {
    vinculado: false,
    recrutamento: 'nao_registrado',
    amigo: 'nao_registrado',
  },
  formularios: { recrutamento: [], amigo: [] },
  cargos: { atuais: [], historico: [] },
  vinculos: { atual: null, historico: [] },
  tickets: [],
  eventos: [],
});

function merge(a, b) {
  const out = structuredClone(a ?? {});
  for (const [key, value] of Object.entries(b ?? {})) {
    if (value === undefined) continue;
    if (
      value && typeof value === 'object' && !Array.isArray(value) &&
      out[key] && typeof out[key] === 'object' && !Array.isArray(out[key])
    ) out[key] = merge(out[key], value);
    else out[key] = value;
  }
  return out;
}

function normalize(value) {
  return String(value ?? '').trim().toLowerCase();
}

function keyFor(member) {
  const id = member?.id ?? member?.warThunder?.id;
  return `wt_${String(id ?? '').trim()}`;
}

function discordKey(id) {
  return `discord_${String(id).replace(/\D/g, '')}`;
}

function fileFor(key) {
  return path.join(DIR, `${String(key).replace(/[^a-zA-Z0-9_-]/g, '_')}.json`);
}

async function ensure() {
  await fs.mkdir(DIR, { recursive: true });
}

async function readSaveData() {
  try {
    return JSON.parse(await fs.readFile(SAVE, 'utf8'));
  } catch {
    return null;
  }
}

async function writeSaveData(data) {
  await fs.mkdir(path.dirname(SAVE), { recursive: true });
  const tmp = `${SAVE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, SAVE);
}

export async function readMember(key) {
  await ensure();
  try { return JSON.parse(await fs.readFile(fileFor(key), 'utf8')); }
  catch { return null; }
}

export async function writeMember(key, data) {
  await ensure();
  const old = await readMember(key);
  const out = merge(base(), merge(old, data));
  out.schemaVersion = 4;
  out.updatedAt = now();

  const target = fileFor(key);
  const tmp = `${target}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(out, null, 2), 'utf8');
  await fs.rename(tmp, target);
  return out;
}

export async function listMembers() {
  await ensure();
  const files = (await fs.readdir(DIR)).filter(f => /^(?:wt|discord)_.+\.json$/.test(f));
  const result = [];
  for (const file of files) {
    try {
      result.push({
        key: file.slice(0, -5),
        data: JSON.parse(await fs.readFile(path.join(DIR, file), 'utf8')),
      });
    } catch {}
  }
  return result;
}

export async function findMember(query) {
  const q = normalize(query);
  if (!q) return null;
  const mentionId = q.match(/^<@!?(\d+)>$/)?.[1] ?? q.replace(/^@/, '');

  const records = await listMembers();
  for (const item of records) {
    const m = item.data;
    const values = [
      item.key, m?.warThunder?.id, m?.warThunder?.nickname,
      m?.discord?.id, m?.discord?.username, m?.discord?.displayName,
      m?.discord?.nickname, m?.discord?.mention,
    ].filter(v => v !== null && v !== undefined).map(normalize);
    if (values.includes(q) || values.includes(normalize(mentionId))) return item;
  }

  const save = await readSaveData();
  for (const m of save?.members ?? []) {
    const discordId = String(m.tag ?? '').match(/<@!?(\d+)>/)?.[1] ?? '';
    const values = [`wt_${m.id}`, m.id, m.nickname, m.discordtag, m.tag, discordId]
      .filter(Boolean).map(normalize);
    if (values.includes(q) || values.includes(normalize(mentionId))) {
      return {
        key: `wt_${m.id}`,
        data: merge(base(), {
          warThunder: {
            id: m.id, nickname: m.nickname, role: m.role, joinedAt: m.joinedAt,
            rating: Number(m.rating) || 0, activity: Number(m.activity) || 0,
            lastActivityCheck: m.lastActivityCheck ?? null,
          },
          ...(discordId ? {
            discord: { id: discordId, username: m.discordtag || null, mention: `<@${discordId}>` },
            status: { vinculado: true },
          } : {}),
        }),
      };
    }
  }
  return null;
}

export async function syncClanDatabase() {
  const data = await readSaveData();
  if (!data) return { total: 0, created: 0, updated: 0, migrated: 0 };

  const records = await listMembers();
  const byDiscord = new Map();
  for (const item of records) {
    const id = item.data?.discord?.id;
    if (id) byDiscord.set(String(id), item);
  }

  let created = 0, updated = 0, migrated = 0;
  const clanMembers = data.members ?? [];

  for (const member of clanMembers) {
    if (member?.id === undefined || !member.nickname) continue;

    const key = keyFor(member);
    const existing = await readMember(key);
    const discordId = String(member.tag ?? '').match(/<@!?(\d+)>/)?.[1] ?? null;

    const patch = {
      warThunder: {
        id: member.id,
        nickname: member.nickname,
        role: member.role ?? null,
        joinedAt: member.joinedAt ?? null,
        rating: Number(member.rating) || 0,
        activity: Number(member.activity) || 0,
        lastActivityCheck: member.lastActivityCheck ?? null,
      },
    };

    if (discordId) {
      patch.discord = {
        id: discordId,
        username: member.discordtag || null,
        mention: `<@${discordId}>`,
      };
      patch.status = { vinculado: true };
    }

    const discordRecord = discordId ? byDiscord.get(discordId) : null;
    if (discordRecord && discordRecord.key !== key) {
      const merged = merge(discordRecord.data, patch);
      await writeMember(key, merged);
      await fs.unlink(fileFor(discordRecord.key)).catch(() => {});
      byDiscord.delete(discordId);
      migrated++;
      updated++;
    } else {
      await writeMember(key, patch);
      existing ? updated++ : created++;
    }
  }

  // Reanexa formulários persistidos em candidatos ao cadastro WT assim que o nick aparece no clã.
  const applications = Array.isArray(data.applications) ? data.applications : [];
  const appByNick = new Map();
  for (const app of applications) {
    const nick = normalize(app.warThunderNickname ?? app.data?.nick);
    if (nick) appByNick.set(`${app.type}:${nick}`, app);
  }

  for (const member of clanMembers) {
    const key = keyFor(member);
    const record = await readMember(key);
    if (!record) continue;

    let changed = false;
    const forms = record.formularios ?? {};
    for (const type of ['recrutamento', 'amigo']) {
      const app = appByNick.get(`${type}:${normalize(member.nickname)}`);
      if (!app) continue;
      const arr = Array.isArray(forms[type]) ? forms[type] : [];
      const exists = arr.some(f =>
        f.ticket?.id && app.ticket?.id && String(f.ticket.id) === String(app.ticket.id)
      );
      if (!exists) {
        arr.push({
          submittedAt: app.submittedAt ?? now(),
          result: app.result ?? 'PENDENTE',
          data: structuredClone(app.data ?? {}),
          ...(app.ticket ? { ticket: app.ticket } : {}),
        });
        forms[type] = arr;
        record.status[type] = app.result ?? 'PENDENTE';
        changed = true;
      }
    }
    if (changed) {
      record.formularios = forms;
      await writeMember(key, record);
    }
  }

  return { total: clanMembers.length, created, updated, migrated };
}

export async function syncDiscordMember(discordMember) {
  if (!discordMember?.id) return null;
  const found = await findMember(discordMember.id);
  if (!found) return null;

  const roles = [...discordMember.roles.cache.values()]
    .filter(role => role.id !== discordMember.guild.id)
    .map(role => ({ id: role.id, name: role.name, position: role.position }));

  const previous = found.data.cargos?.atuais ?? [];
  const previousIds = previous.map(r => r.id).sort().join(',');
  const currentIds = roles.map(r => r.id).sort().join(',');
  const history = [...(found.data.cargos?.historico ?? [])];

  if (previousIds && previousIds !== currentIds) {
    history.push({ at: now(), type: 'cargos_atualizados', cargos: roles });
  }

  return writeMember(found.key, {
    discord: {
      id: discordMember.id,
      username: discordMember.user?.username ?? null,
      displayName: discordMember.displayName ?? null,
      nickname: discordMember.nickname ?? null,
      mention: `<@${discordMember.id}>`,
      joinedServerAt: discordMember.joinedAt?.toISOString?.() ?? null,
      roles,
    },
    cargos: { atuais: roles, historico: history },
  });
}

export async function syncAllGuildMembers(guild) {
  let synced = 0;
  for (const member of guild.members.cache.values()) {
    if (await syncDiscordMember(member)) synced++;
  }
  return synced;
}

export async function recordForm({ key, type, data, result = 'PENDENTE', ticket = null, discord = null }) {
  const found = await findMember(key);
  const targetKey = found?.key ?? (discord?.id ? discordKey(discord.id) : String(key));
  const member = await readMember(targetKey) ?? base();
  const submittedAt = now();

  const entry = {
    submittedAt,
    result,
    data: structuredClone(data ?? {}),
    ...(ticket ? { ticket } : {}),
  };

  if (!Array.isArray(member.formularios[type])) member.formularios[type] = [];
  member.formularios[type].push(entry);
  member.status[type] = result;

  if (data?.nick) {
    member.warThunder = merge(member.warThunder, { nickname: data.nick });
  }

  if (discord?.id) {
    member.discord = merge(member.discord, {
      id: discord.id,
      username: discord.username ?? null,
      displayName: discord.displayName ?? null,
      nickname: discord.nickname ?? null,
      mention: `<@${discord.id}>`,
    });
  }

  member.eventos.push({ at: submittedAt, type: 'formulario', formulario: type, result });
  const saved = await writeMember(targetKey, member);

  const save = await readSaveData();
  if (save) {
    if (!Array.isArray(save.applications)) save.applications = [];

    const duplicate = save.applications.some(a =>
      ticket?.id && a.ticket?.id && String(a.ticket.id) === String(ticket.id)
    );

    if (!duplicate) {
      save.applications.push({
        submittedAt,
        discordId: discord?.id ?? member.discord?.id ?? null,
        discordUsername: discord?.username ?? member.discord?.username ?? null,
        warThunderId: member.warThunder?.id ?? null,
        warThunderNickname: member.warThunder?.nickname ?? data?.nick ?? null,
        type, result, data: structuredClone(data ?? {}), ticket,
      });
      save.updatedAt = now();
      await writeSaveData(save);
    }
  }

  return saved;
}

export async function updateLatestFormResult({ key, type, result, responsible = null }) {
  const found = await findMember(key);
  if (!found) return null;

  const member = found.data;
  const forms = Array.isArray(member.formularios?.[type]) ? member.formularios[type] : [];
  const latest = forms.at(-1);
  if (latest) latest.result = result;
  member.status[type] = result;
  member.eventos.push({ at: now(), type: 'formulario_status', formulario: type, result, by: responsible });

  const saved = await writeMember(found.key, member);
  const save = await readSaveData();
  if (save?.applications) {
    const discordId = saved.discord?.id ?? null;
    const nick = saved.warThunder?.nickname ?? null;
    const app = [...save.applications].reverse().find(a =>
      a.type === type &&
      ((discordId && String(a.discordId) === String(discordId)) ||
       (!discordId && normalize(a.warThunderNickname) === normalize(nick)))
    );
    if (app) {
      app.result = result;
      app.responsible = responsible;
      app.updatedAt = now();
      save.updatedAt = now();
      await writeSaveData(save);
    }
  }
  return saved;
}

export async function recordLink({ key, discordMember, responsible = null }) {
  const found = await findMember(key);
  const targetKey = found?.key ?? key;
  const member = await readMember(targetKey) ?? base();
  const at = now();

  if (member.vinculos?.atual) {
    member.vinculos.historico.push({ ...member.vinculos.atual, endedAt: at });
  }

  member.vinculos.atual = { discordId: discordMember?.id ?? null, linkedAt: at, by: responsible };
  member.status.vinculado = true;

  if (discordMember) {
    member.discord = merge(member.discord, {
      id: discordMember.id,
      username: discordMember.user?.username ?? null,
      displayName: discordMember.displayName ?? null,
      nickname: discordMember.nickname ?? null,
      mention: `<@${discordMember.id}>`,
    });
  }

  member.eventos.push({ at, type: 'vinculo', action: 'vinculado', by: responsible });
  const saved = await writeMember(targetKey, member);

  const save = await readSaveData();
  if (save?.members) {
    const wtId = saved.warThunder?.id;
    const wt = save.members.find(m => String(m.id) === String(wtId));
    if (wt) {
      wt.tag = discordMember?.id ? `<@${discordMember.id}>` : '';
      wt.discordtag = discordMember?.user?.username ?? '';
      save.updatedAt = now();
      await writeSaveData(save);
    }
  }
  return saved;
}

export async function recordEvent(key, event) {
  const found = await findMember(key);
  const targetKey = found?.key ?? key;
  const member = await readMember(targetKey) ?? base();
  member.eventos.push({ at: now(), ...event });
  return writeMember(targetKey, member);
}

export function buildMemberSummary(member = {}) {
  return {
    nickname: member.warThunder?.nickname ?? 'Não informado',
    role: member.warThunder?.role ?? 'Não informado',
    rating: member.warThunder?.rating ?? 0,
    activity: member.warThunder?.activity ?? 0,
    discordId: member.discord?.id ?? null,
    vinculado: Boolean(member.status?.vinculado),
    recrutamento: member.status?.recrutamento ?? 'nao_registrado',
    amigo: member.status?.amigo ?? 'nao_registrado',
    formularios: Object.values(member.formularios ?? {})
      .reduce((total, value) => total + (Array.isArray(value) ? value.length : value ? 1 : 0), 0),
    cargos: member.cargos?.atuais?.length ?? member.discord?.roles?.length ?? 0,
    eventos: member.eventos?.length ?? 0,
    tickets: member.tickets?.length ?? 0,
  };
}

export const summarizeMember = buildMemberSummary;
