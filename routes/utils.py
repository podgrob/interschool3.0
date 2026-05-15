from __future__ import annotations

from functools import wraps

from flask import g, jsonify, redirect, request, session, url_for

from models import User


PAGE_LABELS = {
    "home": "Главная",
    "courses": "Курсы",
    "community": "Сообщество",
    "analytics": "Аналитика",
    "promotions": "Акции",
    "profile": "Профиль",
    "settings": "Настройки",
}

ROLE_LABELS = {
    "student": "Студент",
    "teacher": "Преподаватель",
}


def get_db():
    return g.db


def get_current_user(db=None):
    session_user_id = session.get("user_id")
    if not session_user_id:
        return None
    db = db or get_db()
    return db.get(User, session_user_id)


def set_user_session(user: User) -> None:
    session["user_id"] = user.id
    session["role"] = user.role
    session["name"] = user.name


def clear_user_session() -> None:
    session.clear()


def login_required_page(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not get_current_user():
            return redirect(url_for("pages.login"))
        return view(*args, **kwargs)

    return wrapped


def login_required_api(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not get_current_user():
            return jsonify({"ok": False, "message": "Требуется авторизация."}), 401
        return view(*args, **kwargs)

    return wrapped


def request_data():
    return request.get_json(silent=True) or request.form.to_dict()
