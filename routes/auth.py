from __future__ import annotations

from flask import Blueprint, jsonify
from werkzeug.security import check_password_hash, generate_password_hash

from models import User
from .utils import clear_user_session, get_db, request_data, set_user_session


auth_bp = Blueprint("auth", __name__, url_prefix="/auth")


@auth_bp.post("/login")
def login():
    payload = request_data()
    email = (payload.get("email") or "").strip().lower()
    password = (payload.get("password") or "").strip()

    if not email or not password:
        return jsonify({"ok": False, "message": "Заполните email и пароль."}), 400

    db = get_db()
    user = db.query(User).filter(User.email == email).first()
    if user is None or not check_password_hash(user.password_hash, password):
        return jsonify({"ok": False, "message": "Неверный email или пароль."}), 401

    set_user_session(user)
    return jsonify({"ok": True, "redirect": "/app/home"})


@auth_bp.post("/register")
def register():
    payload = request_data()
    name = (payload.get("name") or "").strip()
    email = (payload.get("email") or "").strip().lower()
    password = (payload.get("password") or "").strip()
    role = (payload.get("role") or "student").strip().lower()

    if len(name) < 2:
        return jsonify({"ok": False, "message": "Имя должно быть не короче 2 символов."}), 400
    if "@" not in email:
        return jsonify({"ok": False, "message": "Укажите корректный email."}), 400
    if len(password) < 6:
        return jsonify({"ok": False, "message": "Пароль должен быть не короче 6 символов."}), 400
    if role not in {"student", "teacher"}:
        role = "student"

    db = get_db()
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        return jsonify({"ok": False, "message": "Пользователь с таким email уже существует."}), 409

    user = User(
        name=name,
        email=email,
        password_hash=generate_password_hash(password),
        role=role,
        headline="Новый участник Inter School" if role == "student" else "Новый преподаватель Inter School",
        city="Remote",
        bio="Профиль можно дополнить позже в настройках.",
        avatar_gradient_from="#bcd8ff",
        avatar_gradient_to="#d8c3ff",
        xp=120 if role == "student" else 500,
        streak=1,
        level_label="Fresh Start" if role == "student" else "New Mentor",
        preferences={
            "sidebarCollapsed": False,
            "emailUpdates": True,
            "focusReminders": True,
            "communityDigest": True,
            "accent": "ocean",
        },
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    set_user_session(user)
    return jsonify({"ok": True, "redirect": "/app/home"})


@auth_bp.post("/logout")
def logout():
    clear_user_session()
    return jsonify({"ok": True, "redirect": "/login"})
