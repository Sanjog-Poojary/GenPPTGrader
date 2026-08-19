import logging
from typing import Optional
from backend.config import get_settings

logger = logging.getLogger("hackgrade.database")

_supabase_client = None


def get_supabase_client():
    """
    Returns an initialized Supabase Client if credentials exist, or None.
    Uses environment variables via Settings (Core Invariant, AGENTS.md §7).
    """
    global _supabase_client
    if _supabase_client is not None:
        return _supabase_client

    settings = get_settings()
    if not settings.SUPABASE_URL or not (settings.SUPABASE_SERVICE_ROLE_KEY or settings.SUPABASE_ANON_KEY):
        logger.warning("Supabase credentials not configured in environment.")
        return None

    try:
        from supabase import create_client, Client
        key = settings.SUPABASE_SERVICE_ROLE_KEY or settings.SUPABASE_ANON_KEY
        _supabase_client = create_client(settings.SUPABASE_URL, key)
        logger.info("Supabase client successfully initialized.")
        return _supabase_client
    except Exception as e:
        logger.error(f"Failed to initialize Supabase client: {e}")
        return None


def is_supabase_configured() -> bool:
    """Checks if valid Supabase connection details are present."""
    settings = get_settings()
    return bool(settings.SUPABASE_URL and (settings.SUPABASE_SERVICE_ROLE_KEY or settings.SUPABASE_ANON_KEY))
