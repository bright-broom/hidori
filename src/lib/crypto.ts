/*
 * 端末の中で暗号化する。鍵はリンクの # より後ろにだけ入り、サーバーには送られない。
 * 方式は AES-GCM（128ビット）。毎回ちがう12バイトの初期値を先頭に付ける。
 */
const encoder = new TextEncoder();
type Bytes = Uint8Array<ArrayBuffer>;

function encode(bytes: Uint8Array): string {
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}
function decode(text: string): Bytes {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
const random = (length: number): string => encode(crypto.getRandomValues(new Uint8Array(length)));
/** 日程・回答の番号 */
export const newId = () => random(9);
/** 暗号の鍵・書き換え用の鍵 */
export const newSecret = () => random(16);

const importKey = (secret: string) =>
  crypto.subtle.importKey('raw', decode(secret), 'AES-GCM', false, ['encrypt', 'decrypt']);

/** purpose には「どの日程の何か」を入れる。別の場所のデータと入れ替えられたら、読み出しに失敗する */
export async function seal(secret: string, purpose: string, value: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(purpose) },
    await importKey(secret),
    encoder.encode(JSON.stringify(value)),
  );
  const result = new Uint8Array(iv.length + sealed.byteLength);
  result.set(iv);
  result.set(new Uint8Array(sealed), iv.length);
  return encode(result);
}
export async function open(secret: string, purpose: string, text: string): Promise<unknown> {
  const bytes = decode(text);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: encoder.encode(purpose) },
    await importKey(secret),
    bytes.slice(12),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}

/** 幹事だけが読む内容の鍵。書き換え用の鍵から作るので、参加者のリンクでは読めない */
export async function adminSecret(token: string): Promise<string> {
  const base = await crypto.subtle.importKey('raw', decode(token), 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new Uint8Array(),
      info: encoder.encode('hidori organizer'),
    },
    base,
    128,
  );
  return encode(new Uint8Array(bits));
}
