import { relativeTime } from "../utils/format.js";
import { icon } from "../utils/icons.js";

function postCard(post) {
    return `
        <article class="post-card">
            <div class="post-head">
                <div class="post-author">
                    <div class="avatar-badge" style="--avatar-from:${post.author.avatar.from}; --avatar-to:${post.author.avatar.to};">
                        ${post.author.avatar.initials}
                    </div>
                    <div class="post-author__copy">
                        <strong>${post.author.name}</strong>
                        <span>${post.author.roleLabel} • ${relativeTime(post.createdAt)}</span>
                    </div>
                </div>
                <span class="post-meta">${post.topic}</span>
            </div>

            <p class="post-content">${post.content}</p>

            ${
                post.poll
                    ? `
                        <section class="post-poll">
                            <strong>${post.poll.question}</strong>
                            <p class="text-soft">${post.poll.context}</p>
                            ${post.poll.options
                                .map(
                                    (option) => `
                                        <div class="poll-option">
                                            <button
                                                type="button"
                                                class="${post.poll.userVote === option.key ? "is-voted" : ""}"
                                                data-poll-vote="${post.poll.id}"
                                                data-poll-option="${option.key}"
                                            >
                                                <span>${option.label}</span>
                                                <span>${option.percent}%</span>
                                            </button>
                                            <div class="mini-progress"><span style="width:${option.percent}%"></span></div>
                                        </div>
                                    `
                                )
                                .join("")}
                        </section>
                    `
                    : ""
            }

            <div class="post-actions">
                <button class="ghost-button" type="button" data-like-post="${post.id}">
                    ${icon("like")} ${post.likesCount} ${post.liked ? "liked" : "likes"}
                </button>
                <span class="text-soft">${post.comments.length} комментариев</span>
            </div>

            <div class="comment-list">
                ${post.comments
                    .map(
                        (comment) => `
                            <article class="comment-item">
                                <strong>${comment.author.name}</strong>
                                <p>${comment.content}</p>
                            </article>
                        `
                    )
                    .join("")}
            </div>

            <form class="comment-form" data-comment-form="${post.id}">
                <div class="comment-form__row">
                    <input type="text" name="content" placeholder="Добавить комментарий">
                    <button class="secondary-button" type="submit">${icon("comment")} Ответить</button>
                </div>
            </form>
        </article>
    `;
}

export function render(container, data, ctx) {
    container.innerHTML = `
        <section class="page-stack">
            <div class="community-grid">
                <section class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Composer</span>
                            <h3>Поделитесь обновлением</h3>
                        </div>
                    </div>

                    <form class="feed-composer" id="composerForm">
                        <textarea name="content" placeholder="Например: закончил модуль, хочу обсудить новый кейс или ищу команду на разбор..." required></textarea>
                        <div class="composer-grid">
                            <select name="topic">
                                <option value="general">Общее</option>
                                <option value="design">Дизайн</option>
                                <option value="analytics">Аналитика</option>
                                <option value="community">Сообщество</option>
                                <option value="portfolio">Портфолио</option>
                            </select>
                            <button class="primary-button" type="submit">${icon("spark")} Опубликовать</button>
                        </div>
                    </form>

                    <div class="post-list">${data.posts.map(postCard).join("")}</div>
                </section>

                <aside class="content-card">
                    <section class="poll-card">
                        <div class="section-head">
                            <div>
                                <span class="section-tag">Active polls</span>
                                <h3>Быстрые голосования</h3>
                            </div>
                        </div>
                        <div class="activity-list">
                            ${data.polls
                                .map(
                                    (poll) => `
                                        <article class="poll-card">
                                            <strong>${poll.question}</strong>
                                            <p>${poll.context}</p>
                                            ${poll.options
                                                .map(
                                                    (option) => `
                                                        <div class="poll-option">
                                                            <button
                                                                type="button"
                                                                class="${poll.userVote === option.key ? "is-voted" : ""}"
                                                                data-poll-vote="${poll.id}"
                                                                data-poll-option="${option.key}"
                                                            >
                                                                <span>${option.label}</span>
                                                                <span>${option.percent}%</span>
                                                            </button>
                                                            <div class="mini-progress"><span style="width:${option.percent}%"></span></div>
                                                        </div>
                                                    `
                                                )
                                                .join("")}
                                        </article>
                                    `
                                )
                                .join("")}
                        </div>
                    </section>

                    <section class="poll-card">
                        <div class="section-head">
                            <div>
                                <span class="section-tag">Trending</span>
                                <h3>Темы и движение</h3>
                            </div>
                        </div>
                        <div class="trend-list">
                            ${data.trending
                                .map(
                                    (item) => `
                                        <article class="trend-item">
                                            <strong>#${item.topic}</strong>
                                            <span class="text-soft">${item.count} активностей</span>
                                        </article>
                                    `
                                )
                                .join("")}
                        </div>
                    </section>

                    <section class="content-card">
                        <div class="section-head">
                            <div>
                                <span class="section-tag">Top members</span>
                                <h3>Кого сейчас видно</h3>
                            </div>
                        </div>
                        <div class="activity-list">
                            ${data.members
                                .map(
                                    (member) => `
                                        <article class="member-card">
                                            <div class="member-row">
                                                <div class="avatar-badge" style="--avatar-from:${member.avatar.from}; --avatar-to:${member.avatar.to};">
                                                    ${member.avatar.initials}
                                                </div>
                                                <div>
                                                    <strong>${member.name}</strong>
                                                    <p>${member.headline}</p>
                                                </div>
                                            </div>
                                            <div class="member-kpi">
                                                <span>${member.xp} XP</span>
                                                <span>${member.streak} day streak</span>
                                            </div>
                                        </article>
                                    `
                                )
                                .join("")}
                        </div>
                    </section>

                    <section class="content-card">
                        <div class="section-head">
                            <div>
                                <span class="section-tag">Live activity</span>
                                <h3>Последние реакции</h3>
                            </div>
                        </div>
                        <div class="activity-list">
                            ${data.activity
                                .map(
                                    (item) => `
                                        <article class="activity-item">
                                            <strong>${item.title}</strong>
                                            <p>${item.description}</p>
                                            <span class="text-soft">${relativeTime(item.createdAt)}</span>
                                        </article>
                                    `
                                )
                                .join("")}
                        </div>
                    </section>
                </aside>
            </div>
        </section>
    `;

    const onSubmit = async (event) => {
        const composer = event.target.closest("#composerForm");
        const commentForm = event.target.closest("[data-comment-form]");

        if (composer) {
            event.preventDefault();
            const formData = new FormData(composer);
            try {
                await ctx.api.createPost({
                    content: formData.get("content"),
                    topic: formData.get("topic"),
                    kind: "update",
                });
                ctx.showToast({ title: "Пост опубликован", message: "Лента обновится сразу после публикации." });
                ctx.invalidate(["home", "community", "profile", "analytics"]);
                await ctx.reloadPage();
            } catch (error) {
                ctx.showToast({ title: "Не удалось опубликовать пост", message: error.message, tone: "error" });
            }
            return;
        }

        if (commentForm) {
            event.preventDefault();
            const postId = commentForm.dataset.commentForm;
            const formData = new FormData(commentForm);
            try {
                await ctx.api.addComment(postId, { content: formData.get("content") });
                ctx.showToast({ title: "Комментарий добавлен", message: "Разговор стал чуть живее." });
                ctx.invalidate(["home", "community", "profile"]);
                await ctx.reloadPage();
            } catch (error) {
                ctx.showToast({ title: "Не удалось отправить комментарий", message: error.message, tone: "error" });
            }
        }
    };

    const onClick = async (event) => {
        const likeButton = event.target.closest("[data-like-post]");
        if (likeButton) {
            try {
                await ctx.api.toggleLike(likeButton.dataset.likePost);
                ctx.invalidate(["home", "community", "profile", "analytics"]);
                await ctx.reloadPage();
            } catch (error) {
                ctx.showToast({ title: "Не удалось поставить реакцию", message: error.message, tone: "error" });
            }
            return;
        }

        const voteButton = event.target.closest("[data-poll-vote]");
        if (voteButton) {
            try {
                await ctx.api.votePoll(voteButton.dataset.pollVote, voteButton.dataset.pollOption);
                ctx.showToast({ title: "Голос сохранен", message: "Спасибо, это помогает школе калибровать следующие события." });
                ctx.invalidate(["community", "analytics"]);
                await ctx.reloadPage();
            } catch (error) {
                ctx.showToast({ title: "Не удалось проголосовать", message: error.message, tone: "error" });
            }
        }
    };

    container.addEventListener("submit", onSubmit);
    container.addEventListener("click", onClick);

    return () => {
        container.removeEventListener("submit", onSubmit);
        container.removeEventListener("click", onClick);
    };
}
