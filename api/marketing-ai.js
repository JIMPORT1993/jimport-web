'use strict';

const base = 'https://jzthabpvevvustttlreb.supabase.co';
const anon = 'sb_publishable_i90Ns7-JD-iNInfajvHy8Q_3_TzOMUK';
const env = process.env;
const crypto = require('node:crypto');
const OAUTH_COOKIE = 'jimport_oauth';

function origin() {
  const value = env.SOCIAL_ORIGIN || '';
  const u = new URL(value);
  if (u.protocol !== 'https:' || u.origin !== value) {
    throw new Error('SOCIAL_ORIGIN debe ser HTTPS y no llevar barra final.');
  }
  return u.origin;
}

function key() {
  if (!/^[a-f0-9]{64}$/i.test(env.SOCIAL_ENCRYPTION_KEY || '')) {
    throw new Error('SOCIAL_ENCRYPTION_KEY debe tener 64 caracteres hexadecimales.');
  }
  return Buffer.from(env.SOCIAL_ENCRYPTION_KEY, 'hex');
}

function configDiagnostics() {
  let siteOrigin = null;
  try {
    const value = env.SOCIAL_ORIGIN || '';
    const u = new URL(value);
    if (u.protocol === 'https:' && u.origin === value) siteOrigin = u.origin;
  } catch {}

  const checks = {
    SOCIAL_ORIGIN: !!siteOrigin,
    META_APP_ID: /^\d+$/.test(env.META_APP_ID || ''),
    META_APP_SECRET: !!env.META_APP_SECRET,
    META_GRAPH_VERSION: /^v\d+\.0$/.test(env.META_GRAPH_VERSION || ''),
    FB_PAGE_ID: /^\d+$/.test(env.FB_PAGE_ID || ''),
    SUPABASE_SERVICE_ROLE_KEY: !!env.SUPABASE_SERVICE_ROLE_KEY,
    SOCIAL_ENCRYPTION_KEY: /^[a-f0-9]{64}$/i.test(env.SOCIAL_ENCRYPTION_KEY || '')
  };
  const missing = Object.entries(checks).filter(([, ok]) => !ok).map(([name]) => name);
  return {
    ready: missing.length === 0,
    checks,
    missing,
    appId: /^\d+$/.test(env.META_APP_ID || '') ? env.META_APP_ID : null,
    pageId: /^\d+$/.test(env.FB_PAGE_ID || '') ? env.FB_PAGE_ID : null,
    graphVersion: /^v\d+\.0$/.test(env.META_GRAPH_VERSION || '') ? env.META_GRAPH_VERSION : null,
    appDomain: siteOrigin ? new URL(siteOrigin).hostname : null,
    redirectUri: siteOrigin ? siteOrigin + '/api/marketing-ai' : null
  };
}

const metaReady = () => configDiagnostics().ready;
const graph = () => 'https://graph.facebook.com/' + env.META_GRAPH_VERSION + '/';
const redirect = () => origin() + '/api/marketing-ai';
const table = base + '/rest/v1/jimport_social_connection';

function seal(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

function unseal(value) {
  const body = Buffer.from(value, 'base64url');
  if (body.length < 29) throw new Error('Estado OAuth inválido.');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), body.subarray(0, 12));
  decipher.setAuthTag(body.subarray(12, 28));
  return JSON.parse(Buffer.concat([decipher.update(body.subarray(28)), decipher.final()]));
}

function db() {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY en Vercel.');
  return {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
    'Content-Type': 'application/json'
  };
}

function makeError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

async function request(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(110000) });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.ok === false || data?.error) {
    const message = data?.error?.error_user_msg || data?.error?.message || data?.message || ('HTTP ' + response.status);
    throw makeError('meta_api', String(message).slice(0, 240));
  }
  return data;
}

const post = (url, data, headers = {}) => request(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(data)
});

async function stored() {
  if (!metaReady()) return null;
  const rows = await request(table + '?id=eq.meta&select=encrypted', { headers: db() });
  return rows.length ? unseal(rows[0].encrypted) : null;
}

function returnUrl(result, reason, instagramMissing = false) {
  const url = new URL('/social-studio.html', origin());
  url.searchParams.set('meta', result);
  if (reason) url.searchParams.set('reason', reason);
  if (instagramMissing) url.searchParams.set('instagram', 'missing');
  return url.toString();
}

function safeReason(error) {
  const allowed = new Set(['config', 'cancelled', 'state', 'page_not_found', 'permission', 'meta_api']);
  return allowed.has(error?.code) ? error.code : 'unknown';
}

async function callback(req, res) {
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Set-Cookie', OAUTH_COOKIE + '=; Max-Age=0; Path=/api/marketing-ai; Secure; HttpOnly; SameSite=Lax');
  const query = req.query || {};

  if (query.error) {
    return res.redirect(303, returnUrl('error', 'cancelled'));
  }

  try {
    const setup = configDiagnostics();
    if (!setup.ready) throw makeError('config', 'Falta completar la configuración privada de Meta en Vercel.');

    const cookie = (req.headers.cookie || '').match(/(?:^|; )jimport_oauth=([^;]+)/)?.[1];
    const state = unseal(cookie || '');
    if (state.n !== query.state || state.exp < Date.now() || typeof query.code !== 'string') {
      throw makeError('state', 'La autorización venció o el estado OAuth no coincide.');
    }

    const codeParams = new URLSearchParams({
      client_id: env.META_APP_ID,
      client_secret: env.META_APP_SECRET,
      redirect_uri: redirect(),
      code: query.code
    });
    const shortToken = await request(graph() + 'oauth/access_token?' + codeParams);
    if (!shortToken?.access_token) throw makeError('meta_api', 'Meta no devolvió un token de usuario.');

    const longParams = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: env.META_APP_ID,
      client_secret: env.META_APP_SECRET,
      fb_exchange_token: shortToken.access_token
    });
    const longToken = await request(graph() + 'oauth/access_token?' + longParams);
    if (!longToken?.access_token) throw makeError('meta_api', 'Meta no devolvió un token de larga duración.');

    const pageParams = new URLSearchParams({
      fields: 'id,name,access_token,instagram_business_account',
      limit: '100'
    });
    const pages = await request(graph() + 'me/accounts?' + pageParams, {
      headers: { Authorization: 'Bearer ' + longToken.access_token }
    });
    const page = (pages.data || []).find(item => String(item.id) === String(env.FB_PAGE_ID));
    if (!page) throw makeError('page_not_found', 'No se encontró la página configurada en FB_PAGE_ID.');
    if (!page.access_token) throw makeError('permission', 'Meta no entregó un token de página. Revisa los permisos y el acceso de administrador.');

    await post(table, {
      id: 'meta',
      encrypted: seal({
        page: page.id,
        name: page.name,
        token: page.access_token,
        ig: page.instagram_business_account?.id || null
      })
    }, { ...db(), Prefer: 'resolution=merge-duplicates' });

    return res.redirect(303, returnUrl('connected', null, !page.instagram_business_account?.id));
  } catch (error) {
    console.error('[JIMPORT Meta OAuth]', safeReason(error), String(error?.message || 'Error').slice(0, 240));
    try {
      return res.redirect(303, returnUrl('error', safeReason(error)));
    } catch {
      return res.status(400).json({ error: 'No se pudo completar OAuth. Comprueba SOCIAL_ORIGIN y las variables privadas de Vercel.' });
    }
  }
}

const platforms = ['Facebook', 'Instagram', 'Telegram'];
function configured(platform) {
  return Boolean(
    platform === 'Facebook' ? env.FB_PAGE_ID && env.FB_PAGE_TOKEN && env.META_GRAPH_VERSION :
    platform === 'Instagram' ? env.IG_USER_ID && env.IG_ACCESS_TOKEN && env.META_GRAPH_VERSION :
    platform === 'Telegram' ? env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID : false
  );
}
const clean = (value, max = 500) => String(value ?? '').slice(0, max);

module.exports = async function (req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const query = req.query || {};
    if (typeof query.code === 'string' || typeof query.error === 'string') return callback(req, res);
    return res.status(405).json({ error: 'Método no permitido.' });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido.' });

  const authorization = req.headers.authorization;
  if (!/^Bearer \S+$/.test(authorization || '')) return res.status(401).json({ error: 'Inicia sesión.' });
  const userHeaders = { apikey: anon, Authorization: authorization };
  try {
    const admin = await post(base + '/rest/v1/rpc/jimport_is_admin', {}, userHeaders);
    if (admin !== true) return res.status(403).json({ error: 'Sin autorización.' });
  } catch {
    return res.status(403).json({ error: 'No se pudo verificar el administrador.' });
  }

  const body = req.body || {};
  try {
    if (body.action === 'diagnostic') {
      return res.json({ setup: configDiagnostics() });
    }

    if (body.action === 'connect-meta') {
      const setup = configDiagnostics();
      if (!setup.ready) {
        return res.status(400).json({
          error: 'Faltan variables privadas o tienen formato incorrecto en Vercel: ' + setup.missing.join(', '),
          setup
        });
      }
      const nonce = crypto.randomBytes(32).toString('base64url');
      res.setHeader('Set-Cookie', OAUTH_COOKIE + '=' + seal({ n: nonce, exp: Date.now() + 600000 }) + '; Max-Age=600; Path=/api/marketing-ai; Secure; HttpOnly; SameSite=Lax');
      const params = new URLSearchParams({
        client_id: env.META_APP_ID,
        redirect_uri: redirect(),
        state: nonce,
        scope: 'pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish',
        response_type: 'code'
      });
      return res.json({ url: 'https://www.facebook.com/' + env.META_GRAPH_VERSION + '/dialog/oauth?' + params, setup });
    }

    if (body.action === 'disconnect-meta') {
      if (!metaReady()) throw new Error('Meta no está configurado; no se puede descifrar la conexión.');
      const response = await fetch(table + '?id=eq.meta', { method: 'DELETE', headers: db() });
      if (!response.ok) throw new Error('No se pudo desconectar Meta.');
      return res.json({ ok: true });
    }

    const setup = configDiagnostics();
    const connection = setup.ready ? await stored() : null;
    const credentials = connection ? {
      FB_PAGE_ID: connection.page,
      FB_PAGE_TOKEN: connection.token,
      IG_USER_ID: connection.ig,
      IG_ACCESS_TOKEN: connection.token
    } : env;
    const available = platform => platform === 'Facebook'
      ? Boolean(credentials.FB_PAGE_ID && credentials.FB_PAGE_TOKEN && env.META_GRAPH_VERSION)
      : platform === 'Instagram'
        ? Boolean(credentials.IG_USER_ID && credentials.IG_ACCESS_TOKEN && env.META_GRAPH_VERSION)
        : configured(platform);

    if (body.action === 'status') {
      return res.json({
        free: true,
        metaReady: setup.ready,
        setup,
        account: connection?.name || null,
        networks: Object.fromEntries(platforms.map(platform => [platform, available(platform)]))
      });
    }

    if (body.action === 'publish') {
      const platform = body.platform;
      if (!platforms.includes(platform) || !available(platform)) return res.status(400).json({ error: 'Plataforma no configurada.' });
      if (!/^[a-f0-9-]{36}$/i.test(body.job || '')) return res.status(400).json({ error: 'Identificador inválido.' });
      const caption = clean(body.caption, platform === 'Telegram' ? 1024 : 2200);
      if (!caption.trim() || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(body.image || '') || body.image.length > 3500000) {
        return res.status(400).json({ error: 'Texto o imagen JPG inválidos (máximo 2.6 MB).' });
      }
      const bytes = Buffer.from(body.image.split(',')[1], 'base64');
      if (bytes[0] !== 255 || bytes[1] !== 216) return res.status(400).json({ error: 'JPG inválido.' });

      const postsTable = base + '/rest/v1/jimport_marketing_posts';
      const claim = await fetch(postsTable, {
        method: 'POST',
        headers: { ...userHeaders, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ job: body.job, platform, status: 'pending', caption })
      });
      if (claim.status === 409) return res.status(409).json({ error: 'Este envío ya fue registrado; consulta el historial antes de repetir.' });
      if (!claim.ok) return res.status(503).json({ error: 'Ejecuta JIMPORT_AI_IMAGE_CATALOG.sql en Supabase si todavía no instalaste la migración.' });

      const update = async (status, externalId) => {
        const response = await fetch(postsTable + '?job=eq.' + body.job + '&platform=eq.' + platform, {
          method: 'PATCH',
          headers: { ...userHeaders, 'Content-Type': 'application/json' },
          body: JSON.stringify({ status, external_id: externalId })
        });
        return response.ok;
      };

      let externalId;
      try {
        const graphRoot = 'https://graph.facebook.com/' + env.META_GRAPH_VERSION + '/';
        const file = new Blob([bytes], { type: 'image/jpeg' });
        if (platform === 'Facebook') {
          const form = new FormData();
          form.append('source', file, 'jimport.jpg');
          form.append('caption', caption);
          form.append('access_token', credentials.FB_PAGE_TOKEN);
          const result = await request(graphRoot + encodeURIComponent(credentials.FB_PAGE_ID) + '/photos', { method: 'POST', body: form });
          externalId = result.post_id || result.id;
        } else if (platform === 'Telegram') {
          const form = new FormData();
          form.append('chat_id', env.TELEGRAM_CHAT_ID);
          form.append('caption', caption);
          form.append('photo', file, 'jimport.jpg');
          const result = await request('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/sendPhoto', { method: 'POST', body: form });
          externalId = result.result?.message_id;
        } else {
          const path = body.job + '.jpg';
          const upload = await fetch(base + '/storage/v1/object/jimport-marketing/' + path, {
            method: 'POST',
            headers: { ...userHeaders, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' },
            body: bytes
          });
          if (!upload.ok) throw new Error('No se pudo guardar la imagen pública de Instagram.');
          const imageUrl = base + '/storage/v1/object/public/jimport-marketing/' + path;
          const igRoot = graphRoot + encodeURIComponent(credentials.IG_USER_ID);
          const media = await post(igRoot + '/media', { image_url: imageUrl, caption, access_token: credentials.IG_ACCESS_TOKEN });
          if (!media.id) throw new Error('Instagram no devolvió un contenedor de publicación.');
          const published = await post(igRoot + '/media_publish', { creation_id: media.id, access_token: credentials.IG_ACCESS_TOKEN });
          externalId = published.id;
        }
        if (!externalId) throw new Error('La red social no devolvió un identificador de publicación.');
      } catch {
        await update('uncertain', null).catch(() => {});
        return res.status(502).json({ error: 'Envío no confirmado. Revisa la red social antes de reintentar; no se reenvía automáticamente.' });
      }

      const logged = await update('published', String(externalId)).catch(() => false);
      return res.json({ id: String(externalId), logged });
    }

    if (body.action === 'history') {
      const history = await request(base + '/rest/v1/jimport_marketing_posts?select=job,platform,status,external_id,created_at&order=created_at.desc&limit=50', { headers: userHeaders });
      return res.json({ history });
    }

    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (error) {
    return res.status(502).json({ error: clean(error.message, 220) });
  }
};
