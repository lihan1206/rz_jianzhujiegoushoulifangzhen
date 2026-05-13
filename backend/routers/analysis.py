import logging

from fastapi import APIRouter, Depends

from core.structural import analyze_beam
from schemas import AnalysisRequest, AnalysisResult
from security import get_current_user

router = APIRouter(prefix="/api/analysis", tags=["受力分析"])
logger = logging.getLogger(__name__)


@router.post("/beam", response_model=AnalysisResult)
def beam_analysis(payload: AnalysisRequest, current_user=Depends(get_current_user)):
    logger.info(
        "接收分析请求 | 支撑=%s, 长度=%.2fm, 荷载数=%d",
        payload.structure_data.support_type,
        payload.structure_data.length,
        len(payload.loads),
    )
    result = analyze_beam(
        structure_data=payload.structure_data.model_dump(),
        loads=[load.model_dump(mode="json") for load in payload.loads],
    )
    return result
