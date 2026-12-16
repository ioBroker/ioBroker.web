/**
 * What web reports to the system health of admin (message `getHealth`, `common.supportedMessages.health`): the web
 * extensions that do not work. A finding is a condition, not an event: it is reported as long as it is true, and
 * admin drops it when it is no longer reported.
 */
type Languages = 'en' | 'de' | 'ru' | 'pt' | 'nl' | 'fr' | 'it' | 'es' | 'pl' | 'uk' | 'zh-cn';
type Texts = Record<Languages, string>;
/** One finding, as admin wants it */
export interface HealthFinding {
    check: string;
    severity: 'error' | 'warning' | 'info';
    lens?: 'running' | 'config' | 'devices' | 'security' | 'recovery' | 'tidy';
    subject?: string;
    title: Texts;
    message: Texts;
    link?: string;
}
/** A web extension that does not work */
export interface ExtensionFailure {
    /** The extension instance, e.g. `cameras.0` */
    instance: string;
    /** Why it could not be started; without it, it was started but did not report that it is ready */
    error?: string;
}
/**
 * The findings of web now: one per web extension that does not work
 *
 * @param failures the web extensions that do not work
 */
export declare function healthFindings(failures: ExtensionFailure[]): HealthFinding[];
export {};
