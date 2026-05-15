import { icon } from "../utils/icons.js";

const meta = {
    home: {
        eyebrow: "Overview",
        title: "Главная",
        description: "Аккуратный обзор прогресса, ритма и ближайших точек роста.",
        actions: [
            { label: "Каталог", target: "courses", iconName: "arrowRight" },
            { label: "Community", target: "community", iconName: "community" },
        ],
    },
    courses: {
        eyebrow: "Catalog",
        title: "Курсы",
        description: "Живой каталог треков с фильтрами, скидками и прогрессом.",
        actions: [{ label: "Акции", target: "promotions", iconName: "promotions" }],
    },
    community: {
        eyebrow: "Network",
        title: "Сообщество",
        description: "Лента школы, опросы и живые точки взаимодействия внутри платформы.",
        actions: [{ label: "Профиль", target: "profile", iconName: "profile" }],
    },
    analytics: {
        eyebrow: "Signals",
        title: "Аналитика",
        description: "Revenue, engagement и прогресс в чистом light-интерфейсе.",
        actions: [{ label: "Обновить", command: "refresh-page", iconName: "refresh" }],
    },
    promotions: {
        eyebrow: "Gamification",
        title: "Акции и награды",
        description: "Кампании, промокоды, rewards и raffle wheel без ощущения перегруза.",
        actions: [{ label: "Курсы", target: "courses", iconName: "courses" }],
    },
    profile: {
        eyebrow: "Identity",
        title: "Профиль",
        description: "XP, достижения, купленные курсы и история активности в одном месте.",
        actions: [{ label: "Настройки", target: "settings", iconName: "settings" }],
    },
    settings: {
        eyebrow: "Control",
        title: "Настройки",
        description: "Гибко управляйте уведомлениями, акцентом и ритмом работы.",
        actions: [{ label: "Профиль", target: "profile", iconName: "profile" }],
    },
};

export function renderTopbar(root, state, { onToggleSidebar }) {
    const pageMeta = meta[state.page] || meta.home;
    root.innerHTML = `
        <div class="topbar-copy">
            <span class="section-tag">${pageMeta.eyebrow}</span>
            <h1>${pageMeta.title}</h1>
            <p>${pageMeta.description}</p>
        </div>

        <div class="topbar-actions">
            <button class="icon-button" type="button" data-sidebar-toggle aria-label="Открыть меню">
                ${icon("menu")}
            </button>
            ${pageMeta.actions
                .map((action) =>
                    action.command
                        ? `
                            <button class="topbar-action" type="button" data-command="${action.command}">
                                ${icon(action.iconName)} ${action.label}
                            </button>
                        `
                        : `
                            <button class="topbar-action" type="button" data-nav-target="${action.target}">
                                ${icon(action.iconName)} ${action.label}
                            </button>
                        `
                )
                .join("")}
            <button class="topbar-user" type="button" data-nav-target="profile">
                <span class="avatar-badge" style="--avatar-from:${state.user.avatar.from}; --avatar-to:${state.user.avatar.to};">
                    ${state.user.avatar.initials}
                </span>
                <span>${state.user.name}</span>
            </button>
            <button class="topbar-action" type="button" data-command="logout">
                ${icon("logout")} Выйти
            </button>
        </div>
    `;

    root.querySelector("[data-sidebar-toggle]")?.addEventListener("click", onToggleSidebar);
}
