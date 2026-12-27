import type { IncomingMessage } from 'node:http';
/**
 * Split the setting with the trusted proxies
 *
 * @param setting IP addresses, separated by comma, semicolon or space
 */
export declare function parseTrustedProxies(setting: string | undefined): string[];
/**
 * Address of the client of a request, or an empty string if nobody trustworthy says which one it is.
 *
 * `X-Forwarded-For` is written by whoever sends the request, so only a proxy named in the settings is believed. A
 * request of another one that carries the header gets no address at all, and not that of the sender: behind a proxy
 * that the settings do not name, every visitor would have the address of the proxy and maybe the rights of its row in
 * the white list.
 *
 * @param req the request
 * @param trustedProxies addresses of the proxies whose `X-Forwarded-For` is believed
 */
export declare function getClientAddress(req: Pick<IncomingMessage, 'headers' | 'socket'>, trustedProxies: string[]): string;
