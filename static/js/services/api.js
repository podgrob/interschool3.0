function buildQuery(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            query.set(key, value);
        }
    });
    const stringified = query.toString();
    return stringified ? `?${stringified}` : "";
}

async function request(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        headers: {
            Accept: "application/json",
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...(options.headers || {}),
        },
        ...options,
    });

    let payload = {};
    try {
        payload = await response.json();
    } catch (_error) {
        payload = {};
    }

    if (!response.ok || payload.ok === false) {
        throw new Error(payload.message || "Что-то пошло не так.");
    }
    return payload;
}

export const api = {
    login(data) {
        return request("/auth/login", { method: "POST", body: JSON.stringify(data) });
    },
    register(data) {
        return request("/auth/register", { method: "POST", body: JSON.stringify(data) });
    },
    logout() {
        return request("/auth/logout", { method: "POST" });
    },
    getHome() {
        return request("/api/home");
    },
    getCourses(params = {}) {
        return request(`/api/courses${buildQuery(params)}`);
    },
    purchaseCourse(data) {
        return request("/api/purchase", { method: "POST", body: JSON.stringify(data) });
    },
    getPosts() {
        return request("/api/posts");
    },
    createPost(data) {
        return request("/api/posts", { method: "POST", body: JSON.stringify(data) });
    },
    toggleLike(postId) {
        return request(`/api/posts/${postId}/like`, { method: "POST" });
    },
    addComment(postId, data) {
        return request(`/api/posts/${postId}/comments`, { method: "POST", body: JSON.stringify(data) });
    },
    votePoll(pollId, optionKey) {
        return request(`/api/polls/${pollId}/vote`, {
            method: "POST",
            body: JSON.stringify({ option_key: optionKey }),
        });
    },
    getAnalytics() {
        return request("/api/analytics");
    },
    getProfile() {
        return request("/api/profile");
    },
    updateProfile(data) {
        return request("/api/profile", { method: "PATCH", body: JSON.stringify(data) });
    },
    getCampaigns() {
        return request("/api/campaigns");
    },
    spinWheel() {
        return request("/api/rewards/spin", { method: "POST" });
    },
};
