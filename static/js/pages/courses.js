import { formatCurrency, formatPercent, relativeTime } from "../utils/format.js";
import { escapeHtml, formatNumber } from "../utils/format.js";
import { icon } from "../utils/icons.js";

let filters = {
    search: "",
    category: "all",
    status: "all",
};
let searchTimer;

export function loadData(api) {
    return api.getCourses(filters);
}

function courseCard(course) {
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
                    <span>${course.enrolledCount}/${course.capacity}</span>
                </div>
                <div class="price-row">
                    <div>
                        <strong>${course.isEnrolled ? "Уже в кабинете" : formatCurrency(course.finalPrice)}</strong>
                        ${course.discountPercent > 0 && !course.isEnrolled ? `<del>${formatCurrency(course.price)}</del>` : ""}
                    </div>
                    <span class="text-soft">${course.rating.toFixed(1)} rating</span>
                </div>
                <div class="progress-row">
                    <strong>${course.isEnrolled ? formatPercent(course.progress) : `-${course.discountPercent}%`}</strong>
                    <span>${course.isEnrolled ? "progress" : course.campaign?.badge || "premium track"}</span>
                </div>
                <div class="progress-bar"><span style="width:${course.isEnrolled ? course.progress : Math.min(course.discountPercent * 6, 100)}%"></span></div>
                <button class="secondary-button course-action" type="button" data-preview-course="${course.slug}">
                    ${icon(course.isEnrolled ? "play" : "arrowRight")} ${course.isEnrolled ? "Продолжить" : "Открыть курс"}
                </button>
            </div>
        </article>
    `;
}

function renderSpotlight(course) {
    if (!course) {
        return `
            <article class="empty-card">
                <h3>Ничего не найдено</h3>
                <p>Попробуйте изменить фильтры или сбросить поиск.</p>
            </article>
        `;
    }
    return `
        <article class="wallet-card">
            <span class="section-tag">Spotlight</span>
            <h3>${course.title}</h3>
            <p>${course.description}</p>
            <div class="timeline-list">
                ${course.previewLessons
                    .map(
                        (lesson) => `
                            <article class="timeline-item">
                                <strong>${lesson}</strong>
                                <span class="text-soft">Preview lesson</span>
                            </article>
                        `
                    )
                    .join("")}
            </div>
            <div class="member-kpi">
                <span>${course.totalLessons} уроков</span>
                <span>${formatNumber(course.enrolledCount)} students</span>
                <span>${course.campaign ? course.campaign.couponCode : "always-on"}</span>
            </div>
        </article>
    `;
}

function purchaseModal(course, ctx) {
    const modulesMarkup = course.modules
        .map(
            (module) => `
                <article class="timeline-item">
                    <strong>${module.title}</strong>
                    <p>${module.overview}</p>
                    <div class="comment-list">
                        ${module.lessons
                            .map(
                                (lesson) => `
                                    <div class="comment-item">
                                        <strong>${lesson.title}</strong>
                                        <span class="text-soft">${lesson.durationMinutes} мин • ${lesson.format}</span>
                                    </div>
                                `
                            )
                            .join("")}
                    </div>
                </article>
            `
        )
        .join("");

    ctx.openModal({
        title: course.title,
        wide: true,
        body: `
            <section class="page-stack">
                <div class="hero-banner">
                    <div class="hero-banner__copy">
                        <span class="section-tag">${course.category} • ${course.level}</span>
                        <h2>${course.title}</h2>
                        <p class="section-copy">${course.description}</p>
                        <div class="member-kpi">
                            <span>${course.teacher}</span>
                            <span>${course.durationLabel}</span>
                            <span>${course.totalLessons} уроков</span>
                        </div>
                    </div>
                    <div class="hero-kpis">
                        <article class="metric-card">
                            <div class="metric-card__label"><span>Price</span>${icon("ticket")}</div>
                            <strong>${course.isEnrolled ? "Already unlocked" : formatCurrency(course.finalPrice)}</strong>
                            <div class="metric-card__hint">${course.discountPercent ? `Активная скидка ${course.discountPercent}%` : "Полная стоимость без промо"}</div>
                        </article>
                        <article class="metric-card">
                            <div class="metric-card__label"><span>Rating</span>${icon("spark")}</div>
                            <strong>${course.rating.toFixed(1)}</strong>
                            <div class="metric-card__hint">${course.enrolledCount} студентов уже внутри трека</div>
                        </article>
                    </div>
                </div>
                <section class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Modules</span>
                            <h3>Содержание курса</h3>
                        </div>
                    </div>
                    <div class="timeline-list">${modulesMarkup}</div>
                </section>
                ${
                    !course.isEnrolled && ctx.getState().user.role === "student"
                        ? `
                            <form class="settings-form" id="purchaseCourseForm">
                                <label class="field">
                                    <span>Промокод</span>
                                    <input type="text" name="coupon_code" placeholder="Например, ${course.campaign?.couponCode || "WAVE15"}">
                                </label>
                                <div class="modal-foot">
                                    <button class="secondary-button" type="button" data-modal-close>Позже</button>
                                    <button class="primary-button" type="submit">Записаться на курс</button>
                                </div>
                            </form>
                        `
                        : `
                            <div class="timeline-item">
                                <strong>${course.isEnrolled ? "Курс уже в вашем workspace" : "Режим преподавателя"}</strong>
                                <p>${course.isEnrolled ? `Вы уже внутри курса. Последнее обновление ${relativeTime(new Date().toISOString())}.` : "Для преподавателя открыт режим витрины и управления содержанием."}</p>
                            </div>
                        `
                }
            </section>
        `,
    });

    const form = document.getElementById("purchaseCourseForm");
    if (!form) {
        return;
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(form);
        try {
            const response = await ctx.api.purchaseCourse({
                course_slug: course.slug,
                coupon_code: formData.get("coupon_code") || "",
            });
            ctx.closeModal();
            ctx.showToast({
                title: "Курс открыт",
                message: response.message,
                tone: "success",
            });
            ctx.invalidate(["home", "analytics", "profile", "promotions"]);
            await ctx.reloadPage();
        } catch (error) {
            ctx.showToast({ title: "Не удалось купить курс", message: error.message, tone: "error" });
        }
    });
}

export function render(container, data, ctx) {
    filters = { ...filters, ...(data.filters || {}) };
    const coursesBySlug = new Map(data.items.map((course) => [course.slug, course]));

    container.innerHTML = `
        <section class="page-stack">
            <section class="content-card">
                <div class="section-head">
                    <div>
                        <span class="section-tag">Premium catalog</span>
                        <h3>Курсы и learning tracks</h3>
                    </div>
                </div>

                <div class="filter-row">
                    <label class="field" style="min-width: 260px;">
                        <span>Поиск</span>
                        <input type="search" id="courseSearch" placeholder="Название курса, категория или преподаватель" value="${escapeHtml(filters.search || "")}">
                    </label>
                </div>

                <div class="status-pill-row">
                    ${data.categories
                        .map(
                            (category) => `
                                <button class="ghost-button ${filters.category === category ? "is-active" : ""}" type="button" data-course-category="${category}">
                                    ${category === "all" ? "Все категории" : category}
                                </button>
                            `
                        )
                        .join("")}
                </div>

                <div class="status-pill-row">
                    ${[
                        ["all", "Все"],
                        ["enrolled", "Мои"],
                        ["discounts", "Со скидкой"],
                        ["new", "Новые"],
                    ]
                        .map(
                            ([value, label]) => `
                                <button class="ghost-button ${filters.status === value ? "is-active" : ""}" type="button" data-course-status="${value}">
                                    ${label}
                                </button>
                            `
                        )
                        .join("")}
                </div>
            </section>

            <div class="course-page-grid">
                <section class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Catalog results</span>
                            <h3>${data.items.length} курсов в выдаче</h3>
                        </div>
                    </div>
                    <div class="course-grid">
                        ${data.items.length ? data.items.map(courseCard).join("") : `
                            <article class="empty-card">
                                <h3>Ничего не найдено</h3>
                                <p>Измените поиск или вернитесь к общему каталогу.</p>
                            </article>
                        `}
                    </div>
                </section>

                <aside class="content-card">
                    ${renderSpotlight(data.spotlight)}
                </aside>
            </div>
        </section>
    `;

    const onInput = (event) => {
        if (event.target.id !== "courseSearch") {
            return;
        }
        filters.search = event.target.value;
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(() => {
            ctx.reloadPage();
        }, 260);
    };

    const onClick = (event) => {
        const categoryButton = event.target.closest("[data-course-category]");
        if (categoryButton) {
            filters.category = categoryButton.dataset.courseCategory;
            ctx.reloadPage();
            return;
        }
        const statusButton = event.target.closest("[data-course-status]");
        if (statusButton) {
            filters.status = statusButton.dataset.courseStatus;
            ctx.reloadPage();
            return;
        }
        const previewButton = event.target.closest("[data-preview-course]");
        if (previewButton) {
            purchaseModal(coursesBySlug.get(previewButton.dataset.previewCourse), ctx);
        }
    };

    container.addEventListener("input", onInput);
    container.addEventListener("click", onClick);

    return () => {
        container.removeEventListener("input", onInput);
        container.removeEventListener("click", onClick);
    };
}
