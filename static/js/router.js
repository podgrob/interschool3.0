import { getState, setPage } from "./state/store.js";

let routeHandler = () => {};

export function pathFor(page) {
    const routes = getState().routes || {};
    return routes[page] || `/app/${page}`;
}

export function parsePage(pathname = window.location.pathname) {
    const matched = pathname.match(/\/app\/([^/]+)/);
    return matched?.[1] || "home";
}

export function initRouter(onChange) {
    routeHandler = onChange;

    window.addEventListener("popstate", () => {
        const page = parsePage(window.location.pathname);
        setPage(page);
        routeHandler(page, { force: true });
    });

    document.addEventListener("click", (event) => {
        const link = event.target.closest("[data-nav-link]");
        if (!link) {
            return;
        }
        event.preventDefault();
        navigate(link.dataset.page);
    });
}

export function navigate(page, { replace = false, force = false } = {}) {
    const path = pathFor(page);
    if (window.location.pathname !== path) {
        window.history[replace ? "replaceState" : "pushState"]({}, "", path);
    }
    setPage(page);
    return routeHandler(page, { force });
}
