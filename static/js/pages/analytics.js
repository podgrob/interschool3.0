import { formatCurrency, formatNumber, formatPercent } from "../utils/format.js";
import { icon } from "../utils/icons.js";

let charts = [];

function prettyValue(metric) {
    if (typeof metric.value !== "number") {
        return metric.value;
    }
    if (metric.label === "Revenue") {
        return formatCurrency(metric.value);
    }
    return formatNumber(metric.value);
}

function destroyCharts() {
    charts.forEach((chart) => chart.destroy());
    charts = [];
}

function renderCharts(data) {
    if (!window.Chart) {
        return;
    }

    destroyCharts();

    const revenueCtx = document.getElementById("revenueChart");
    const engagementCtx = document.getElementById("engagementChart");
    const progressCtx = document.getElementById("progressChart");

    charts.push(
        new window.Chart(revenueCtx, {
            type: "line",
            data: {
                labels: data.revenueSeries.labels,
                datasets: [
                    {
                        label: "Revenue",
                        data: data.revenueSeries.values,
                        borderColor: "#6f98ff",
                        backgroundColor: "rgba(111, 152, 255, 0.14)",
                        fill: true,
                        tension: 0.36,
                    },
                ],
            },
            options: { maintainAspectRatio: false, plugins: { legend: { display: false } } },
        }),
        new window.Chart(engagementCtx, {
            type: "doughnut",
            data: {
                labels: data.engagementSeries.labels,
                datasets: [
                    {
                        data: data.engagementSeries.values,
                        backgroundColor: ["#7da8ff", "#bcaeff", "#98e2cb", "#ffcf96"],
                        borderWidth: 0,
                    },
                ],
            },
            options: { maintainAspectRatio: false, cutout: "70%" },
        }),
        new window.Chart(progressCtx, {
            type: "bar",
            data: {
                labels: data.courseProgress.map((item) => item.label),
                datasets: [
                    {
                        label: "Progress",
                        data: data.courseProgress.map((item) => item.value),
                        backgroundColor: ["#7da8ff", "#bcaeff", "#98e2cb", "#ffcf96"],
                        borderRadius: 16,
                    },
                ],
            },
            options: {
                maintainAspectRatio: false,
                scales: { y: { suggestedMax: 100 } },
                plugins: { legend: { display: false } },
            },
        })
    );
}

export function render(container, data) {
    container.innerHTML = `
        <section class="page-stack">
            <section class="content-card">
                <div class="section-head">
                    <div>
                        <span class="section-tag">Core metrics</span>
                        <h3>Аналитика, которую хочется читать</h3>
                    </div>
                </div>
                <div class="summary-grid">
                    ${data.summary
                        .map(
                            (item) => `
                                <article class="metric-card">
                                    <div class="metric-card__label">
                                        <span>${item.label}</span>
                                        ${icon("analytics")}
                                    </div>
                                    <strong>${prettyValue(item)}</strong>
                                    <div class="metric-card__hint">${item.delta}</div>
                                </article>
                            `
                        )
                        .join("")}
                </div>
            </section>

            <div class="chart-grid">
                <section class="chart-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Revenue flow</span>
                            <h3>Динамика выручки</h3>
                        </div>
                    </div>
                    <canvas id="revenueChart"></canvas>
                </section>

                <section class="chart-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Engagement mix</span>
                            <h3>Откуда идет вовлечение</h3>
                        </div>
                    </div>
                    <canvas id="engagementChart"></canvas>
                </section>
            </div>

            <div class="analytics-grid">
                <section class="chart-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Course progress</span>
                            <h3>Средний прогресс по трекам</h3>
                        </div>
                    </div>
                    <canvas id="progressChart"></canvas>
                </section>

                <aside class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Insights</span>
                            <h3>Что видно по данным</h3>
                        </div>
                    </div>
                    <div class="insight-list">
                        ${data.insights
                            .map(
                                (item) => `
                                    <article class="insight-item">
                                        <strong>Insight</strong>
                                        <p>${item}</p>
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
                        <span class="section-tag">Heatmap</span>
                        <h3>Где выше всего вовлечение</h3>
                    </div>
                </div>
                <div class="heatmap-grid">
                    ${data.heatmap
                        .map(
                            (item) => `
                                <article class="heatmap-cell">
                                    <div>
                                        <strong>${item.module}</strong>
                                        <p>${item.course}</p>
                                    </div>
                                    <div class="heatmap-cell__tone" style="--heat-value:${item.value};"></div>
                                    <div class="progress-row">
                                        <strong>${formatPercent(item.value)}</strong>
                                        <span class="text-soft">completion</span>
                                    </div>
                                </article>
                            `
                        )
                        .join("")}
                </div>
            </section>
        </section>
    `;

    if (window.Chart) {
        renderCharts(data);
    }

    return () => {
        destroyCharts();
    };
}
