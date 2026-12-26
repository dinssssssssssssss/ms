import os
import sqlite3

from werkzeug.security import generate_password_hash

DATABASE_URL = os.environ.get("DATABASE_URL", "")
DB = os.path.join(os.path.dirname(__file__), "scouting_v3.db")


class PostgreSQLConnection:
    """Small SQLAlchemy adapter with sqlite-style execute/commit semantics."""

    def __init__(self, connection):
        self.connection = connection

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        if exc_type:
            self.connection.rollback()
        else:
            self.connection.commit()
        self.connection.close()

    def execute(self, sql, params=None):
        from sqlalchemy import text

        params = params or ()
        if isinstance(params, (tuple, list)):
            named = {}
            for index, value in enumerate(params):
                sql = sql.replace("?", f":p{index}", 1)
                named[f"p{index}"] = value
            params = named
        return PostgreSQLCursor(self.connection.execute(text(sql), params))

    def close(self):
        self.connection.close()


class PostgreSQLCursor:
    def __init__(self, result):
        self.result = result

    def fetchone(self):
        row = self.result.fetchone()
        return dict(row._mapping) if row else None

    def fetchall(self):
        return [dict(row._mapping) for row in self.result.fetchall()]


_engine = None


def db():
    if DATABASE_URL and DATABASE_URL.startswith("postgresql"):
        global _engine
        if _engine is None:
            from sqlalchemy import create_engine

            _engine = create_engine(DATABASE_URL, pool_pre_ping=True)
        return PostgreSQLConnection(_engine.connect())

    connection = sqlite3.connect(DB)
    connection.row_factory = sqlite3.Row
    return connection


def init():
    if DATABASE_URL and DATABASE_URL.startswith("postgresql"):
        with db() as c:
            c.execute("create table if not exists users(username text primary key, pw text, role text, name text, email text unique)")
            for column, definition in (
                ("club", "text not null default ''"),
                ("photo", "text not null default ''"),
                ("avatar_seed", "text not null default ''"),
                ("is_first_login", "boolean not null default true"),
                ("phone", "text"),
                ("birth", "text not null default ''"),
                ("sex", "text not null default ''"),
            ):
                rows = c.execute("select column_name from information_schema.columns where table_name='users'").fetchall()
                if column not in {row["column_name"] for row in rows}:
                    c.execute(f"alter table users add column {column} {definition}")
            c.execute("create table if not exists records(id serial primary key, kind text, author text, created timestamp default current_timestamp, data text)")
            c.execute("create table if not exists shares(id text primary key, data text)")
            c.execute("create table if not exists password_reset_tokens(token_hash text primary key, username text not null, expires_at timestamp not null)")
            c.execute("create table if not exists oauth_accounts(provider text not null, uid text not null, username text not null, primary key(provider, uid))")
            c.execute("create table if not exists otp_codes(phone text primary key, code_hash text not null, salt text not null, expires_at text not null, sent_at text not null, attempts integer not null default 0)")
            c.execute("create unique index if not exists users_phone_uq on users(phone) where phone is not null")
            if not c.execute("select 1 from users").fetchone():
                pw = os.environ.get("ADMIN_PASSWORD", "admin123")
                c.execute("insert into users(username,pw,role,name,is_first_login) values(?,?,?,?,?)", ("admin", generate_password_hash(pw), "admin", "Administrator", True))
        return

    with db() as c:
        c.execute("create table if not exists users(username text primary key, pw text, role text, name text)")
        columns = {row["name"] for row in c.execute("pragma table_info(users)")}
        for column, definition in (
            ("club", "text not null default ''"),
            ("photo", "text not null default ''"),
            ("avatar_seed", "text not null default ''"),
            ("email", "text"),
            ("is_first_login", "integer not null default 1"),
            ("phone", "text"),
            ("birth", "text not null default ''"),
            ("sex", "text not null default ''"),
        ):
            if column not in columns:
                c.execute(f"alter table users add column {column} {definition}")
        c.execute("create table if not exists records(id integer primary key autoincrement, kind text, author text, created text default current_timestamp, data text)")
        c.execute("create table if not exists shares(id text primary key, data text)")
        c.execute("create table if not exists password_reset_tokens(token_hash text primary key, username text not null, expires_at text not null)")
        c.execute("create table if not exists oauth_accounts(provider text not null, uid text not null, username text not null, primary key(provider, uid))")
        c.execute("create table if not exists otp_codes(phone text primary key, code_hash text not null, salt text not null, expires_at text not null, sent_at text not null, attempts integer not null default 0)")
        c.execute("create unique index if not exists users_phone_uq on users(phone) where phone is not null")
        if not c.execute("select 1 from users").fetchone():
            pw = os.environ.get("ADMIN_PASSWORD", "admin123")
            c.execute(
                "insert into users(username,pw,role,name,is_first_login) values(?,?,?,?,?)",
                ("admin", generate_password_hash(pw), "admin", "Administrator", 1),
            )
