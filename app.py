from pathlib import Path

from flask import Flask, g

from models import SessionLocal, bootstrap_database
from routes import register_blueprints


BASE_DIR = Path(__file__).resolve().parent


def create_app() -> Flask:
    app = Flask(
        __name__,
        template_folder=str(BASE_DIR / "templates"),
        static_folder=str(BASE_DIR / "static"),
    )
    app.config["SECRET_KEY"] = "inter-school-dev-secret"
    app.config["APP_NAME"] = "Inter School"

    bootstrap_database()

    @app.before_request
    def open_database_session() -> None:
        g.db = SessionLocal()

    @app.teardown_request
    def close_database_session(_error=None) -> None:
        db = getattr(g, "db", None)
        if db is not None:
            db.close()

    register_blueprints(app)
    return app


app = create_app()


if __name__ == "__main__":
    app.run(debug=True)
