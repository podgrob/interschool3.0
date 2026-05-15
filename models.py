from __future__ import annotations

from datetime import datetime
from pathlib import Path

from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Table,
    Text,
    create_engine,
)
from sqlalchemy.orm import declarative_base, relationship, scoped_session, sessionmaker
from werkzeug.security import generate_password_hash


BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BASE_DIR / "database.db"
DATABASE_URL = f"sqlite:///{DATABASE_PATH.as_posix()}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    future=True,
)
SessionLocal = scoped_session(
    sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)
)
Base = declarative_base()


post_likes = Table(
    "post_likes",
    Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id"), primary_key=True),
    Column("post_id", Integer, ForeignKey("posts.id"), primary_key=True),
)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    email = Column(String(200), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="student")
    headline = Column(String(200), default="")
    city = Column(String(120), default="")
    bio = Column(Text, default="")
    avatar_gradient_from = Column(String(20), default="#8fc7ff")
    avatar_gradient_to = Column(String(20), default="#b9a5ff")
    xp = Column(Integer, default=0)
    streak = Column(Integer, default=0)
    level_label = Column(String(120), default="Explorer")
    joined_at = Column(DateTime, default=datetime.utcnow)
    preferences = Column(JSON, default=dict)

    taught_courses = relationship("Course", back_populates="teacher")
    purchases = relationship("Purchase", back_populates="user", cascade="all, delete-orphan")
    posts = relationship("Post", back_populates="author", cascade="all, delete-orphan")
    comments = relationship("Comment", back_populates="author", cascade="all, delete-orphan")
    rewards = relationship(
        "Reward",
        back_populates="user",
        cascade="all, delete-orphan",
        order_by="desc(Reward.earned_at)",
    )
    poll_votes = relationship("PollVote", back_populates="user", cascade="all, delete-orphan")
    liked_posts = relationship("Post", secondary=post_likes, back_populates="liked_by")


class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True)
    slug = Column(String(140), nullable=False, unique=True, index=True)
    title = Column(String(220), nullable=False)
    summary = Column(Text, default="")
    description = Column(Text, default="")
    category = Column(String(120), default="")
    level = Column(String(120), default="")
    duration_label = Column(String(120), default="")
    price = Column(Integer, default=0)
    base_discount_percent = Column(Integer, default=0)
    rating = Column(Float, default=4.8)
    capacity = Column(Integer, default=24)
    status = Column(String(60), default="published")
    cover_emoji = Column(String(20), default="✨")
    cover_from = Column(String(20), default="#a6c7ff")
    cover_to = Column(String(20), default="#d4c4ff")
    tagline = Column(String(180), default="")
    teacher_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    teacher = relationship("User", back_populates="taught_courses")
    modules = relationship(
        "Module",
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="Module.position",
    )
    purchases = relationship("Purchase", back_populates="course", cascade="all, delete-orphan")
    campaigns = relationship("Campaign", back_populates="course", cascade="all, delete-orphan")


class Module(Base):
    __tablename__ = "modules"

    id = Column(Integer, primary_key=True)
    title = Column(String(220), nullable=False)
    overview = Column(Text, default="")
    position = Column(Integer, default=1)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)

    course = relationship("Course", back_populates="modules")
    lessons = relationship(
        "Lesson",
        back_populates="module",
        cascade="all, delete-orphan",
        order_by="Lesson.position",
    )


class Lesson(Base):
    __tablename__ = "lessons"

    id = Column(Integer, primary_key=True)
    title = Column(String(220), nullable=False)
    duration_minutes = Column(Integer, default=30)
    format = Column(String(120), default="")
    position = Column(Integer, default=1)
    is_preview = Column(Boolean, default=False)
    module_id = Column(Integer, ForeignKey("modules.id"), nullable=False)

    module = relationship("Module", back_populates="lessons")


class Poll(Base):
    __tablename__ = "polls"

    id = Column(Integer, primary_key=True)
    question = Column(String(240), nullable=False)
    context = Column(String(240), default="")
    options = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)
    ends_at = Column(DateTime, nullable=False)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    author = relationship("User")
    post = relationship("Post", back_populates="poll", uselist=False)
    votes = relationship("PollVote", back_populates="poll", cascade="all, delete-orphan")


class PollVote(Base):
    __tablename__ = "poll_votes"

    id = Column(Integer, primary_key=True)
    poll_id = Column(Integer, ForeignKey("polls.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    option_key = Column(String(80), nullable=False)
    voted_at = Column(DateTime, default=datetime.utcnow)

    poll = relationship("Poll", back_populates="votes")
    user = relationship("User", back_populates="poll_votes")


class Post(Base):
    __tablename__ = "posts"

    id = Column(Integer, primary_key=True)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(Text, nullable=False)
    kind = Column(String(40), default="update")
    topic = Column(String(80), default="general")
    accent = Column(String(20), default="#9fc4ff")
    media_label = Column(String(120), default="")
    poll_id = Column(Integer, ForeignKey("polls.id"))
    created_at = Column(DateTime, default=datetime.utcnow)

    author = relationship("User", back_populates="posts")
    poll = relationship("Poll", back_populates="post", uselist=False)
    comments = relationship(
        "Comment",
        back_populates="post",
        cascade="all, delete-orphan",
        order_by="Comment.created_at",
    )
    liked_by = relationship("User", secondary=post_likes, back_populates="liked_posts")


class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True)
    post_id = Column(Integer, ForeignKey("posts.id"), nullable=False)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    post = relationship("Post", back_populates="comments")
    author = relationship("User", back_populates="comments")


class Campaign(Base):
    __tablename__ = "campaigns"

    id = Column(Integer, primary_key=True)
    title = Column(String(220), nullable=False)
    subtitle = Column(String(220), default="")
    description = Column(Text, default="")
    badge = Column(String(80), default="")
    coupon_code = Column(String(80), default="")
    discount_percent = Column(Integer, default=0)
    reward_xp = Column(Integer, default=0)
    tone_from = Column(String(20), default="#dcecff")
    tone_to = Column(String(20), default="#efe6ff")
    is_featured = Column(Boolean, default=False)
    ends_at = Column(DateTime, nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"))

    course = relationship("Course", back_populates="campaigns")


class Purchase(Base):
    __tablename__ = "purchases"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    price_paid = Column(Integer, default=0)
    coupon_code = Column(String(80), default="")
    progress_percent = Column(Integer, default=0)
    completed_lessons = Column(JSON, default=list)
    status = Column(String(80), default="active")
    purchased_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="purchases")
    course = relationship("Course", back_populates="purchases")


class Reward(Base):
    __tablename__ = "rewards"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(220), nullable=False)
    description = Column(Text, default="")
    reward_type = Column(String(80), default="achievement")
    value_label = Column(String(120), default="")
    icon = Column(String(80), default="spark")
    status = Column(String(80), default="claimed")
    earned_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="rewards")


def bootstrap_database() -> None:
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        existing_user = db.query(User.id).first()
        if existing_user:
            return
        seed_database(db)
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def seed_database(db) -> None:
    teacher = User(
        name="Марина Волкова",
        email="teacher@interschool.demo",
        password_hash=generate_password_hash("teacher123"),
        role="teacher",
        headline="Academic Product Lead",
        city="Кызылорда",
        bio="Собираю модули, которые ощущаются как сильный digital-продукт: много практики, аналитики и командного импульса.",
        avatar_gradient_from="#8dc6ff",
        avatar_gradient_to="#9ef2da",
        xp=4120,
        streak=21,
        level_label="School Architect",
        joined_at=datetime(2026, 4, 10, 10, 30),
        preferences={
            "sidebarCollapsed": False,
            "emailUpdates": True,
            "focusReminders": True,
            "communityDigest": True,
            "accent": "ocean",
        },
    )

    alina = User(
        name="Алина Турсын",
        email="student@interschool.demo",
        password_hash=generate_password_hash("student123"),
        role="student",
        headline="10 класс • digital track",
        city="Кызылорда",
        bio="Собираю портфолио, люблю проектные разборы и ищу интерфейсы, которые хочется пересматривать.",
        avatar_gradient_from="#b6d7ff",
        avatar_gradient_to="#d7c4ff",
        xp=1680,
        streak=9,
        level_label="Momentum Learner",
        joined_at=datetime(2026, 4, 28, 9, 10),
        preferences={
            "sidebarCollapsed": False,
            "emailUpdates": True,
            "focusReminders": True,
            "communityDigest": False,
            "accent": "lavender",
        },
    )

    nika = User(
        name="Ника Егорова",
        email="nika@interschool.demo",
        password_hash=generate_password_hash("nika123"),
        role="student",
        headline="Visual storytelling",
        city="Астана",
        bio="Ищу баланс между сильной подачей и понятной структурой. Очень люблю быстрые обратные связи.",
        avatar_gradient_from="#9fe7da",
        avatar_gradient_to="#c9d8ff",
        xp=2410,
        streak=15,
        level_label="Top Contributor",
        joined_at=datetime(2026, 4, 14, 12, 40),
        preferences={
            "sidebarCollapsed": True,
            "emailUpdates": True,
            "focusReminders": False,
            "communityDigest": True,
            "accent": "mint",
        },
    )

    timur = User(
        name="Тимур Сабитов",
        email="timur@interschool.demo",
        password_hash=generate_password_hash("timur123"),
        role="student",
        headline="Data track",
        city="Шымкент",
        bio="Люблю аккуратные цифры, ясные отчеты и проекты, где данные превращаются в убедительную историю.",
        avatar_gradient_from="#c2dcff",
        avatar_gradient_to="#95f0d0",
        xp=2140,
        streak=12,
        level_label="Insight Builder",
        joined_at=datetime(2026, 4, 19, 8, 20),
        preferences={
            "sidebarCollapsed": False,
            "emailUpdates": False,
            "focusReminders": True,
            "communityDigest": True,
            "accent": "sky",
        },
    )

    db.add_all([teacher, alina, nika, timur])
    db.flush()

    courses = [
        Course(
            slug="design-systems-sprint",
            title="Design Systems Sprint",
            summary="От визуального ритма до дорогого SaaS-интерфейса: собираем дизайн-мышление в живую систему.",
            description="Курс про структуру экрана, типографику, карточки, UX-ритм и продуктовые решения, которые ощущаются свежо и уверенно.",
            category="Дизайн",
            level="Middle Start",
            duration_label="6 недель",
            price=12900,
            base_discount_percent=10,
            rating=4.9,
            capacity=32,
            cover_emoji="✦",
            cover_from="#bcd9ff",
            cover_to="#d5c2ff",
            tagline="Visual product energy",
            teacher=teacher,
            created_at=datetime(2026, 4, 24, 9, 0),
            modules=[
                Module(
                    title="Скелет интерфейса",
                    overview="Разбираем структуру, иерархию и маршрут внимания.",
                    position=1,
                    lessons=[
                        Lesson(title="User flow без шума", duration_minutes=42, format="Воркшоп", position=1, is_preview=True),
                        Lesson(title="Каркас hero-секции", duration_minutes=36, format="Практика", position=2, is_preview=True),
                        Lesson(title="Ритм карточек и сетка", duration_minutes=44, format="Разбор", position=3),
                    ],
                ),
                Module(
                    title="Светлая эстетика продукта",
                    overview="Собираем премиальный light UI, градиенты и типографику.",
                    position=2,
                    lessons=[
                        Lesson(title="Pastel palette без кислотности", duration_minutes=38, format="Лекция", position=1),
                        Lesson(title="Glassmorphism на светлом фоне", duration_minutes=33, format="Практика", position=2),
                        Lesson(title="Дорогая микроанимация", duration_minutes=40, format="Студия", position=3),
                    ],
                ),
            ],
        ),
        Course(
            slug="data-storytelling-lab",
            title="Data Storytelling Lab",
            summary="Учим превращать сырые цифры в clean-аналитику, которую хочется показывать команде и инвесторам.",
            description="От таблиц и чистки данных до понятных визуализаций, narrative-отчетов и аналитических привычек внутри команды.",
            category="Аналитика",
            level="Data Track",
            duration_label="5 недель",
            price=14500,
            base_discount_percent=15,
            rating=4.8,
            capacity=28,
            cover_emoji="◌",
            cover_from="#bde8ff",
            cover_to="#b6f0da",
            tagline="Data with product taste",
            teacher=teacher,
            created_at=datetime(2026, 4, 27, 9, 0),
            modules=[
                Module(
                    title="Ясная статистика",
                    overview="Чистим данные, строим основу отчета и ищем главный сигнал.",
                    position=1,
                    lessons=[
                        Lesson(title="Разметка набора данных", duration_minutes=48, format="Лаборатория", position=1, is_preview=True),
                        Lesson(title="Метрики, которым доверяют", duration_minutes=40, format="Разбор", position=2),
                        Lesson(title="Диаграмма без визуального шума", duration_minutes=37, format="Практика", position=3),
                    ],
                ),
                Module(
                    title="Narrative dashboard",
                    overview="Учим дашборд говорить человеческим языком.",
                    position=2,
                    lessons=[
                        Lesson(title="Story arc для аналитики", duration_minutes=32, format="Лекция", position=1),
                        Lesson(title="Комбинация line и bar chart", duration_minutes=41, format="Практика", position=2),
                        Lesson(title="Выводы, которые ведут к действию", duration_minutes=35, format="Разбор", position=3),
                    ],
                ),
            ],
        ),
        Course(
            slug="creator-speaking-studio",
            title="Creator Speaking Studio",
            summary="Готовим голос, подачу и уверенный питч для учебных, карьерных и community-выступлений.",
            description="Курс с короткими спринтами по речи, энергии выхода, структуре выступления и мягкой работе с волнением.",
            category="Выступления",
            level="Live Confidence",
            duration_label="4 недели",
            price=9800,
            base_discount_percent=0,
            rating=4.7,
            capacity=36,
            cover_emoji="✺",
            cover_from="#ffd7e6",
            cover_to="#d7d2ff",
            tagline="Pitch with calm energy",
            teacher=teacher,
            created_at=datetime(2026, 5, 1, 9, 0),
            modules=[
                Module(
                    title="Подача без зажима",
                    overview="Уверенное начало, опора и живой темп.",
                    position=1,
                    lessons=[
                        Lesson(title="Старт без суеты", duration_minutes=30, format="Практика", position=1, is_preview=True),
                        Lesson(title="Голос и паузы", duration_minutes=32, format="Тренинг", position=2),
                        Lesson(title="Финальный акцент", duration_minutes=27, format="Разбор", position=3),
                    ],
                ),
                Module(
                    title="Питч и защита идеи",
                    overview="Структура короткого выступления и работа с реакцией аудитории.",
                    position=2,
                    lessons=[
                        Lesson(title="Питч на 90 секунд", duration_minutes=29, format="Практика", position=1),
                        Lesson(title="Ответы на сложные вопросы", duration_minutes=34, format="Разбор", position=2),
                        Lesson(title="Мини-demo day", duration_minutes=40, format="Защита", position=3),
                    ],
                ),
            ],
        ),
        Course(
            slug="product-focus-playbook",
            title="Product Focus Playbook",
            summary="Мини-программа по приоритизации, дорожной карте и спокойному управлению хаосом внутри команды.",
            description="Практический курс для тех, кто хочет мыслить как продакт: через сигналы, гипотезы, фокус и мягкое лидерство.",
            category="Продакт",
            level="Team Builder",
            duration_label="3 недели",
            price=8900,
            base_discount_percent=5,
            rating=4.6,
            capacity=24,
            cover_emoji="⌘",
            cover_from="#d0e6ff",
            cover_to="#c8f4df",
            tagline="Focus beats overload",
            teacher=teacher,
            created_at=datetime(2026, 5, 6, 14, 0),
            modules=[
                Module(
                    title="Signal over noise",
                    overview="Приоритизация задач и карта пользовательского эффекта.",
                    position=1,
                    lessons=[
                        Lesson(title="Быстрый impact scan", duration_minutes=31, format="Спринт", position=1, is_preview=True),
                        Lesson(title="Feature triage", duration_minutes=35, format="Практика", position=2),
                    ],
                ),
                Module(
                    title="Roadmap без перегруза",
                    overview="Собираем дорожную карту, которая дышит.",
                    position=2,
                    lessons=[
                        Lesson(title="Quarter planning", duration_minutes=42, format="Студия", position=1),
                        Lesson(title="Stakeholder sync", duration_minutes=28, format="Разбор", position=2),
                    ],
                ),
            ],
        ),
    ]

    db.add_all(courses)
    db.flush()

    design_course = next(course for course in courses if course.slug == "design-systems-sprint")
    analytics_course = next(course for course in courses if course.slug == "data-storytelling-lab")
    speaking_course = next(course for course in courses if course.slug == "creator-speaking-studio")
    product_course = next(course for course in courses if course.slug == "product-focus-playbook")

    poll_one = Poll(
        question="Какой формат следующего community event самый желанный?",
        context="Планируем субботний слот для студентов и преподавателей.",
        options=[
            {"key": "demo-day", "label": "Mini demo day"},
            {"key": "critique", "label": "Live critique"},
            {"key": "career", "label": "Career clinic"},
        ],
        created_at=datetime(2026, 5, 10, 11, 0),
        ends_at=datetime(2026, 5, 24, 20, 0),
        author=teacher,
    )
    poll_two = Poll(
        question="Какой бонус хочется видеть в следующей акции?",
        context="Собираем механику для кампании конца месяца.",
        options=[
            {"key": "coupon", "label": "Купон на курс"},
            {"key": "xp", "label": "XP boost"},
            {"key": "mentoring", "label": "Mentor session"},
        ],
        created_at=datetime(2026, 5, 12, 13, 0),
        ends_at=datetime(2026, 5, 28, 20, 0),
        author=teacher,
    )

    db.add_all([poll_one, poll_two])
    db.flush()

    posts = [
        Post(
            author=teacher,
            content="Открыли новый блок по light SaaS UI. Внутри много практики по композиции, hover-сценариям и мягкой глубине интерфейса.",
            kind="announcement",
            topic="design",
            accent="#aacfff",
            media_label="New module",
            created_at=datetime(2026, 5, 14, 9, 30),
        ),
        Post(
            author=alina,
            content="Завершила второй модуль по дизайну и наконец собрала экран, который не хочется переписывать на следующий день.",
            kind="win",
            topic="portfolio",
            accent="#d1c2ff",
            media_label="Student win",
            created_at=datetime(2026, 5, 14, 15, 15),
        ),
        Post(
            author=nika,
            content="Кто идет на разбор visual storytelling? Хочу потом собрать мини-группу и пройтись по нашим hero-блокам вместе.",
            kind="question",
            topic="community",
            accent="#b9f0da",
            created_at=datetime(2026, 5, 13, 18, 20),
            poll=poll_one,
        ),
        Post(
            author=timur,
            content="В аналитике сработало правило: если диаграмма не объясняется одним предложением, значит мы еще не нашли главную мысль.",
            kind="insight",
            topic="analytics",
            accent="#b7deff",
            created_at=datetime(2026, 5, 12, 20, 5),
            poll=poll_two,
        ),
    ]

    db.add_all(posts)
    db.flush()

    purchases = [
        Purchase(
            user=alina,
            course=design_course,
            price_paid=10965,
            coupon_code="WAVE15",
            progress_percent=58,
            completed_lessons=[
                "User flow без шума",
                "Каркас hero-секции",
                "Ритм карточек и сетка",
            ],
            purchased_at=datetime(2026, 5, 3, 16, 15),
        ),
        Purchase(
            user=nika,
            course=design_course,
            price_paid=12900,
            coupon_code="",
            progress_percent=82,
            completed_lessons=[
                "User flow без шума",
                "Каркас hero-секции",
                "Ритм карточек и сетка",
                "Pastel palette без кислотности",
                "Glassmorphism на светлом фоне",
            ],
            purchased_at=datetime(2026, 4, 25, 12, 0),
        ),
        Purchase(
            user=nika,
            course=speaking_course,
            price_paid=9800,
            coupon_code="",
            progress_percent=46,
            completed_lessons=[
                "Старт без суеты",
                "Голос и паузы",
            ],
            purchased_at=datetime(2026, 5, 1, 14, 0),
        ),
        Purchase(
            user=timur,
            course=analytics_course,
            price_paid=12325,
            coupon_code="WAVE15",
            progress_percent=54,
            completed_lessons=[
                "Разметка набора данных",
                "Метрики, которым доверяют",
                "Диаграмма без визуального шума",
            ],
            purchased_at=datetime(2026, 5, 4, 15, 25),
        ),
        Purchase(
            user=alina,
            course=product_course,
            price_paid=8455,
            coupon_code="FOCUS5",
            progress_percent=12,
            completed_lessons=["Быстрый impact scan"],
            purchased_at=datetime(2026, 5, 9, 17, 45),
        ),
    ]
    db.add_all(purchases)

    campaigns = [
        Campaign(
            title="Spring Wave",
            subtitle="Скидка на продуктовые и аналитические треки",
            description="Промо для тех, кто берет второй курс и хочет сохранить темп после первого сильного рывка.",
            badge="Featured",
            coupon_code="WAVE15",
            discount_percent=15,
            reward_xp=180,
            tone_from="#dcecff",
            tone_to="#e9dcff",
            is_featured=True,
            ends_at=datetime(2026, 5, 30, 23, 59),
            course=analytics_course,
        ),
        Campaign(
            title="Focus Pack",
            subtitle="Мягкий вход в продуктовый трек",
            description="Небольшая скидка и бонусные XP для тех, кто хочет перейти от хаоса к управляемому roadmap.",
            badge="XP Bonus",
            coupon_code="FOCUS5",
            discount_percent=5,
            reward_xp=120,
            tone_from="#dff5ec",
            tone_to="#d8e8ff",
            is_featured=False,
            ends_at=datetime(2026, 5, 27, 23, 59),
            course=product_course,
        ),
        Campaign(
            title="Pitch Weekend",
            subtitle="Субботний слот для смелой подачи",
            description="Бонус к speaking-треку: быстрый mentor review и легкий вход в live-сессию.",
            badge="Live",
            coupon_code="VOICE10",
            discount_percent=10,
            reward_xp=90,
            tone_from="#ffe5ef",
            tone_to="#ece3ff",
            is_featured=True,
            ends_at=datetime(2026, 5, 22, 23, 59),
            course=speaking_course,
        ),
    ]
    db.add_all(campaigns)

    rewards = [
        Reward(
            user=alina,
            title="Streak Pulse",
            description="9 дней без выпадения из ритма.",
            reward_type="achievement",
            value_label="+90 XP",
            icon="spark",
            status="claimed",
            earned_at=datetime(2026, 5, 14, 21, 0),
        ),
        Reward(
            user=alina,
            title="Mentor coupon",
            description="Бонус на следующий курс после первого product-спринта.",
            reward_type="coupon",
            value_label="10% off",
            icon="ticket",
            status="available",
            earned_at=datetime(2026, 5, 11, 13, 40),
        ),
        Reward(
            user=nika,
            title="Community Voice",
            description="Самый теплый комментарий недели в design-треде.",
            reward_type="achievement",
            value_label="Badge",
            icon="bolt",
            status="claimed",
            earned_at=datetime(2026, 5, 13, 18, 45),
        ),
        Reward(
            user=timur,
            title="Insight Builder",
            description="Сильный аналитический вывод недели.",
            reward_type="achievement",
            value_label="+120 XP",
            icon="chart",
            status="claimed",
            earned_at=datetime(2026, 5, 12, 20, 20),
        ),
    ]
    db.add_all(rewards)

    comments = [
        Comment(
            post=posts[0],
            author=alina,
            content="Очень жду блок про hover-сцены. Хочется наконец перестать бояться пустоты на экране.",
            created_at=datetime(2026, 5, 14, 10, 5),
        ),
        Comment(
            post=posts[1],
            author=teacher,
            content="Экран уже выглядит собранно. В следующем ревью дожмем ритм и визуальный баланс.",
            created_at=datetime(2026, 5, 14, 16, 2),
        ),
        Comment(
            post=posts[2],
            author=timur,
            content="Я точно иду, особенно если будет секция про storytelling в аналитике.",
            created_at=datetime(2026, 5, 13, 18, 42),
        ),
        Comment(
            post=posts[3],
            author=nika,
            content="Это правило хочется повесить над каждым дашбордом.",
            created_at=datetime(2026, 5, 12, 20, 14),
        ),
    ]
    db.add_all(comments)

    posts[0].liked_by.extend([alina, timur])
    posts[1].liked_by.extend([teacher, nika])
    posts[2].liked_by.extend([alina, teacher])
    posts[3].liked_by.extend([nika, alina])

    poll_votes = [
        PollVote(poll=poll_one, user=alina, option_key="critique", voted_at=datetime(2026, 5, 13, 19, 0)),
        PollVote(poll=poll_one, user=timur, option_key="career", voted_at=datetime(2026, 5, 13, 20, 0)),
        PollVote(poll=poll_one, user=teacher, option_key="demo-day", voted_at=datetime(2026, 5, 14, 8, 0)),
        PollVote(poll=poll_two, user=alina, option_key="coupon", voted_at=datetime(2026, 5, 12, 20, 40)),
        PollVote(poll=poll_two, user=nika, option_key="mentoring", voted_at=datetime(2026, 5, 12, 21, 10)),
    ]
    db.add_all(poll_votes)
