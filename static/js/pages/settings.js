import { icon } from "../utils/icons.js";

function checked(value) {
    return value ? "checked" : "";
}

export function render(container, data, ctx) {
    const user = data.user;
    const preferences = data.preferences;

    container.innerHTML = `
        <section class="page-stack">
            <div class="settings-grid">
                <section class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Profile settings</span>
                            <h3>Персональный контроль пространства</h3>
                        </div>
                    </div>

                    <form class="settings-form" id="settingsForm">
                        <label class="field">
                            <span>Headline</span>
                            <input type="text" name="headline" value="${user.headline || ""}">
                        </label>
                        <label class="field">
                            <span>Bio</span>
                            <textarea name="bio">${user.bio || ""}</textarea>
                        </label>
                        <label class="field">
                            <span>Accent theme</span>
                            <select name="accent">
                                <option value="ocean" ${preferences.accent === "ocean" ? "selected" : ""}>Ocean</option>
                                <option value="lavender" ${preferences.accent === "lavender" ? "selected" : ""}>Lavender</option>
                                <option value="mint" ${preferences.accent === "mint" ? "selected" : ""}>Mint</option>
                                <option value="sky" ${preferences.accent === "sky" ? "selected" : ""}>Sky</option>
                            </select>
                        </label>

                        <div class="settings-list">
                            <label class="settings-item">
                                <div class="settings-item__copy">
                                    <strong>Email updates</strong>
                                    <span class="settings-note">Получать краткие уведомления о курсах и акциях.</span>
                                </div>
                                <span class="toggle-switch">
                                    <input type="checkbox" name="emailUpdates" ${checked(preferences.emailUpdates)}>
                                    <span></span>
                                </span>
                            </label>

                            <label class="settings-item">
                                <div class="settings-item__copy">
                                    <strong>Focus reminders</strong>
                                    <span class="settings-note">Подсказки, которые помогают вернуться в учебный ритм.</span>
                                </div>
                                <span class="toggle-switch">
                                    <input type="checkbox" name="focusReminders" ${checked(preferences.focusReminders)}>
                                    <span></span>
                                </span>
                            </label>

                            <label class="settings-item">
                                <div class="settings-item__copy">
                                    <strong>Community digest</strong>
                                    <span class="settings-note">Краткая подборка сильных обсуждений и голосований.</span>
                                </div>
                                <span class="toggle-switch">
                                    <input type="checkbox" name="communityDigest" ${checked(preferences.communityDigest)}>
                                    <span></span>
                                </span>
                            </label>

                            <label class="settings-item">
                                <div class="settings-item__copy">
                                    <strong>Collapsed sidebar</strong>
                                    <span class="settings-note">Сделать навигацию более компактной по умолчанию.</span>
                                </div>
                                <span class="toggle-switch">
                                    <input type="checkbox" name="sidebarCollapsed" ${checked(preferences.sidebarCollapsed)}>
                                    <span></span>
                                </span>
                            </label>
                        </div>

                        <div class="modal-foot">
                            <button class="primary-button" type="submit">${icon("check")} Сохранить настройки</button>
                        </div>
                    </form>
                </section>

                <aside class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Workspace note</span>
                            <h3>Что изменится</h3>
                        </div>
                    </div>
                    <div class="timeline-list">
                        <article class="timeline-item">
                            <strong>Более персональный shell</strong>
                            <p>Настройки влияют на акцент, вид sidebar и на то, как продукт мягко ведет вас по интерфейсу.</p>
                        </article>
                        <article class="timeline-item">
                            <strong>Менее шумные уведомления</strong>
                            <p>Можно оставить только то, что реально поддерживает темп и не перегружает внимание.</p>
                        </article>
                    </div>
                </aside>
            </div>
        </section>
    `;

    const form = document.getElementById("settingsForm");
    const onSubmit = async (event) => {
        event.preventDefault();
        const formData = new FormData(form);
        try {
            const response = await ctx.api.updateProfile({
                headline: formData.get("headline"),
                bio: formData.get("bio"),
                preferences: {
                    accent: formData.get("accent"),
                    emailUpdates: formData.get("emailUpdates") === "on",
                    focusReminders: formData.get("focusReminders") === "on",
                    communityDigest: formData.get("communityDigest") === "on",
                    sidebarCollapsed: formData.get("sidebarCollapsed") === "on",
                },
            });
            ctx.setUser(response.data.user);
            ctx.invalidate(["home", "profile", "settings"]);
            ctx.showToast({ title: "Настройки сохранены", message: response.message, tone: "success" });
        } catch (error) {
            ctx.showToast({ title: "Сохранение не удалось", message: error.message, tone: "error" });
        }
    };

    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
}
