const bootstrap = window.__INTER_SCHOOL__ || {};
const cachedPreference = window.localStorage.getItem("inter-school-sidebar");
const sidebarPreference =
    cachedPreference === null
        ? Boolean(bootstrap.user?.preferences?.sidebarCollapsed)
        : cachedPreference === "true";

const state = {
    page: bootstrap.page || "home",
    user: bootstrap.user || null,
    routes: bootstrap.routes || {},
    sidebarCollapsed: sidebarPreference,
    loading: false,
    pageCache: new Map(),
};

const listeners = new Set();

function notify() {
    listeners.forEach((listener) => listener(state));
}

export function getState() {
    return state;
}

export function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function setState(patch) {
    Object.assign(state, patch);
    notify();
}

export function setPage(page) {
    state.page = page;
    notify();
}

export function setUser(user) {
    state.user = user;
    if (user?.preferences) {
        state.sidebarCollapsed = Boolean(user.preferences.sidebarCollapsed);
        window.localStorage.setItem("inter-school-sidebar", String(state.sidebarCollapsed));
    }
    notify();
}

export function setSidebarCollapsed(value) {
    state.sidebarCollapsed = Boolean(value);
    window.localStorage.setItem("inter-school-sidebar", String(state.sidebarCollapsed));
    if (state.user?.preferences) {
        state.user = {
            ...state.user,
            preferences: {
                ...state.user.preferences,
                sidebarCollapsed: state.sidebarCollapsed,
            },
        };
    }
    notify();
}

export function cachePageData(page, data) {
    state.pageCache.set(page, data);
}

export function getCachedPageData(page) {
    return state.pageCache.get(page);
}

export function invalidatePages(pages = []) {
    pages.forEach((page) => state.pageCache.delete(page));
}
