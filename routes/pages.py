from __future__ import annotations

from flask import Blueprint, redirect, render_template, url_for

from models import User
from .payloads import user_summary
from .utils import PAGE_LABELS, get_current_user, get_db, login_required_page


pages_bp = Blueprint("pages", __name__)

ALLOWED_PAGES = {"home", "courses", "community", "analytics", "promotions", "profile", "settings"}


def _demo_accounts():
    db = get_db()
    users = (
        db.query(User)
        .filter(User.email.in_(["student@interschool.demo", "teacher@interschool.demo"]))
        .order_by(User.role.asc())
        .all()
    )
    return [
        {
            "role": "Студент" if user.role == "student" else "Преподаватель",
            "name": user.name,
            "email": user.email,
            "password": "student123" if user.role == "student" else "teacher123",
        }
        for user in users
    ]


def _shell_bootstrap(user, page: str) -> dict:
    return {
        "page": page,
        "apiBase": "/api",
        "user": user_summary(user),
        "routes": {name: url_for("pages.app_page", page=name) for name in ALLOWED_PAGES},
        "logoutUrl": "/auth/logout",
    }


@pages_bp.get("/")
def root():
    if get_current_user():
        return redirect(url_for("pages.app_page", page="home"))
    return redirect(url_for("pages.login"))


@pages_bp.get("/login")
def login():
    if get_current_user():
        return redirect(url_for("pages.app_page", page="home"))
    return render_template("auth.html", active_tab="login", demo_accounts=_demo_accounts())


@pages_bp.get("/register")
def register():
    if get_current_user():
        return redirect(url_for("pages.app_page", page="home"))
    return render_template("auth.html", active_tab="register", demo_accounts=_demo_accounts())


@pages_bp.get("/app")
@login_required_page
def app_root():
    return redirect(url_for("pages.app_page", page="home"))


@pages_bp.get("/app/<page>")
@login_required_page
def app_page(page: str):
    if page not in ALLOWED_PAGES:
        return redirect(url_for("pages.app_page", page="home"))
    user = get_current_user()
    return render_template(
        "app_shell.html",
        active_page=page,
        page_title=PAGE_LABELS.get(page, "Inter School"),
        bootstrap=_shell_bootstrap(user, page),
    )
