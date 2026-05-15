from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime

from sqlalchemy.orm import joinedload

from models import Campaign, Comment, Course, Module, Poll, PollVote, Post, Purchase, Reward, User
from .utils import ROLE_LABELS


WHEEL_PRIZES = [
    {
        "title": "900 XP boost",
        "description": "Быстрый импульс к следующему уровню.",
        "reward_type": "xp",
        "value_label": "+900 XP",
        "icon": "spark",
    },
    {
        "title": "Mentor session",
        "description": "Короткий живой разбор с преподавателем.",
        "reward_type": "mentoring",
        "value_label": "20 min",
        "icon": "bolt",
    },
    {
        "title": "15% course coupon",
        "description": "Скидка на следующий платный трек.",
        "reward_type": "coupon",
        "value_label": "15% off",
        "icon": "ticket",
    },
    {
        "title": "Streak rescue",
        "description": "Сохраняет rhythm, если неделя пошла тяжело.",
        "reward_type": "streak",
        "value_label": "+2 days",
        "icon": "pulse",
    },
]


def iso(value):
    return value.isoformat() if value else None


def initials(name: str) -> str:
    parts = [part for part in name.split() if part]
    return "".join(part[0].upper() for part in parts[:2]) or "IS"


def user_summary(user: User) -> dict:
    preferences = user.preferences or {}
    return {
        "id": user.id,
        "name": user.name,
        "role": user.role,
        "roleLabel": ROLE_LABELS.get(user.role, user.role.title()),
        "headline": user.headline,
        "city": user.city,
        "bio": user.bio,
        "xp": user.xp,
        "streak": user.streak,
        "levelLabel": user.level_label,
        "avatar": {
            "from": user.avatar_gradient_from,
            "to": user.avatar_gradient_to,
            "initials": initials(user.name),
        },
        "joinedAt": iso(user.joined_at),
        "preferences": {
            "sidebarCollapsed": bool(preferences.get("sidebarCollapsed", False)),
            "emailUpdates": bool(preferences.get("emailUpdates", True)),
            "focusReminders": bool(preferences.get("focusReminders", True)),
            "communityDigest": bool(preferences.get("communityDigest", True)),
            "accent": preferences.get("accent", "ocean"),
        },
    }


def _course_campaign(course: Course):
    active = sorted(course.campaigns, key=lambda item: item.discount_percent, reverse=True)
    return active[0] if active else None


def _course_progress(purchase: Purchase | None, course: Course) -> int:
    if purchase:
        return purchase.progress_percent
    return 0


def serialize_course(course: Course, viewer: User) -> dict:
    purchase = next((item for item in viewer.purchases if item.course_id == course.id), None)
    campaign = _course_campaign(course)
    discount_percent = max(course.base_discount_percent, campaign.discount_percent if campaign else 0)
    final_price = int(course.price * (100 - discount_percent) / 100)
    total_lessons = sum(len(module.lessons) for module in course.modules)
    return {
        "id": course.id,
        "slug": course.slug,
        "title": course.title,
        "summary": course.summary,
        "description": course.description,
        "category": course.category,
        "level": course.level,
        "durationLabel": course.duration_label,
        "price": course.price,
        "finalPrice": final_price,
        "discountPercent": discount_percent,
        "rating": course.rating,
        "capacity": course.capacity,
        "enrolledCount": len(course.purchases),
        "teacher": course.teacher.name,
        "tagline": course.tagline,
        "cover": {
            "emoji": course.cover_emoji,
            "from": course.cover_from,
            "to": course.cover_to,
        },
        "progress": _course_progress(purchase, course),
        "isEnrolled": purchase is not None,
        "purchaseId": purchase.id if purchase else None,
        "couponCode": purchase.coupon_code if purchase else "",
        "modules": [
            {
                "title": module.title,
                "overview": module.overview,
                "lessons": [
                    {
                        "title": lesson.title,
                        "durationMinutes": lesson.duration_minutes,
                        "format": lesson.format,
                        "isPreview": lesson.is_preview,
                    }
                    for lesson in module.lessons
                ],
            }
            for module in course.modules
        ],
        "previewLessons": [
            lesson.title
            for module in course.modules
            for lesson in module.lessons
            if lesson.is_preview
        ][:3],
        "totalLessons": total_lessons,
        "campaign": serialize_campaign(campaign) if campaign else None,
    }


def serialize_comment(comment: Comment) -> dict:
    return {
        "id": comment.id,
        "content": comment.content,
        "createdAt": iso(comment.created_at),
        "author": user_summary(comment.author),
    }


def serialize_poll(poll: Poll, viewer: User) -> dict:
    counts = Counter(vote.option_key for vote in poll.votes)
    total_votes = sum(counts.values())
    user_vote = next((vote.option_key for vote in poll.votes if vote.user_id == viewer.id), None)
    options = []
    for option in poll.options or []:
        count = counts.get(option["key"], 0)
        options.append(
            {
                "key": option["key"],
                "label": option["label"],
                "votes": count,
                "percent": round((count / total_votes) * 100) if total_votes else 0,
            }
        )
    return {
        "id": poll.id,
        "question": poll.question,
        "context": poll.context,
        "createdAt": iso(poll.created_at),
        "endsAt": iso(poll.ends_at),
        "totalVotes": total_votes,
        "userVote": user_vote,
        "options": options,
    }


def serialize_post(post: Post, viewer: User) -> dict:
    return {
        "id": post.id,
        "content": post.content,
        "kind": post.kind,
        "topic": post.topic,
        "accent": post.accent,
        "mediaLabel": post.media_label,
        "createdAt": iso(post.created_at),
        "likesCount": len(post.liked_by),
        "liked": any(user.id == viewer.id for user in post.liked_by),
        "comments": [serialize_comment(comment) for comment in post.comments],
        "author": user_summary(post.author),
        "poll": serialize_poll(post.poll, viewer) if post.poll else None,
    }


def serialize_campaign(campaign: Campaign | None) -> dict | None:
    if not campaign:
        return None
    return {
        "id": campaign.id,
        "title": campaign.title,
        "subtitle": campaign.subtitle,
        "description": campaign.description,
        "badge": campaign.badge,
        "couponCode": campaign.coupon_code,
        "discountPercent": campaign.discount_percent,
        "rewardXp": campaign.reward_xp,
        "isFeatured": campaign.is_featured,
        "endsAt": iso(campaign.ends_at),
        "courseSlug": campaign.course.slug if campaign.course else None,
        "courseTitle": campaign.course.title if campaign.course else None,
        "tone": {
            "from": campaign.tone_from,
            "to": campaign.tone_to,
        },
    }


def serialize_reward(reward: Reward) -> dict:
    return {
        "id": reward.id,
        "title": reward.title,
        "description": reward.description,
        "rewardType": reward.reward_type,
        "valueLabel": reward.value_label,
        "icon": reward.icon,
        "status": reward.status,
        "earnedAt": iso(reward.earned_at),
    }


def top_students(db, limit=5):
    users = (
        db.query(User)
        .filter(User.role == "student")
        .order_by(User.xp.desc(), User.streak.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": user.id,
            "name": user.name,
            "headline": user.headline,
            "xp": user.xp,
            "streak": user.streak,
            "avatar": user_summary(user)["avatar"],
        }
        for user in users
    ]


def community_rank(db, user: User) -> int:
    students = (
        db.query(User.id)
        .filter(User.role == "student")
        .order_by(User.xp.desc(), User.streak.desc())
        .all()
    )
    ordered_ids = [item[0] for item in students]
    if user.id not in ordered_ids:
        return 0
    return ordered_ids.index(user.id) + 1


def home_payload(db, viewer: User) -> dict:
    viewer = (
        db.query(User)
        .options(
            joinedload(User.purchases)
            .joinedload(Purchase.course)
            .joinedload(Course.modules)
            .joinedload(Module.lessons),
            joinedload(User.rewards),
        )
        .filter(User.id == viewer.id)
        .one()
    )
    courses = (
        db.query(Course)
        .options(
            joinedload(Course.teacher),
            joinedload(Course.modules).joinedload(Module.lessons),
            joinedload(Course.campaigns),
            joinedload(Course.purchases),
        )
        .order_by(Course.created_at.desc())
        .all()
    )
    posts = (
        db.query(Post)
        .options(
            joinedload(Post.author),
            joinedload(Post.comments).joinedload(Comment.author),
            joinedload(Post.poll).joinedload(Poll.votes),
            joinedload(Post.liked_by),
        )
        .order_by(Post.created_at.desc())
        .limit(4)
        .all()
    )

    enrolled_course_ids = {purchase.course_id for purchase in viewer.purchases}
    continue_learning = [
        serialize_course(purchase.course, viewer)
        for purchase in sorted(viewer.purchases, key=lambda item: item.progress_percent, reverse=True)
    ][:2]
    recommendations = [
        serialize_course(course, viewer)
        for course in courses
        if course.id not in enrolled_course_ids
    ][:3]

    school_revenue = sum(purchase.price_paid for course in courses for purchase in course.purchases)
    stats = [
        {
            "label": "XP",
            "value": viewer.xp,
            "hint": "Накоплено за курсы, посты и активности",
        },
        {
            "label": "Streak",
            "value": f"{viewer.streak} days",
            "hint": "Ритм без выпадений из учебного цикла",
        },
        {
            "label": "Courses",
            "value": len(viewer.purchases) if viewer.role == "student" else len(viewer.taught_courses),
            "hint": "В работе прямо сейчас",
        },
        {
            "label": "Rank",
            "value": f"#{community_rank(db, viewer)}" if viewer.role == "student" else "School lead",
            "hint": "Позиция в weekly leaderboard",
        },
    ]
    if viewer.role == "teacher":
        stats[0] = {
            "label": "Revenue",
            "value": school_revenue,
            "hint": "Выручка по платным трекам школы",
        }
        stats[3] = {
            "label": "Posts",
            "value": len(viewer.posts),
            "hint": "Постов и анонсов от преподавателя",
        }

    recent_activity = [
        {
            "title": post.author.name,
            "description": post.content,
            "meta": post.topic,
            "createdAt": iso(post.created_at),
        }
        for post in posts[:3]
    ]
    if viewer.rewards:
        recent_activity.append(
            {
                "title": viewer.rewards[0].title,
                "description": viewer.rewards[0].description,
                "meta": viewer.rewards[0].value_label,
                "createdAt": iso(viewer.rewards[0].earned_at),
            }
        )

    quick_actions = (
        [
            {"label": "Открыть каталог", "target": "courses"},
            {"label": "Лента сообщества", "target": "community"},
            {"label": "Колесо бонусов", "target": "promotions"},
        ]
        if viewer.role == "student"
        else [
            {"label": "Смотреть курсы", "target": "courses"},
            {"label": "Аналитика школы", "target": "analytics"},
            {"label": "Лента сообщества", "target": "community"},
        ]
    )

    return {
        "profile": user_summary(viewer),
        "hero": {
            "eyebrow": "Live learning workspace",
            "title": f"Привет, {viewer.name.split()[0]}",
            "subtitle": "Мягкий light-интерфейс для курсов, роста, community и продуктовой учебной динамики.",
            "streak": viewer.streak,
            "xp": viewer.xp,
        },
        "stats": stats,
        "continueLearning": continue_learning,
        "recommendations": recommendations,
        "recentActivity": recent_activity,
        "quickActions": quick_actions,
        "leaderboard": top_students(db, limit=4),
    }


def courses_payload(db, viewer: User, search: str = "", category: str = "all", status: str = "all") -> dict:
    viewer = (
        db.query(User)
        .options(joinedload(User.purchases))
        .filter(User.id == viewer.id)
        .one()
    )
    courses = (
        db.query(Course)
        .options(
            joinedload(Course.teacher),
            joinedload(Course.modules).joinedload(Module.lessons),
            joinedload(Course.purchases),
            joinedload(Course.campaigns),
        )
        .order_by(Course.created_at.desc())
        .all()
    )
    search_lower = search.strip().lower()

    def matches(course: Course) -> bool:
        if search_lower:
            haystack = " ".join(
                [
                    course.title,
                    course.summary,
                    course.category,
                    course.teacher.name,
                ]
            ).lower()
            if search_lower not in haystack:
                return False
        if category != "all" and course.category.lower() != category.lower():
            return False
        purchase = next((item for item in viewer.purchases if item.course_id == course.id), None)
        if status == "enrolled" and purchase is None:
            return False
        if status == "discounts":
            campaign = _course_campaign(course)
            if campaign is None and course.base_discount_percent <= 0:
                return False
        if status == "new" and course.created_at < datetime(2026, 5, 1):
            return False
        return True

    filtered = [serialize_course(course, viewer) for course in courses if matches(course)]
    categories = ["all"] + sorted({course.category for course in courses})
    return {
        "items": filtered,
        "categories": categories,
        "filters": {
            "search": search,
            "category": category,
            "status": status,
        },
        "spotlight": filtered[0] if filtered else None,
    }


def community_payload(db, viewer: User) -> dict:
    posts = (
        db.query(Post)
        .options(
            joinedload(Post.author),
            joinedload(Post.comments).joinedload(Comment.author),
            joinedload(Post.poll).joinedload(Poll.votes),
            joinedload(Post.liked_by),
        )
        .order_by(Post.created_at.desc())
        .all()
    )
    polls = (
        db.query(Poll)
        .options(joinedload(Poll.votes))
        .order_by(Poll.created_at.desc())
        .all()
    )
    topic_counter = Counter(post.topic for post in posts)
    trending = [
        {"topic": topic, "count": count}
        for topic, count in topic_counter.most_common(4)
    ]
    members = top_students(db, limit=3)
    activity = [
        {
            "title": f"{len(post.liked_by)} likes",
            "description": post.content,
            "createdAt": iso(post.created_at),
        }
        for post in posts[:3]
    ]
    return {
        "posts": [serialize_post(post, viewer) for post in posts],
        "polls": [serialize_poll(poll, viewer) for poll in polls],
        "trending": trending,
        "members": members,
        "activity": activity,
    }


def analytics_payload(db, viewer: User) -> dict:
    courses = (
        db.query(Course)
        .options(
            joinedload(Course.purchases),
            joinedload(Course.modules).joinedload(Module.lessons),
        )
        .all()
    )
    posts = db.query(Post).options(joinedload(Post.comments), joinedload(Post.liked_by)).all()
    poll_votes = db.query(PollVote).all()

    month_totals = defaultdict(int)
    for course in courses:
        for purchase in course.purchases:
            key = purchase.purchased_at.strftime("%b")
            month_totals[key] += purchase.price_paid

    month_order = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
    revenue_values = [month_totals.get(month, 0) for month in month_order]

    engagement_labels = ["Posts", "Comments", "Likes", "Poll votes"]
    engagement_values = [
        len(posts),
        sum(len(post.comments) for post in posts),
        sum(len(post.liked_by) for post in posts),
        len(poll_votes),
    ]

    course_progress = []
    heatmap = []
    for course in courses:
        if course.purchases:
            average_progress = round(
                sum(purchase.progress_percent for purchase in course.purchases) / len(course.purchases)
            )
        else:
            average_progress = 0
        course_progress.append({"label": course.title, "value": average_progress})
        for module in course.modules:
            lesson_titles = {lesson.title for lesson in module.lessons}
            completion_values = []
            for purchase in course.purchases:
                completed = set(purchase.completed_lessons or [])
                if not lesson_titles:
                    completion_values.append(0)
                else:
                    completion_values.append(round(len(completed & lesson_titles) / len(lesson_titles) * 100))
            heatmap.append(
                {
                    "course": course.title,
                    "module": module.title,
                    "value": round(sum(completion_values) / len(completion_values)) if completion_values else 0,
                }
            )

    total_revenue = sum(value for value in revenue_values)
    insights = [
        "Лидирует Design Systems Sprint: сильнее всего конвертирует в продолжение обучения.",
        "Community-посты с конкретным кейсом получают больше лайков, чем общие объявления.",
        "Пиковое вовлечение держат короткие практические уроки до 45 минут.",
    ]

    summary = [
        {"label": "Revenue", "value": total_revenue, "delta": "+18% MoM"},
        {"label": "Engagement", "value": sum(engagement_values), "delta": "+11%"},
        {"label": "Avg progress", "value": round(sum(item["value"] for item in course_progress) / len(course_progress)), "delta": "steady"},
        {"label": "Live campaigns", "value": db.query(Campaign).count(), "delta": "3 active"},
    ]
    if viewer.role == "student":
        summary[0] = {"label": "Personal XP", "value": viewer.xp, "delta": "+140 this week"}
        summary[1] = {"label": "My streak", "value": viewer.streak, "delta": "best month"}

    return {
        "summary": summary,
        "revenueSeries": {"labels": month_order, "values": revenue_values},
        "engagementSeries": {"labels": engagement_labels, "values": engagement_values},
        "courseProgress": course_progress,
        "heatmap": heatmap,
        "insights": insights,
    }


def profile_payload(db, viewer: User) -> dict:
    viewer = (
        db.query(User)
        .options(
            joinedload(User.purchases).joinedload(Purchase.course).joinedload(Course.teacher),
            joinedload(User.purchases).joinedload(Purchase.course).joinedload(Course.modules).joinedload(Module.lessons),
            joinedload(User.purchases).joinedload(Purchase.course).joinedload(Course.campaigns),
            joinedload(User.purchases).joinedload(Purchase.course).joinedload(Course.purchases),
            joinedload(User.rewards),
            joinedload(User.posts),
        )
        .filter(User.id == viewer.id)
        .one()
    )
    purchases = [serialize_course(purchase.course, viewer) for purchase in viewer.purchases]
    history = []
    for purchase in viewer.purchases:
        history.append(
            {
                "title": f"Куплен курс {purchase.course.title}",
                "description": f"Оплачено: {purchase.price_paid}",
                "createdAt": iso(purchase.purchased_at),
            }
        )
    for reward in viewer.rewards[:4]:
        history.append(
            {
                "title": reward.title,
                "description": reward.description,
                "createdAt": iso(reward.earned_at),
            }
        )
    for post in viewer.posts[:3]:
        history.append(
            {
                "title": "Пост в сообществе",
                "description": post.content,
                "createdAt": iso(post.created_at),
            }
        )
    history.sort(key=lambda item: item["createdAt"] or "", reverse=True)

    return {
        "user": user_summary(viewer),
        "achievements": [serialize_reward(reward) for reward in viewer.rewards],
        "purchases": purchases,
        "history": history[:8],
        "preferences": user_summary(viewer)["preferences"],
    }


def campaigns_payload(db, viewer: User) -> dict:
    campaigns = (
        db.query(Campaign)
        .options(joinedload(Campaign.course))
        .order_by(Campaign.is_featured.desc(), Campaign.ends_at.asc())
        .all()
    )
    viewer = (
        db.query(User)
        .options(joinedload(User.rewards))
        .filter(User.id == viewer.id)
        .one()
    )
    reward_wallet = [serialize_reward(reward) for reward in viewer.rewards]
    return {
        "campaigns": [serialize_campaign(campaign) for campaign in campaigns],
        "wallet": reward_wallet,
        "leaderboard": top_students(db, limit=4),
        "wheel": {"segments": WHEEL_PRIZES},
    }
