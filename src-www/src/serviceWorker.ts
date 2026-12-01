/** Removes a service worker that an older version of this page may have registered */
export function unregister(): void {
    if ('serviceWorker' in navigator) {
        void navigator.serviceWorker.ready.then(registration => registration.unregister());
    }
}
