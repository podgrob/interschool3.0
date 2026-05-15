import { formatCurrency, formatNumber, formatPercent, relativeTime } from "../utils/format.js";
import { icon } from "../utils/icons.js";

function renderCourseCard(course) {
    return `
        <article class="course-card">
            <div class="course-cover" style="--cover-from:${course.cover.from}; --cover-to:${course.cover.to};">
                <span class="course-cover__emoji">${course.cover.emoji}</span>
                <div class="course-cover__meta">
                    <span class="course-pill">${course.category}</span>
                    <span class="course-pill">${course.level}</span>
                </div>
            </div>
            <div class="course-body">
                <h3>${course.title}</h3>
                <p>${course.summary}</p>
                <div class="course-meta">
                    <span>${course.teacher}</span>
                    <span>${course.durationLabel}</span>
                    <span>${course.totalLessons} уроков</span>
                </div>
                <div class="progress-row">
                    <strong>${course.isEnrolled ? formatPercent(course.progress) : formatCurrency(course.finalPrice)}</strong>
                    <span>${course.isEnrolled ? "пройдено" : `скидка ${course.discountPercent}%`}</span>
                </div>
                <div class="progress-bar"><span style="width:${course.isEnrolled ? course.progress : Math.min(course.discountPercent * 6, 100)}%"></span></div>
            </div>
        </article>
    `;
}

export function render(container, data) {
    container.innerHTML = `
        <section class="page-stack">
            <article class="hero-banner">
                <div class="hero-banner__copy">
                    <span class="section-tag">${data.hero.eyebrow}</span>
                    <h2>${data.hero.title}</h2>
                    <p class="section-copy">${data.hero.subtitle}</p>
                    <div class="action-row">
                        ${data.quickActions
                            .map(
                                (action) => `
                                    <button class="secondary-button" type="button" data-nav-target="${action.target}">
                                        ${icon("arrowRight")} ${action.label}
                                    </button>
                                `
                            )
                            .join("")}
                    </div>
                </div>

                <div class="hero-kpis">
                    ${data.stats
                        .map(
                            (item) => `
                                <article class="metric-card">
                                    <div class="metric-card__label">
                                        <span>${item.label}</span>
                                        ${icon("spark")}
                                    </div>
                                    <strong>${
                                        typeof item.value === "number"
                                            ? item.label === "Revenue"
                                                ? formatCurrency(item.value)
                                                : formatNumber(item.value)
                                            : item.value
                                    }</strong>
                                    <div class="metric-card__hint">${item.hint}</div>
                                </article>
                            `
                        )
                        .join("")}
                </div>
            </article>

            <div class="dashboard-grid">
                <section class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Continue learning</span>
                            <h3>Текущий поток</h3>
                        </div>
                    </div>
                    <div class="mini-course-grid">
                        ${data.continueLearning.length ? data.continueLearning.map(renderCourseCard).join("") : `
                            <article class="empty-card">
                                <h3>Пока нет активных курсов</h3>
                                <p>Откройте каталог и соберите свой первый learning stack.</p>
                            </article>
                        `}
                    </div>
                </section>

                <aside class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Quick actions</span>
                            <h3>Быстрые шаги</h3>
                        </div>
                    </div>
                    <div class="quick-action-grid">
                        ${data.quickActions
                            .map(
                                (action) => `
                                    <button class="quick-card" type="button" data-nav-target="${action.target}">
                                        <span class="section-tag">${action.label}</span>
                                        <strong>${action.label}</strong>
                                        <p>Мягкий переход без перегрузки интерфейса.</p>
                                    </button>
                                `
                            )
                            .join("")}
                    </div>
                </aside>
            </div>

            <div class="dashboard-grid">
                <section class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Recommended</span>
                            <h3>Что открыть следующим</h3>
                        </div>
                        <button class="ghost-button" type="button" data-nav-target="courses">Весь каталог</button>
                    </div>
                    <div class="recommendation-grid">
                        ${data.recommendations.map(renderCourseCard).join("")}
                    </div>
                </section>

                <aside class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Leaderboard</span>
                            <h3>Лидеры недели</h3>
                        </div>
                    </div>
                    <div class="leaderboard-list">
                        ${data.leaderboard
                            .map(
                                (user, index) => `
                                    <article class="leaderboard-item">
                                        <div class="member-row">
                                            <div class="leaderboard-rank">#${index + 1}</div>
                                            <div>
                                                <strong>${user.name}</strong>
                                                <span class="text-soft">${user.headline}</span>
                                            </div>
                                        </div>
                                        <div class="member-kpi">
                                            <span>${formatNumber(user.xp)} XP</span>
                                            <span>${user.streak} day streak</span>
                                        </div>
                                    </article>
                                `
                            )
                            .join("")}
                    </div>
                </aside>
            </div>

            <section class="content-card">
                <div class="section-head">
                    <div>
                        <span class="section-tag">Recent activity</span>
                        <h3>Последние сигналы платформы</h3>
                    </div>
                </div>
                <div class="timeline-list">
                    ${data.recentActivity
                        .map(
                            (item) => `
                                <article class="timeline-item">
                                    <div>
                                        <strong>${item.title}</strong>
                                        <p>${item.description}</p>
                                    </div>
                                    <div class="text-soft">${item.meta} • ${relativeTime(item.createdAt)}</div>
                                </article>
                            `
                        )
                        .join("")}
                </div>
            </section>
        </section>
    `;
}
