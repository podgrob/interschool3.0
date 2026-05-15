import { formatCurrency, formatNumber, relativeTime } from "../utils/format.js";
import { icon } from "../utils/icons.js";

let rotation = 0;
let spinning = false;

function campaignCard(campaign) {
    return `
        <article class="wallet-card" style="background: linear-gradient(145deg, ${campaign.tone.from}, ${campaign.tone.to});">
            <span class="wallet-pill">${campaign.badge}</span>
            <h3>${campaign.title}</h3>
            <p>${campaign.description}</p>
            <div class="member-kpi">
                <span>${campaign.discountPercent}% off</span>
                <span>${campaign.rewardXp} XP bonus</span>
                <span>${campaign.couponCode}</span>
            </div>
            <div class="timeline-item">
                <strong>${campaign.courseTitle || "Open campaign"}</strong>
                <span class="text-soft">До ${relativeTime(campaign.endsAt)}</span>
            </div>
        </article>
    `;
}

function rewardCard(reward) {
    return `
        <article class="wallet-card">
            <span class="wallet-pill">${reward.rewardType}</span>
            <h3>${reward.title}</h3>
            <p>${reward.description}</p>
            <div class="member-kpi">
                <span>${reward.valueLabel}</span>
                <span>${reward.status}</span>
            </div>
        </article>
    `;
}

export function render(container, data, ctx) {
    container.innerHTML = `
        <section class="page-stack">
            <div class="promotions-grid">
                <section class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Live campaigns</span>
                            <h3>Текущие акции платформы</h3>
                        </div>
                    </div>
                    <div class="wallet-grid">
                        ${data.campaigns.map(campaignCard).join("")}
                    </div>
                </section>

                <aside class="content-card">
                    <section class="raffle-card">
                        <div class="section-head">
                            <div>
                                <span class="section-tag">Raffle wheel</span>
                                <h3>Колесо бонусов</h3>
                            </div>
                        </div>
                        <div class="raffle-wheel">
                            <div class="raffle-wheel__pointer"></div>
                            <div class="raffle-wheel__disc" id="raffleDisc" style="transform: rotate(${rotation}deg);"></div>
                            <div class="raffle-wheel__hub">Spin<br>now</div>
                            <ul class="raffle-wheel__labels">
                                ${data.wheel.segments
                                    .map(
                                        (segment, index) => `
                                            <li style="--segment-index:${index};">${segment.valueLabel}</li>
                                        `
                                    )
                                    .join("")}
                            </ul>
                        </div>
                        <button class="primary-button" type="button" id="spinWheelButton">${icon("spark")} Крутить колесо</button>
                    </section>
                </aside>
            </div>

            <div class="promotions-grid">
                <section class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Reward wallet</span>
                            <h3>Ваши бонусы и достижения</h3>
                        </div>
                    </div>
                    <div class="wallet-grid">
                        ${data.wallet.length ? data.wallet.map(rewardCard).join("") : `
                            <article class="empty-card">
                                <h3>Кошелек пока пуст</h3>
                                <p>Покупайте курсы, держите streak и крутите колесо, чтобы он ожил.</p>
                            </article>
                        `}
                    </div>
                </section>

                <aside class="content-card">
                    <div class="section-head">
                        <div>
                            <span class="section-tag">Leaderboard</span>
                            <h3>Кто забирает темп</h3>
                        </div>
                    </div>
                    <div class="leaderboard-list">
                        ${data.leaderboard
                            .map(
                                (user, index) => `
                                    <article class="leaderboard-item">
                                        <div class="member-row">
                                            <div class="leaderboard-rank">#${index + 1}</div>
                                            <div>
                                                <strong>${user.name}</strong>
                                                <span class="text-soft">${user.headline}</span>
                                            </div>
                                        </div>
                                        <div class="member-kpi">
                                            <span>${formatNumber(user.xp)} XP</span>
                                            <span>${user.streak} дней</span>
                                        </div>
                                    </article>
                                `
                            )
                            .join("")}
                    </div>
                </aside>
            </div>
        </section>
    `;

    const spinButton = document.getElementById("spinWheelButton");
    const disc = document.getElementById("raffleDisc");

    const onSpin = async () => {
        if (spinning) {
            return;
        }
        spinning = true;
        spinButton.disabled = true;

        try {
            const response = await ctx.api.spinWheel();
            const segmentAngle = 360 / data.wheel.segments.length;
            const targetAngle = 360 - response.data.index * segmentAngle - segmentAngle / 2;
            rotation += 360 * 5 + targetAngle;
            disc.style.transform = `rotate(${rotation}deg)`;

            window.setTimeout(async () => {
                ctx.showToast({
                    title: "Приз получен",
                    message: response.message,
                    tone: "success",
                });
                ctx.invalidate(["home", "profile", "promotions", "analytics"]);
                await ctx.reloadPage();
                spinning = false;
                spinButton.disabled = false;
            }, 1600);
        } catch (error) {
            spinning = false;
            spinButton.disabled = false;
            ctx.showToast({ title: "Колесо недоступно", message: error.message, tone: "error" });
        }
    };

    spinButton.addEventListener("click", onSpin);
    return () => {
        spinButton.removeEventListener("click", onSpin);
    };
}
