import { isApp, publicOrigin } from './platform';
import { adminSecret, open, seal } from './crypto';
import { readAnswer, readPlan } from './domain/plan';
import { deadlineAt } from './domain/time';
import type { Answer, AnswerInput, Plan } from './domain/types';

/** 文は持たず、名前だけを返す。画面が利用者の言語で説明する */
export type ErrorCode =
  'offline' | 'closed' | 'conflict' | 'full' | 'tooMany' | 'forbidden' | 'notFound' | 'server';
const codes: readonly string[] = ['closed', 'conflict', 'full', 'tooMany', 'forbidden', 'notFound'];
class RequestError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}
export const errorCode = (error: unknown): ErrorCode =>
  error instanceof RequestError ? error.code : 'server';

/** 日程を開くのに要るもの。admin は幹事だけが持つ */
export type Access = {
  readonly id: string;
  readonly key: string;
  readonly admin?: string;
  readonly answer?: { readonly id: string; readonly token: string };
};
export type Schedule = {
  readonly plan: Plan;
  readonly answers: readonly Answer[];
  readonly rev: number;
  readonly closed: boolean;
  /** 回答を幹事だけに見せる。参加者には、サーバーが本人の回答だけを返す */
  readonly hidden: boolean;
  readonly admin: boolean;
  /** 書き換えるための鍵。端末の保存が消されていても、Cookie に残っていれば戻る */
  readonly keys: {
    readonly admin?: string;
    readonly own?: { readonly id: string; readonly token: string };
  };
  /** 外せない人の回答の番号。幹事だけに見える */
  readonly must: ReadonlySet<string>;
};

async function request<T>(
  method: string,
  path: string,
  token?: string,
  body?: unknown,
  own?: Access['answer'],
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${isApp() ? publicOrigin() : ''}/api/events/${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(token ? { 'x-token': token } : {}),
        ...(own ? { 'x-answer': `${own.id}.${own.token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      // ★を付けてすぐ画面を閉じても、保存を最後まで送る
      keepalive: path.endsWith('/private'),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new RequestError('offline');
  }
  const result = (await response.json().catch(() => ({}))) as T & { code?: string };
  if (response.ok) return result;
  throw new RequestError(codes.includes(result.code ?? '') ? (result.code as ErrorCode) : 'server');
}
const planPurpose = (id: string) => `event:${id}`;
const answerPurpose = (id: string, answer: string) => `answer:${id}:${answer}`;
const privatePurpose = (id: string) => `private:${id}`;

export async function createSchedule(
  access: { id: string; key: string; admin: string },
  plan: Plan,
  hidden: boolean,
): Promise<void> {
  await request('POST', access.id, access.admin, {
    data: await seal(access.key, planPurpose(access.id), plan),
    deadlineAt: deadlineAt(plan),
    hidden,
  });
}

type Loaded = {
  data: string;
  rev: number;
  closed: boolean;
  hidden?: boolean;
  admin?: string;
  own?: { id: string; token: string };
  private?: string | null;
  answers: { id: string; data: string }[];
};
export async function loadSchedule({
  id,
  key,
  admin: saved,
  answer: mine,
}: Access): Promise<Schedule> {
  const loaded = await request<Loaded>('GET', id, saved, undefined, mine);
  const { admin, own } = loaded;
  const plan = readPlan(await open(key, planPurpose(id), loaded.data));
  // 1件だけ壊れていても、ほかの回答は見せる
  const answers = await Promise.all(
    loaded.answers.map(async (answer) => {
      try {
        return readAnswer(answer.id, await open(key, answerPurpose(id, answer.id), answer.data));
      } catch {
        return null;
      }
    }),
  );
  let must: unknown = [];
  if (loaded.private && admin) {
    try {
      must = await open(await adminSecret(admin), privatePurpose(id), loaded.private);
    } catch {
      /* 読めないときは、外せない人なしとして扱う */
    }
  }
  return {
    plan,
    answers: answers.filter((answer) => answer !== null),
    rev: loaded.rev,
    closed: loaded.closed,
    hidden: !!loaded.hidden,
    admin: !!admin,
    keys: { admin, own },
    must: new Set(Array.isArray(must) ? must.filter((item) => typeof item === 'string') : []),
  };
}
export async function savePlan(
  { id, key, admin }: Access,
  plan: Plan,
  rev: number,
  hidden?: boolean,
): Promise<void> {
  await request('PUT', id, admin, {
    data: await seal(key, planPurpose(id), plan),
    rev,
    closed: !!plan.decided,
    deadlineAt: deadlineAt(plan),
    hidden,
  });
}
export async function saveMust({ id, admin = '' }: Access, must: Iterable<string>): Promise<void> {
  const data = await seal(await adminSecret(admin), privatePurpose(id), [...must]);
  await request('PUT', `${id}/private`, admin, { data });
}
export const deleteSchedule = ({ id, admin }: Access) => request('DELETE', id, admin);
/** token は、その回答をした人か幹事の鍵 */
export async function saveAnswer(
  { id, key }: Access,
  answer: string,
  token: string,
  input: AnswerInput,
): Promise<void> {
  await request('PUT', `${id}/answers/${answer}`, token, {
    data: await seal(key, answerPurpose(id, answer), input),
  });
}
export const deleteAnswer = ({ id, admin }: Access, answer: string) =>
  request('DELETE', `${id}/answers/${answer}`, admin);
