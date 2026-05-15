let root;

export function initToast(node) {
    root = node;
}

export function showToast({ title, message, tone = "success" }) {
    if (!root) {
        return;
    }

    const element = document.createElement("article");
    element.className = `toast toast--${tone}`;
    element.innerHTML = `
        <strong>${title}</strong>
        <div>${message}</div>
    `;
    root.appendChild(element);

    window.setTimeout(() => {
        element.remove();
    }, 3600);
}
