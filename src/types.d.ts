import type { Server as HttpServer } from 'node:http';
import type { Server as HttpsServer } from 'node:https';
import type { PublicRoute } from './lib/publicRoutes';

export type Server = HttpServer | HttpsServer;

export interface LocalLinkEntry {
    id?: `system.adapter.${string}.${number}`;
    instance?: number;
    /** As it could be reached from the cloud */
    link: string;
    name?: ioBroker.StringOrTranslated;
    pro: boolean;
    /** Path under which the entry works in the free (.net) cloud too - `common.localLinks[x].cloud` */
    cloud?: string;
    color?: string;
    img?: string;
    order?: number;
}

export interface LocalMultipleLinkEntry extends LocalLinkEntry {
    /** As it could be reached from the local network */
    localLink: string | { [instance: string]: string };
}

declare class ExtAPI {
    public waitForReadyTime?: number;

    constructor(
        webServer: Server,
        settings: {
            secure: boolean;
            port: number | string;
            defaultUser?: string;
            auth?: boolean;
            language?: ioBroker.Languages;
        },
        adapter: ioBroker.Adapter,
        config: ioBroker.InstanceObject,
        app?: Express,
        io?: SocketIO,
    );

    welcomePage?(): LocalMultipleLinkEntry;
    fileChange?(id: string, fileName: string, size: number | null): void;
    stateChange?(id: string, state: ioBroker.State | null | undefined): void;
    objectChange?(id: string, state: ioBroker.Object | null | undefined): void;
    /** Give to the extension up to 5 seconds to be loaded */
    waitForReady?(onReady: () => void): void;
    /**
     * Paths below `/<adapter name>` that the extension answers itself, without the authentication of web -
     * for clients with credentials of their own, like an MCP client with a static token. Called once, right
     * after the constructor. See `lib/publicRoutes.ts` and WEB-EXTENSIONS-HOWTO.md.
     */
    publicRoutes?(): PublicRoute[];
    /**
     * When the settings of the instance change, web stops this object and starts a new one instead of
     * restarting itself. Set it only if `unload()` gives back everything the extension took from web besides
     * its routes: subscriptions, timers, listeners, processes. Can also be a static property of the class.
     * See WEB-EXTENSIONS-HOWTO.md.
     */
    supportsHotReload?: boolean;
    unload?(): Promise<void>;
}

export interface WhiteListSettings {
    /** Like "admin" or "user". No "system.user." prefix */
    user: string;
    object: {
        read: boolean;
        list: boolean;
        write: boolean;
        delete: boolean;
    };
    state: {
        read: boolean;
        list: boolean;
        write: boolean;
        create: boolean;
        delete: boolean;
    };
    file: {
        read: boolean;
        list: boolean;
        write: boolean;
        create: boolean;
        delete: boolean;
    };
}

export interface WebAdapterConfig {
    accessControlEnabled: boolean;
    accessControlAllowOrigin: string;
    accessControlAllowMethods: string;
    accessControlAllowHeaders: string;
    accessControlAllowCredentials: boolean;
    accessControlExposeHeaders: string;
    accessControlMaxAge: number;

    /**
     * Answer ACME HTTP-01 challenges published by the acme adapter under
     * `/.well-known/acme-challenge/`, so the acme adapter does not have to stop this instance to
     * get at port 80. Enabled by default; switch it off to keep that path entirely to the app.
     */
    acmeChallenge: boolean;
    addUserName: boolean;
    auth: boolean;
    basicAuth: boolean;
    bind: string;
    cache: boolean;
    certChained: string;
    certPrivate: string;
    certPublic: string;
    defaultRedirect: string;
    defaultUser: string; // without 'system.user.'
    disableExtensions: boolean;
    disableFilesObjects: boolean;
    disableStates: boolean;
    disableObjects: boolean;
    doNotCheckPublicIP: boolean;
    /**
     * Speak HTTP/2, with HTTP/1.1 as fallback for clients that do not offer it. Has an effect only with
     * {@link secure}: browsers use HTTP/2 over TLS only. Enabled by default; switch it off to stay with HTTP/1.1.
     */
    http2: boolean;
    language: ioBroker.Languages;
    loadingBackgroundColor: string;
    loadingBackgroundImage: boolean;
    loadingHideLogo: boolean;
    loginBackgroundColor: string;
    loginBackgroundImage: boolean;
    loginOauth2: boolean;
    ssoActive: boolean;
    oidcIssuer: string;
    oidcClientId: string;
    oidcClientSecret: string;
    oidcScope: string;
    /**
     * Offer the browser-based OAuth2 authorization code flow with PKCE, so third-party clients
     * (e.g. MCP clients, or web extensions serving them) can be authorized without ever seeing the
     * user's ioBroker password. Requires {@link auth}.
     */
    oauth: boolean;
    /**
     * Externally reachable base URL of this server without a trailing slash, e.g.
     * `https://iobroker.example.com`. Required behind a reverse proxy: the URLs published for OAuth
     * discovery must be the ones the client can actually reach.
     */
    publicUrl: string;
    /** Let clients register themselves via RFC 7591 (default: true). */
    oauthDynamicRegistration: boolean;
    /**
     * Send the session cookie with `SameSite=None; Secure`, so a page of this server keeps its session
     * when another site embeds it in an iframe. Browsers take `SameSite=None` only on a secure
     * connection, so this needs {@link secure} or a {@link publicUrl} of an https reverse proxy -
     * without one the setting is ignored. It also gives up the protection `SameSite` provides against
     * requests of foreign pages, which is why it is off by default.
     */
    cookieSameSiteNone: boolean;
    port: number | string;
    rootPath: string;
    secure: boolean;
    showFolderIndex: boolean;
    /**
     * `'none'`: no socket; `''`: the integrated socket (pure web sockets). The socket of another instance
     * (`system.adapter.ws.N`, `system.adapter.socketio.N`) and socket.io are no longer supported: such a value of
     * an older version counts as `''`.
     */
    socketio: '' | 'none' | `system.adapter.${string}.${number}`;
    showAdminInstances: boolean;
    startDisabledExtensions: boolean;
    staticAssetCacheMaxAge: number | string;
    ttl: number | string;
    userListEnabled: boolean;
    userListSettings: {
        users: `system.user.${string}`[];
        accessAsUser: `system.user.${string}`;
        groups: `system.group.${string}`[];
    };
    whiteListEnabled: boolean;
    whiteListSettings?: Record<string, WhiteListSettings>;
    /** Addresses of the reverse proxies whose `X-Forwarded-For` the white list believes, separated by comma */
    trustedProxies?: string;
}
