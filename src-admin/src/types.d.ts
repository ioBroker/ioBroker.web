export interface LocalLinkEntry {
    id?: `system.adapter.${string}.${number}`;
    instance?: number;
    localLink: string;
    name?: ioBroker.StringOrTranslated;
    pro: boolean;
    color?: string;
    img?: string;
    order?: number;
}

export interface LocalMultipleLinkEntry extends LocalLinkEntry {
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
    /** Speak HTTP/2 with HTTP/1.1 fallback if `secure` is set. Enabled by default */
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
    /** Offer the browser-based OAuth2 authorization code flow with PKCE for third-party clients */
    oauth: boolean;
    /** Externally reachable base URL, required behind a reverse proxy */
    publicUrl: string;
    /** Let clients register themselves via RFC 7591 */
    oauthDynamicRegistration: boolean;
    /** Send the session cookie with `SameSite=None; Secure`, so other sites may embed this server in an iframe */
    cookieSameSiteNone: boolean;
    port: number | string;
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
    rootPath: string;
}
