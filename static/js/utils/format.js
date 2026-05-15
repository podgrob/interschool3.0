const currencyFormatter = new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "KZT",
    maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("ru-RU");

export function formatCurrency(value) {
    return currencyFormatter.format(Number(value || 0));
}

export function formatNumber(value) {
    return numberFormatter.format(Number(value || 0));
}

export function formatPercent(value) {
    return `${Math.round(Number(value || 0))}%`;
}

export function relativeTime(value) {
    if (!value) {
        return "";
    }
    const diff = Date.now() - new Date(value).getTime();
    const minute = 60 * 1000;
    const hour = 60 * minute;
    const day = 24 * hour;

    if (diff < hour) {
        return `${Math.max(1, Math.round(diff / minute))} мин назад`;
    }
    if (diff < day) {
        return `${Math.round(diff / hour)} ч назад`;
    }
    return `${Math.round(diff / day)} дн назад`;
}

export function initials(name = "") {
    return name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((item) => item[0].toUpperCase())
        .join("");
}

export function escapeHtml(value = "") {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
