from collections.abc import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

DATABASE_URL = "sqlite:///./arkagreens.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_columns(table: str, column_defs: dict[str, str]) -> None:
    """Add any columns in `column_defs` (name -> SQL type/default clause)
    that don't already exist on `table`. There's no migration framework in
    this project -- `Base.metadata.create_all()` only creates missing
    tables, not missing columns on ones that already exist, so model
    changes to an existing table need this instead. Safe to call every
    startup; it's a no-op once the columns exist."""
    with engine.connect() as conn:
        existing = {row[1] for row in conn.execute(text(f"PRAGMA table_info({table})"))}
        for column, ddl in column_defs.items():
            if column not in existing:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}"))
        conn.commit()
