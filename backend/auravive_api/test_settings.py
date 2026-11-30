from .settings import *  # noqa: F401,F403

# Fast password hashing, used only when running tests.
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]