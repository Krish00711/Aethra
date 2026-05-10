from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
import logging

from app.config import ALLOWED_ORIGINS
from app.routes.workout import router as workout_router
from app.routes.diet import router as diet_router
from app.routes.form import router as form_router
from app.routes.predict import router as predict_router
from app.routes.review import router as review_router
from app.routes.chat import router as chat_router

logger = logging.getLogger(__name__)

app = FastAPI(
    title="Aethra AI Service",
    version="1.0.0",
    description="AI-powered fitness analysis and generation service for Aethra platform"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers with /ai prefix
app.include_router(workout_router, prefix="/ai")
app.include_router(diet_router, prefix="/ai")
app.include_router(form_router, prefix="/ai")
app.include_router(predict_router, prefix="/ai")
app.include_router(review_router, prefix="/ai")
app.include_router(chat_router, prefix="/ai")


@app.get("/health")
def health_check():
	"""Health check endpoint for service availability"""
	return {
		"status": "ok",
		"service": "aethra-ai",
	}


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
	"""Global exception handler for all unhandled errors"""
	logger.error(f"Global exception: {exc}", exc_info=True)
	return JSONResponse(
		status_code=500,
		content={
			"success": False,
			"message": str(exc) or "Internal server error",
		},
	)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request, exc):
	"""Handle validation errors with structured response"""
	return JSONResponse(
		status_code=422,
		content={
			"success": False,
			"message": "Validation error",
			"errors": exc.errors(),
		},
	)


@app.get("/")
def root():
	"""Root endpoint - API information"""
	return {
		"success": True,
		"message": "Aethra AI Service is running",
		"version": "1.0.0",
		"endpoints": {
			"health": "/health",
			"workout": "/ai/generate-workout",
			"diet": "/ai/generate-diet",
			"form": "/ai/analyze-form",
			"predict": "/ai/predict-progress",
			"review": "/ai/weekly-review",
			"chat": "/ai/chat",
		},
	}
