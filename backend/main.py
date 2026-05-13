import logging
import logging.config

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from database import SessionLocal, init_db
from routers import analysis, auth, projects
from seed import run_seed

logging.config.dictConfig(
    {
        "version": 1,
        "disable_existing_loggers": False,
        "formatters": {
            "standard": {
                "format": "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
                "datefmt": "%Y-%m-%d %H:%M:%S",
            }
        },
        "handlers": {
            "console": {
                "class": "logging.StreamHandler",
                "formatter": "standard",
                "stream": "ext://sys.stdout",
            }
        },
        "root": {"handlers": ["console"], "level": "INFO"},
    }
)

logger = logging.getLogger(__name__)

app = FastAPI(
    title="建筑结构受力仿真分析系统",
    description="支持简支梁、悬臂梁受力分析，提供剪力图、弯矩图、挠度图可视化。",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(analysis.router)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(
        "未捕获异常 %s %s: %s",
        request.method,
        request.url.path,
        exc,
        exc_info=True,
    )
    return JSONResponse(status_code=500, content={"detail": f"服务器内部错误：{exc}"})


@app.on_event("startup")
def on_startup():
    logger.info("建筑结构受力仿真分析系统启动")
    init_db()
    db = SessionLocal()
    try:
        run_seed(db)
    finally:
        db.close()
    logger.info("服务已就绪，Swagger 文档：http://localhost:8000/docs")


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "建筑结构受力仿真分析系统"}
