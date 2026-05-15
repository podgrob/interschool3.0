import { formatNumber, formatPercent, relativeTime } from "../utils/format.js";
import { icon } from "../utils/icons.js";

function purchaseCard(course) {
    return `
        <article class="course-card">
            <div class="course-cover" style="--cover-from:${course.cover.from}; --cover-to:${course.cover.to};">
                <span class="course-cover__emoji">${course.cover.emoji}</span>
                <div class="course-cover__meta">
                    <span class="course-pill">${course.category}</span>
                    <span class="course-pill">${course.durationLabel}</span>
                </div>
            </div>
            <div class="course-body">
                <h3>${course.title}</h3>
                <p>${course.summary}</p>
                <div class="progress-row">
                    <strong>${formatPercent(course.progress)}</strong>
                    <span>${course.totalLessons} lessons</span>
                </div>
                <div class="progress-bar"><span style="width:${course.progress}%"></span></div>
            </div>
        </article>
    `;
}

export function render(container, data) {
    const user = data.user;

    container.innerHTML = `
        <section class="page-stack">
            <article class="profile-hero">
                <div class="profile-hero__copy">
                    <div class="profile-headline">
                        <div class="profile-avatar" style="--avatar-from:${user.avatar.from}; --avatar-to:${user.avatar.to};">
                            ${user.avatar.initials}
                        </div>
                        <div>
                            <span class="section-tag">${user.roleLabel}</span>
                            <h2>${user.name}</h2>
                            <p class="section-copy">${user.headline} • ${user.city}</p>
                        </div>
                    </div>
                    <p class="section-copy">${user.bio}</p>
                    <div class="member-kpi">
                        <span>${user.levelLabel}</span>
                        <span>${formatNumber(user.xp)} XP</span>
                        <span>${user.streak} day streak</span>
                    </div>
                </div>

                <div class="profile-stat-grid">
                    <article class="profile-stat">
                        <span class="section-tag">XP</span>
                        <strong>${formatNumber(user.xp)}</strong>
                    </article>
                    <article class="profile-stat">
                        <span class="section-tag">Streak</span>
                        <strong>${user.streak} days</strong>
                    </article>
                    <article class="profile-stat">
                        <span class="section-tag">Courses</span>
                        <strong>${data.purchases.length}</strong>
                    </article>
                    <article class="profile-stat">
                        <span class="section-tag">Joined</span>
                        <strong>${relativeTime(user.joinedAt)}</strong>
                    </article>
                </div>
            </article>

            <div class="profile-grid">
                <section class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Purchased courses</span>
                            <h3>Ваш learning stack</h3>
                        </div>
                    </div>
                    <div class="course-grid">
                        ${data.purchases.length ? data.purchases.map(purchaseCard).join("") : `
                            <article class="empty-card">
                                <h3>Покупок пока нет</h3>
                                <p>Выберите курс из каталога и соберите свой первый маршрут.</p>
                            </article>
                        `}
                    </div>
                </section>

                <aside class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Achievements</span>
                            <h3>Награды и события</h3>
                        </div>
                    </div>
                    <div class="achievement-grid">
                        ${data.achievements
                            .map(
                                (reward) => `
                                    <article class="wallet-card">
                                        <span class="wallet-pill">${reward.rewardType}</span>
                                        <h3>${reward.title}</h3>
                                        <p>${reward.description}</p>
                                        <div class="member-kpi">
                                            <span>${reward.valueLabel}</span>
                                            <span>${reward.status}</span>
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
                        <span class="section-tag">Activity history</span>
                        <h3>Что происходило с профилем</h3>
                    </div>
                </div>
                <div class="timeline-list">
                    ${data.history
                        .map(
                            (item) => `
                                <article class="timeline-item">
                                    <div>
                                        <strong>${item.title}</strong>
                                        <p>${item.description}</p>
                                    </div>
                                    <span class="text-soft">${relativeTime(item.createdAt)}</span>
                                </article>
                            `
                        )
                        .join("")}
                </div>
            </section>
        </section>
    `;
}
