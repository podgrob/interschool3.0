let root;

export function initModal(node) {
    root = node;
    root.addEventListener("click", (event) => {
        if (event.target === root || event.target.closest("[data-modal-close]")) {
            closeModal();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && root && !root.hidden) {
            closeModal();
        }
    });
}

export function openModal({ title = "", body = "", footer = "", wide = false }) {
    if (!root) {
        return;
    }
    root.hidden = false;
    root.innerHTML = `
        <div class="modal-backdrop"></div>
        <section class="modal-shell ${wide ? "modal-shell--wide" : ""}">
            <div class="modal-card">
                <header class="modal-head">
                    <div>
                        <span class="section-tag">Inter School</span>
                        <h3>${title}</h3>
                    </div>
                    <button class="icon-button" type="button" data-modal-close aria-label="Закрыть">×</button>
                </header>
                <div class="modal-body">${body}</div>
                ${footer ? `<footer class="modal-foot">${footer}</footer>` : ""}
            </div>
        </section>
    `;
    document.body.classList.add("modal-open");
}

export function closeModal() {
    if (!root) {
        return;
    }
    root.hidden = true;
    root.innerHTML = "";
    document.body.classList.remove("modal-open");
}

export function getModalRoot() {
    return root;
}
