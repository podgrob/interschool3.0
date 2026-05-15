from __future__ import annotations

import random
from datetime import datetime

from flask import Blueprint, jsonify, request
from sqlalchemy.orm import joinedload

from models import Campaign, Comment, Course, Module, Poll, PollVote, Post, Purchase, Reward, User
from .payloads import (
    WHEEL_PRIZES,
    analytics_payload,
    campaigns_payload,
    community_payload,
    courses_payload,
    home_payload,
    profile_payload,
    serialize_course,
)
from .utils import get_current_user, get_db, login_required_api, request_data


api_bp = Blueprint("api", __name__, url_prefix="/api")


@api_bp.get("/home")
@login_required_api
def get_home():
    return jsonify({"ok": True, "data": home_payload(get_db(), get_current_user())})


@api_bp.get("/courses")
@login_required_api
def get_courses():
    payload = courses_payload(
        get_db(),
        get_current_user(),
        search=request.args.get("search", ""),
        category=request.args.get("category", "all"),
        status=request.args.get("status", "all"),
    )
    return jsonify({"ok": True, "data": payload})


@api_bp.post("/purchase")
@login_required_api
def purchase_course():
    db = get_db()
    user = get_current_user(db)
    if user.role != "student":
        return jsonify({"ok": False, "message": "Покупка доступна только студентам."}), 403

    payload = request_data()
    course_slug = (payload.get("course_slug") or "").strip()
    coupon_code = (payload.get("coupon_code") or "").strip().upper()

    course = (
        db.query(Course)
        .options(
            joinedload(Course.teacher),
            joinedload(Course.modules).joinedload(Module.lessons),
            joinedload(Course.campaigns),
            joinedload(Course.purchases),
        )
        .filter(Course.slug == course_slug)
        .first()
    )
    if course is None:
        return jsonify({"ok": False, "message": "Курс не найден."}), 404

    already_bought = db.query(Purchase).filter(Purchase.user_id == user.id, Purchase.course_id == course.id).first()
    if already_bought:
        return jsonify({"ok": False, "message": "Вы уже записаны на этот курс."}), 409

    matched_campaign = None
    if coupon_code:
        matched_campaign = (
            db.query(Campaign)
            .filter(Campaign.coupon_code == coupon_code, Campaign.course_id == course.id)
            .first()
        )
        if matched_campaign is None:
            return jsonify({"ok": False, "message": "Промокод не найден для этого курса."}), 404
    else:
        matched_campaign = max(course.campaigns, key=lambda item: item.discount_percent, default=None)

    discount_percent = max(course.base_discount_percent, matched_campaign.discount_percent if matched_campaign else 0)
    final_price = int(course.price * (100 - discount_percent) / 100)

    purchase = Purchase(
        user_id=user.id,
        course_id=course.id,
        price_paid=final_price,
        coupon_code=coupon_code,
        progress_percent=0,
        completed_lessons=[],
        status="active",
        purchased_at=datetime.utcnow(),
    )
    user.xp += 120
    db.add(purchase)
    db.add(
        Reward(
            user_id=user.id,
            title="New course unlocked",
            description=f"Открыт курс {course.title}.",
            reward_type="achievement",
            value_label="+120 XP",
            icon="spark",
            status="claimed",
            earned_at=datetime.utcnow(),
        )
    )
    db.commit()
    db.refresh(user)
    db.refresh(course)
    return jsonify(
        {
            "ok": True,
            "message": "Курс добавлен в ваш learning flow.",
            "data": {
                "course": serialize_course(course, user),
                "xp": user.xp,
            },
        }
    )


@api_bp.get("/posts")
@login_required_api
def get_posts():
    return jsonify({"ok": True, "data": community_payload(get_db(), get_current_user())})


@api_bp.post("/posts")
@login_required_api
def create_post():
    db = get_db()
    user = get_current_user(db)
    payload = request_data()
    content = (payload.get("content") or "").strip()
    topic = (payload.get("topic") or "general").strip().lower()
    kind = (payload.get("kind") or "update").strip().lower()

    if len(content) < 8:
        return jsonify({"ok": False, "message": "Пост должен содержать хотя бы 8 символов."}), 400

    accent_map = {
        "design": "#c5d7ff",
        "analytics": "#bfead9",
        "community": "#dbcfff",
        "portfolio": "#ffd7e7",
        "general": "#cfe4ff",
    }
    post = Post(
        author_id=user.id,
        content=content,
        topic=topic,
        kind=kind,
        accent=accent_map.get(topic, "#cfe4ff"),
        created_at=datetime.utcnow(),
    )
    db.add(post)
    user.xp += 35
    db.commit()
    return jsonify({"ok": True, "message": "Пост опубликован."})


@api_bp.post("/posts/<int:post_id>/like")
@login_required_api
def toggle_like(post_id: int):
    db = get_db()
    user = get_current_user(db)
    post = db.query(Post).options(joinedload(Post.liked_by)).filter(Post.id == post_id).first()
    if post is None:
        return jsonify({"ok": False, "message": "Пост не найден."}), 404

    liked = next((item for item in post.liked_by if item.id == user.id), None)
    if liked:
        post.liked_by.remove(liked)
        action = "removed"
    else:
        post.liked_by.append(user)
        action = "added"
    db.commit()
    return jsonify({"ok": True, "data": {"action": action, "likesCount": len(post.liked_by)}})


@api_bp.post("/posts/<int:post_id>/comments")
@login_required_api
def add_comment(post_id: int):
    db = get_db()
    user = get_current_user(db)
    post = db.get(Post, post_id)
    if post is None:
        return jsonify({"ok": False, "message": "Пост не найден."}), 404

    payload = request_data()
    content = (payload.get("content") or "").strip()
    if len(content) < 2:
        return jsonify({"ok": False, "message": "Комментарий слишком короткий."}), 400

    db.add(Comment(post_id=post.id, author_id=user.id, content=content, created_at=datetime.utcnow()))
    user.xp += 15
    db.commit()
    return jsonify({"ok": True, "message": "Комментарий добавлен."})


@api_bp.post("/polls/<int:poll_id>/vote")
@login_required_api
def vote_poll(poll_id: int):
    db = get_db()
    user = get_current_user(db)
    poll = db.query(Poll).options(joinedload(Poll.votes)).filter(Poll.id == poll_id).first()
    if poll is None:
        return jsonify({"ok": False, "message": "Опрос не найден."}), 404

    payload = request_data()
    option_key = (payload.get("option_key") or "").strip()
    valid_options = {option["key"] for option in poll.options or []}
    if option_key not in valid_options:
        return jsonify({"ok": False, "message": "Некорректный вариант ответа."}), 400

    existing_vote = db.query(PollVote).filter(PollVote.poll_id == poll.id, PollVote.user_id == user.id).first()
    if existing_vote:
        existing_vote.option_key = option_key
        existing_vote.voted_at = datetime.utcnow()
    else:
        db.add(PollVote(poll_id=poll.id, user_id=user.id, option_key=option_key, voted_at=datetime.utcnow()))
        user.xp += 12
    db.commit()
    return jsonify({"ok": True, "message": "Голос сохранен."})


@api_bp.get("/profile")
@login_required_api
def get_profile():
    return jsonify({"ok": True, "data": profile_payload(get_db(), get_current_user())})


@api_bp.patch("/profile")
@login_required_api
def update_profile():
    db = get_db()
    user = get_current_user(db)
    payload = request.get_json(silent=True) or {}

    headline = payload.get("headline")
    bio = payload.get("bio")
    if isinstance(headline, str):
        user.headline = headline.strip()[:200]
    if isinstance(bio, str):
        user.bio = bio.strip()[:600]

    preferences = user.preferences or {}
    incoming_preferences = payload.get("preferences") or {}
    for key in ["sidebarCollapsed", "emailUpdates", "focusReminders", "communityDigest", "accent"]:
        if key in incoming_preferences:
            preferences[key] = incoming_preferences[key]
    user.preferences = preferences
    db.commit()
    db.refresh(user)
    return jsonify({"ok": True, "message": "Профиль обновлен.", "data": profile_payload(db, user)})


@api_bp.get("/analytics")
@login_required_api
def get_analytics():
    return jsonify({"ok": True, "data": analytics_payload(get_db(), get_current_user())})


@api_bp.get("/campaigns")
@login_required_api
def get_campaigns():
    return jsonify({"ok": True, "data": campaigns_payload(get_db(), get_current_user())})


@api_bp.post("/rewards/spin")
@login_required_api
def spin_rewards():
    db = get_db()
    user = get_current_user(db)
    today = datetime.utcnow().date()
    last_spin = (
        db.query(Reward)
        .filter(Reward.user_id == user.id, Reward.reward_type == "raffle")
        .order_by(Reward.earned_at.desc())
        .first()
    )
    if last_spin and last_spin.earned_at.date() == today:
        return jsonify({"ok": False, "message": "Колесо уже крутилось сегодня. Возвращайтесь завтра."}), 429

    prize_index = random.randrange(len(WHEEL_PRIZES))
    prize = WHEEL_PRIZES[prize_index]

    if prize["reward_type"] == "xp":
        user.xp += 900
    elif prize["reward_type"] == "streak":
        user.streak += 2

    reward = Reward(
        user_id=user.id,
        title=prize["title"],
        description=prize["description"],
        reward_type="raffle",
        value_label=prize["value_label"],
        icon=prize["icon"],
        status="claimed",
        earned_at=datetime.utcnow(),
    )
    db.add(reward)
    db.commit()
    return jsonify(
        {
            "ok": True,
            "message": f"Выпал приз: {prize['title']}.",
            "data": {
                "index": prize_index,
                "prize": prize,
                "profile": {"xp": user.xp, "streak": user.streak},
            },
        }
    )
