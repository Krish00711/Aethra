import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Required environment variables
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
	raise ValueError("GROQ_API_KEY environment variable is not set. Please check your .env file.")

# Optional environment variables with defaults
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:5000")
PORT = int(os.getenv("PORT", 8000))

# CORS origins - parse comma-separated string into list
ALLOWED_ORIGINS_STR = os.getenv("ALLOWED_ORIGINS", "http://localhost:5000")
ALLOWED_ORIGINS = [origin.strip() for origin in ALLOWED_ORIGINS_STR.split(",")]

# Export all config constants
__all__ = [
	"GROQ_API_KEY",
	"BACKEND_URL",
	"PORT",
	"ALLOWED_ORIGINS",
]
