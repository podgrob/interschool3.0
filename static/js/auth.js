import { api } from "./services/api.js";

const root = document.getElementById("authRoot");
const statusLine = document.getElementById("authStatus");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

document.addEventListener("DOMContentLoaded", () => {
    bindDemoButtons();
    bindForms();
    bindAuthTabs();
});

function bindAuthTabs() {
    const links = Array.from(document.querySelectorAll("[data-auth-tab-link]"));
    const panels = Array.from(document.querySelectorAll("[data-auth-panel]"));

    links.forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            const tab = link.dataset.authTabLink;
            links.forEach((item) => item.classList.toggle("is-active", item === link));
            panels.forEach((panel) => panel.classList.toggle("is-active", panel.dataset.authPanel === tab));
            window.history.replaceState({}, "", link.getAttribute("href"));
            root.dataset.activeTab = tab;
        });
    });
}

function bindDemoButtons() {
    document.querySelectorAll("[data-demo-email]").forEach((button) => {
        button.addEventListener("click", () => {
            const email = button.dataset.demoEmail;
            const password = button.dataset.demoPassword;
            const emailInput = loginForm.querySelector('input[name="email"]');
            const passwordInput = loginForm.querySelector('input[name="password"]');
            emailInput.value = email;
            passwordInput.value = password;
            document.querySelector('[data-auth-tab-link="login"]')?.click();
            setStatus(`Подставлен демо-аккаунт ${email}. Можно сразу входить.`, "success");
        });
    });
}

function bindForms() {
    loginForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(loginForm);
        await submitForm(
            () =>
                api.login({
                    email: formData.get("email"),
                    password: formData.get("password"),
                }),
            "Входим в платформу..."
        );
    });

    registerForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(registerForm);
        await submitForm(
            () =>
                api.register({
                    name: formData.get("name"),
                    email: formData.get("email"),
                    password: formData.get("password"),
                    role: formData.get("role"),
                }),
            "Создаем аккаунт..."
        );
    });
}

async function submitForm(action, loadingText) {
    try {
        setStatus(loadingText, "default");
        const payload = await action();
        setStatus("Все готово. Открываем рабочее пространство...", "success");
        window.location.href = payload.redirect;
    } catch (error) {
        setStatus(error.message, "error");
    }
}

function setStatus(message, tone) {
    statusLine.textContent = message;
    statusLine.dataset.tone = tone;
}
