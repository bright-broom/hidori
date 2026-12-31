/*
 * 暗号化された回答を預かる API。中身は読めないので、確かめるのは
 * 「だれが書き換えてよいか」「受け付けてよい時期か」「大きすぎないか」だけ。
 */
interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  LIMITER: RateLimit;
}
interface EventRow {
  id: string;
  admin_hash: string;
  data: string;
  private: string | null;
  rev: number;
  closed: number;
  deadline_at: number | null;
  hidden: number;
}

const MAX_ANSWERS = 300;
const MAX_EVENT = 40_000;
const MAX_ANSWER = 8_000;
const YEAR = 365 * 86_400_000;
const ID = /^[A-Za-z0-9_-]{12,32}$/;
const TOKEN = /^[A-Za-z0-9_-]{22,64}$/;

/** 画面は code を見て、利用者の言語で説明する */
class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}
const json = (body: unknown, status = 200, cookies: string[] = []) => {
  const headers = new Headers({ 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  for (const cookie of cookies) headers.append('set-cookie', cookie);
  return Response.json(body, { status, headers });
};
/*
 * Safari は、7日分使われる間に触らなかったサイトの localStorage を消す。幹事が日を決められなくなるので、
 * 書き換えるための鍵だけを、消されない「サーバーが付ける Cookie」にも残す。
 * Cookie だけで書き換えは認めない。読み込みのときに端末へ返し、端末がヘッダーに付けて送る。
 * 中身を読む鍵はここに来ないので、入れようがない。
 */
type Kept = 'admin' | 'answer';
function keep(request: Request, id: string, name: Kept, value: string): string {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  const age = value ? YEAR / 1000 : 0;
  return `${name}=${value}; Path=/api/events/${id}; Max-Age=${age}; HttpOnly; SameSite=Strict${secure}`;
}
function kept(request: Request, name: Kept): string {
  const cookies = request.headers.get('cookie')?.split('; ') ?? [];
  return cookies.find((item) => item.startsWith(`${name}=`))?.slice(name.length + 1) ?? '';
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function body(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > MAX_EVENT * 2) throw new ApiError(413, 'tooLarge');
  try {
    const value: unknown = JSON.parse(text);
    if (value && typeof value === 'object' && !Array.isArray(value))
      return value as Record<string, unknown>;
  } catch {
    /* 下で断る */
  }
  throw new ApiError(400, 'invalid');
}
function sealed(value: unknown, max: number): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{16,}$/.test(value))
    throw new ApiError(400, 'invalid');
  if (value.length > max) throw new ApiError(413, 'tooLarge');
  return value;
}
function deadline(value: unknown): number | null {
  if (value === null) return null;
  if (!Number.isSafeInteger(value) || (value as number) < 0) throw new ApiError(400, 'invalid');
  return value as number;
}
function token(request: Request): string {
  const value = request.headers.get('x-token') ?? '';
  if (!TOKEN.test(value)) throw new ApiError(403, 'forbidden');
  return value;
}

async function api(request: Request, env: Env, path: string[]): Promise<Response> {
  const { method } = request;
  const { DB: db } = env;
  const [root, id = '', part, answerId = '', extra] = path;
  if (root !== 'events' || !ID.test(id) || extra !== undefined) throw new ApiError(404, 'notFound');
  if (method !== 'GET') {
    const key = request.headers.get('cf-connecting-ip') ?? 'local';
    if (!(await env.LIMITER.limit({ key })).success) throw new ApiError(429, 'tooMany');
  }
  const now = Date.now();
  const event = await db.prepare('SELECT * FROM events WHERE id = ?').bind(id).first<EventRow>();

  // 作成。番号と鍵は端末で作るので、返事が届かずに送り直しても二重に作られない
  if (method === 'POST' && !part) {
    const hash = await sha256(token(request));
    const cookie = keep(request, id, 'admin', token(request));
    if (event) {
      if (event.admin_hash !== hash) throw new ApiError(409, 'conflict');
      return json({ rev: event.rev }, 200, [cookie]);
    }
    const input = await body(request);
    await db
      .prepare(
        'INSERT INTO events (id, admin_hash, data, deadline_at, updated_at, hidden) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .bind(
        id,
        hash,
        sealed(input.data, MAX_EVENT),
        deadline(input.deadlineAt),
        now,
        input.hidden === true ? 1 : 0,
      )
      .run();
    return json({ rev: 1 }, 201, [cookie]);
  }
  if (!event) throw new ApiError(404, 'notFound');
  const given = request.headers.get('x-token');
  const hash = given ? await sha256(given) : '';
  const admin = hash === event.admin_hash;

  if (!part && method === 'GET') {
    const { results } = await db
      .prepare(
        'SELECT id, token_hash, data FROM answers WHERE event_id = ? ORDER BY created_at, id',
      )
      .bind(id)
      .all<{ id: string; token_hash: string; data: string }>();
    const adminToken = admin ? given! : kept(request, 'admin');
    const isAdmin = admin || (!!adminToken && (await sha256(adminToken)) === event.admin_hash);
    // アプリは Cookie を使えないので、自分の回答の鍵をヘッダーで送る
    const [answerId, answerToken = ''] = (
      request.headers.get('x-answer') ?? kept(request, 'answer')
    ).split('.');
    const own = results.find((answer) => answer.id === answerId);
    const isOwn = !!own && own.token_hash === (await sha256(answerToken));
    return json(
      {
        data: event.data,
        rev: event.rev,
        closed: !!event.closed || (event.deadline_at !== null && now >= event.deadline_at),
        hidden: !!event.hidden,
        answers: results
          .filter((answer) => !event.hidden || isAdmin || (isOwn && answer === own))
          .map(({ id: key, data }) => ({ id: key, data })),
        ...(isAdmin ? { admin: adminToken, private: event.private } : {}),
        ...(isOwn ? { own: { id: own.id, token: answerToken } } : {}),
      },
      200,
      isAdmin ? [keep(request, id, 'admin', adminToken)] : [],
    );
  }

  if (!part || part === 'private') {
    if (!admin) throw new ApiError(403, 'forbidden');
    if (method === 'PUT' && part) {
      const data = sealed((await body(request)).data, MAX_EVENT);
      await db.prepare('UPDATE events SET private = ? WHERE id = ?').bind(data, id).run();
      return json({});
    }
    if (method === 'PUT') {
      const input = await body(request);
      // 別の端末で先に直していたら、上書きせずに知らせる
      const { meta } = await db
        .prepare(
          `UPDATE events SET data = ?, closed = ?, deadline_at = ?, updated_at = ?,
             hidden = COALESCE(?, hidden), rev = rev + 1
           WHERE id = ? AND rev = ?`,
        )
        .bind(
          sealed(input.data, MAX_EVENT),
          input.closed === true ? 1 : 0,
          deadline(input.deadlineAt),
          now,
          // 前の版のアプリは送ってこない。そのときは、いまの設定を変えない
          typeof input.hidden === 'boolean' ? Number(input.hidden) : null,
          id,
          Number(input.rev),
        )
        .run();
      if (!meta.changes) throw new ApiError(409, 'conflict');
      return json({ rev: event.rev + 1 });
    }
    if (method === 'DELETE' && !part) {
      await db.batch([
        db.prepare('DELETE FROM answers WHERE event_id = ?').bind(id),
        db.prepare('DELETE FROM events WHERE id = ?').bind(id),
      ]);
      return json({}, 200, [keep(request, id, 'admin', ''), keep(request, id, 'answer', '')]);
    }
  }

  if (part === 'answers' && ID.test(answerId) && (method === 'PUT' || method === 'DELETE')) {
    const answer = await db
      .prepare('SELECT token_hash FROM answers WHERE event_id = ? AND id = ?')
      .bind(id, answerId)
      .first<{ token_hash: string }>();
    if (answer && !admin && answer.token_hash !== hash) throw new ApiError(403, 'forbidden');
    if (!admin && (event.closed || (event.deadline_at !== null && now >= event.deadline_at)))
      throw new ApiError(409, 'closed');
    const touch = db.prepare('UPDATE events SET updated_at = ? WHERE id = ?').bind(now, id);
    if (method === 'DELETE') {
      await db.batch([
        db.prepare('DELETE FROM answers WHERE event_id = ? AND id = ?').bind(id, answerId),
        touch,
      ]);
      return json({});
    }
    const data = sealed((await body(request)).data, MAX_ANSWER);
    // 幹事が代わりに直したときは、幹事の端末を「回答した本人」にしない
    const cookies = admin ? [] : [keep(request, id, 'answer', `${answerId}.${token(request)}`)];
    if (answer) {
      await db.batch([
        db
          .prepare('UPDATE answers SET data = ? WHERE event_id = ? AND id = ?')
          .bind(data, id, answerId),
        touch,
      ]);
      return json({}, 200, cookies);
    }
    // 上限の確認と追加を1つの文で行い、同時に送られても超えないようにする
    const [{ meta }] = await db.batch([
      db
        .prepare(
          `INSERT INTO answers (event_id, id, token_hash, data, created_at)
           SELECT ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM answers WHERE event_id = ?) < ?`,
        )
        .bind(id, answerId, await sha256(token(request)), data, now, id, MAX_ANSWERS),
      touch,
    ]);
    if (!meta.changes) throw new ApiError(409, 'full');
    return json({}, 201, cookies);
  }
  throw new ApiError(405, 'invalid');
}

/** アプリの中の画面から API を呼べるようにする。鍵は Cookie でなくヘッダーで届くので、ほかのサイトには影響しない */
const APPS = ['capacitor://localhost', 'https://localhost'];
function forApp(request: Request, response: Response): Response {
  const origin = request.headers.get('origin') ?? '';
  if (!APPS.includes(origin)) return response;
  const { headers } = response;
  headers.set('access-control-allow-origin', origin);
  headers.set('access-control-allow-methods', 'GET, POST, PUT, DELETE');
  headers.set('access-control-allow-headers', 'content-type, x-token, x-answer');
  headers.set('access-control-max-age', '86400');
  headers.set('vary', 'origin');
  return response;
}

const EVENT_PAGE = /^(\/[A-Za-z-]+)?\/e\/[^/]+\/?$/;
/** /e/<id> と /en/e/<id> に、書き出し済みの e.html を返す */
async function eventPage(env: Env, url: URL): Promise<Response> {
  const [, locale = ''] = url.pathname.match(EVENT_PAGE) ?? [];
  const page = await env.ASSETS.fetch(new Request(new URL(`${locale}/e`, url)));
  const response = new Response(page.body, page);
  response.headers.set('cache-control', 'no-store');
  response.headers.set('x-robots-tag', 'noindex');
  response.headers.set('referrer-policy', 'no-referrer');
  return response;
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    // http では端末の暗号化が使えない。手元で動かすときだけは http のままにする
    if (url.protocol === 'http:' && url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
      url.protocol = 'https:';
      return Response.redirect(url.href, 308);
    }
    if (EVENT_PAGE.test(url.pathname)) return eventPage(env, url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (request.method === 'OPTIONS') return forApp(request, new Response(null, { status: 204 }));
    try {
      return forApp(request, await api(request, env, url.pathname.slice(5).split('/')));
    } catch (error) {
      if (error instanceof ApiError)
        return forApp(request, json({ code: error.code }, error.status));
      console.error(error);
      return forApp(request, json({ code: 'server' }, 500));
    }
  },
  async scheduled(_controller, env) {
    const old = Date.now() - YEAR;
    await env.DB.batch([
      env.DB.prepare(
        'DELETE FROM answers WHERE event_id IN (SELECT id FROM events WHERE updated_at < ?)',
      ).bind(old),
      env.DB.prepare('DELETE FROM events WHERE updated_at < ?').bind(old),
    ]);
  },
} satisfies ExportedHandler<Env>;
