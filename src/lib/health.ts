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

/** The error is cut here: the message must stay readable */
const MAX_ERROR = 200;

const TEXTS: Record<string, Texts> = {
    extensionFailedTitle: {
        en: 'Web extensions that do not work',
        de: 'Web-Erweiterungen, die nicht funktionieren',
        ru: 'Веб-расширения, которые не работают',
        pt: 'Extensões web que não funcionam',
        nl: 'Webextensies die niet werken',
        fr: 'Extensions web qui ne fonctionnent pas',
        it: 'Estensioni web che non funzionano',
        es: 'Extensiones web que no funcionan',
        pl: 'Rozszerzenia web, które nie działają',
        uk: 'Веброзширення, які не працюють',
        'zh-cn': '无法工作的 Web 扩展',
    },
    extensionFailed: {
        en: 'The web extension %s could not be started: %e',
        de: 'Die Web-Erweiterung %s konnte nicht gestartet werden: %e',
        ru: 'Не удалось запустить веб-расширение %s: %e',
        pt: 'Não foi possível iniciar a extensão web %s: %e',
        nl: 'De webextensie %s kon niet worden gestart: %e',
        fr: "L'extension web %s n'a pas pu être démarrée : %e",
        it: "Impossibile avviare l'estensione web %s: %e",
        es: 'No se pudo iniciar la extensión web %s: %e',
        pl: 'Nie udało się uruchomić rozszerzenia web %s: %e',
        uk: 'Не вдалося запустити веброзширення %s: %e',
        'zh-cn': '无法启动 Web 扩展 %s：%e',
    },
    extensionNotReady: {
        en: 'The web extension %s was started, but did not report that it is ready',
        de: 'Die Web-Erweiterung %s wurde gestartet, hat aber nicht gemeldet, dass sie bereit ist',
        ru: 'Веб-расширение %s запущено, но не сообщило о готовности',
        pt: 'A extensão web %s foi iniciada, mas não informou que está pronta',
        nl: 'De webextensie %s is gestart, maar heeft niet gemeld dat ze gereed is',
        fr: "L'extension web %s a été démarrée, mais n'a pas signalé qu'elle était prête",
        it: "L'estensione web %s è stata avviata, ma non ha segnalato di essere pronta",
        es: 'La extensión web %s se inició, pero no informó de que está lista',
        pl: 'Rozszerzenie web %s zostało uruchomione, ale nie zgłosiło gotowości',
        uk: 'Веброзширення %s запущено, але воно не повідомило про готовність',
        'zh-cn': 'Web 扩展 %s 已启动，但未报告已就绪',
    },
};

/**
 * A text in all languages with the extension and the error put in
 *
 * @param texts the text with `%s` for the extension and `%e` for the error
 * @param instance the extension instance
 * @param error the error
 */
function fill(texts: Texts, instance: string, error = ''): Texts {
    const result = {} as Texts;
    for (const [lang, text] of Object.entries(texts) as [Languages, string][]) {
        // as functions: `$` in an error must not be read as a pattern of replace()
        result[lang] = text.replace('%s', () => instance).replace('%e', () => error);
    }
    return result;
}

/**
 * The findings of web now: one per web extension that does not work
 *
 * @param failures the web extensions that do not work
 */
export function healthFindings(failures: ExtensionFailure[]): HealthFinding[] {
    return failures.map(failure => {
        const error = (failure.error || '').trim();
        return {
            check: 'extensionFailed',
            // an extension that did not say it is ready may still answer
            severity: error ? 'error' : 'warning',
            lens: 'running',
            subject: failure.instance,
            title: TEXTS.extensionFailedTitle,
            message: error
                ? fill(
                      TEXTS.extensionFailed,
                      failure.instance,
                      error.length > MAX_ERROR ? `${error.slice(0, MAX_ERROR - 1)}…` : error,
                  )
                : fill(TEXTS.extensionNotReady, failure.instance),
            // the settings of the extension
            link: `#tab-instances/config/system.adapter.${failure.instance}`,
        };
    });
}
