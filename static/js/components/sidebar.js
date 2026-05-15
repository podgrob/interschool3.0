import { pathFor } from "../router.js";
import { icon } from "../utils/icons.js";

const navItems = [
    { page: "home", label: "Главная", iconName: "home" },
    { page: "courses", label: "Курсы", iconName: "courses" },
    { page: "community", label: "Сообщество", iconName: "community" },
    { page: "analytics", label: "Аналитика", iconName: "analytics" },
    { page: "promotions", label: "Акции", iconName: "promotions" },
    { page: "profile", label: "Профиль", iconName: "profile" },
    { page: "settings", label: "Настройки", iconName: "settings" },
];

export function renderSidebar(root, state, { onToggleSidebar }) {
    const user = state.user;
    root.innerHTML = `
        <div class="sidebar-brand">
            <div class="brand-lockup">
                <div class="brand-badge">${icon("spark")}</div>
                <div class="brand-text">
                    <strong>Inter School</strong>
                    <span>mini social-edtech</span>
                </div>
            </div>
            <button class="icon-button sidebar-toggle" type="button" data-sidebar-toggle aria-label="Свернуть меню">
                ${icon("menu")}
            </button>
        </div>

        <article class="sidebar-profile">
            <div class="avatar-badge" style="--avatar-from:${user.avatar.from}; --avatar-to:${user.avatar.to};">
                ${user.avatar.initials}
            </div>
            <div class="sidebar-profile__copy">
                <strong>${user.name}</strong>
                <span>${user.roleLabel}</span>
            </div>
        </article>

        <nav class="sidebar-nav" aria-label="Основная навигация">
            ${navItems
                .map(
                    (item) => `
                        <a
                            class="sidebar-link ${state.page === item.page ? "is-active" : ""}"
                            href="${pathFor(item.page)}"
                            data-nav-link
                            data-page="${item.page}"
                        >
                            <span class="sidebar-link__icon">${icon(item.iconName)}</span>
                            <span class="sidebar-text">${item.label}</span>
                        </a>
                    `
                )
                .join("")}
        </nav>

        <section class="sidebar-cta">
            <span class="section-tag">Product mode</span>
            <strong>${user.role === "teacher" ? "Управляйте потоком" : "Держите учебный ритм"}</strong>
            <p>${
                user.role === "teacher"
                    ? "Смотрите метрики, акции и активность школы в одном мягком интерфейсе."
                    : "Переходите между курсами, лентой, бонусами и аналитикой без перегруза."
            }</p>
        </section>
    `;

    root.querySelector("[data-sidebar-toggle]")?.addEventListener("click", onToggleSidebar);
}
