import { renderSidebar } from "./components/sidebar.js";
import { renderTopbar } from "./components/topbar.js";
import { navigate, initRouter, parsePage } from "./router.js";
import { api } from "./services/api.js";
import {
    cachePageData,
    getCachedPageData,
    getState,
    invalidatePages,
    setPage,
    setSidebarCollapsed,
    setState,
    setUser,
    subscribe,
} from "./state/store.js";
import { initModal, openModal, closeModal } from "./ui/modal.js";
import { initToast, showToast } from "./ui/toast.js";
import * as homePage from "./pages/home.js";
import * as coursesPage from "./pages/courses.js";
import * as communityPage from "./pages/community.js";
import * as analyticsPage from "./pages/analytics.js";
import * as promotionsPage from "./pages/promotions.js";
import * as profilePage from "./pages/profile.js";
import * as settingsPage from "./pages/settings.js";

const registry = {
    home: { cache: true, load: () => api.getHome(), render: homePage.render },
    courses: { cache: false, load: () => coursesPage.loadData(api), render: coursesPage.render },
    community: { cache: false, load: () => api.getPosts(), render: communityPage.render },
    analytics: { cache: true, load: () => api.getAnalytics(), render: analyticsPage.render },
    promotions: { cache: true, load: () => api.getCampaigns(), render: promotionsPage.render },
    profile: { cache: true, load: () => api.getProfile(), render: profilePage.render },
    settings: { cache: false, load: () => api.getProfile(), render: settingsPage.render },
};

const sidebarRoot = document.getElementById("appSidebar");
const topbarRoot = document.getElementById("appTopbar");
const mainRoot = document.getElementById("appMain");
const modalRoot = document.getElementById("modalRoot");
const toastRoot = document.getElementById("toastRoot");

let pageCleanup = null;

document.addEventListener("DOMContentLoaded", async () => {
    initModal(modalRoot);
    initToast(toastRoot);
    applyAccent();
    subscribe(() => {
        applyAccent();
        renderChrome();
    });

    renderChrome();
    bindGlobalActions();
    initRouter(handleRouteChange);

    const initialPage = parsePage(window.location.pathname);
    setPage(initialPage);
    await handleRouteChange(initialPage, { force: true });
});

function applyAccent() {
    const accent = getState().user?.preferences?.accent || "ocean";
    document.documentElement.dataset.accent = accent;
    document.body.classList.toggle("sidebar-collapsed", Boolean(getState().sidebarCollapsed));
}

function renderChrome() {
    const state = getState();
    renderSidebar(sidebarRoot, state, {
        onToggleSidebar() {
            setSidebarCollapsed(!getState().sidebarCollapsed);
        },
    });
    renderTopbar(topbarRoot, state, {
        onToggleSidebar() {
            setSidebarCollapsed(!getState().sidebarCollapsed);
        },
    });
}

function bindGlobalActions() {
    document.addEventListener("click", async (event) => {
        const navTarget = event.target.closest("[data-nav-target]");
        if (navTarget) {
            event.preventDefault();
            await navigate(navTarget.dataset.navTarget);
            return;
        }

        const commandTarget = event.target.closest("[data-command]");
        if (!commandTarget) {
            return;
        }

        const command = commandTarget.dataset.command;
        if (command === "logout") {
            await logout();
            return;
        }
        if (command === "refresh-page") {
            await handleRouteChange(getState().page, { force: true });
        }
    });
}

async function logout() {
    try {
        await api.logout();
        window.location.href = "/login";
    } catch (error) {
        showToast({ title: "Не удалось выйти", message: error.message, tone: "error" });
    }
}

async function handleRouteChange(page, { force = false } = {}) {
    const definition = registry[page] || registry.home;
    setState({ loading: true });
    renderLoadingSkeleton();

    try {
        let payload = definition.cache && !force ? getCachedPageData(page) : null;
        if (!payload) {
            payload = await definition.load();
            if (definition.cache) {
                cachePageData(page, payload);
            }
        }

        if (typeof pageCleanup === "function") {
            pageCleanup();
            pageCleanup = null;
        }

        const context = {
            api,
            navigate,
            showToast,
            openModal,
            closeModal,
            getState,
            setUser(nextUser) {
                setUser(nextUser);
            },
            invalidate(pages = []) {
                invalidatePages(pages);
            },
            async reloadPage(options = {}) {
                await handleRouteChange(getState().page, { force: true, ...options });
            },
        };

        pageCleanup = definition.render(mainRoot, payload.data, context) || null;
    } catch (error) {
        mainRoot.innerHTML = `
            <section class="error-card">
                <span class="section-tag">Request failed</span>
                <h3>Не удалось загрузить страницу</h3>
                <p class="section-copy">${error.message}</p>
            </section>
        `;
        showToast({ title: "Ошибка загрузки", message: error.message, tone: "error" });
    } finally {
        setState({ loading: false });
    }
}

function renderLoadingSkeleton() {
    mainRoot.innerHTML = `
        <section class="page-skeleton">
            <div class="skeleton-line skeleton-line--lg"></div>
            <div class="skeleton-grid">
                <article class="skeleton-card"></article>
                <article class="skeleton-card"></article>
                <article class="skeleton-card"></article>
            </div>
        </section>
    `;
}
