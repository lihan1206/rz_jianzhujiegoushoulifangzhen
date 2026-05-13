import json
import logging
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import Project
from schemas import ProjectCreate, ProjectResponse, ProjectUpdate
from security import get_current_user

router = APIRouter(prefix="/api/projects", tags=["项目管理"])
logger = logging.getLogger(__name__)


def _safe_json_loads(value: str | None, default: Any):
    if not value:
        return default
    try:
        return json.loads(value)
    except json.JSONDecodeError:
        return default


def _to_response(project: Project) -> ProjectResponse:
    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description or "",
        structure_type=project.structure_type,
        structure_data=_safe_json_loads(project.structure_data, {}),
        loads=_safe_json_loads(project.loads, []),
        results=_safe_json_loads(project.results, None),
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.get("", response_model=list[ProjectResponse])
def list_projects(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    projects = db.query(Project).order_by(Project.updated_at.desc()).all()
    return [_to_response(project) for project in projects]


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    project = Project(
        name=payload.name,
        description=payload.description,
        structure_type=payload.structure_type,
        structure_data=json.dumps(payload.structure_data, ensure_ascii=False),
        loads=json.dumps([load.model_dump(mode="json") for load in payload.loads], ensure_ascii=False),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    logger.info("创建项目 id=%d name=%s", project.id, project.name)
    return _to_response(project)


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    return _to_response(project)


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    if payload.name is not None:
        project.name = payload.name
    if payload.description is not None:
        project.description = payload.description
    if payload.structure_type is not None:
        project.structure_type = payload.structure_type
    if payload.structure_data is not None:
        project.structure_data = json.dumps(payload.structure_data, ensure_ascii=False)
    if payload.loads is not None:
        project.loads = json.dumps([load.model_dump(mode="json") for load in payload.loads], ensure_ascii=False)
    if payload.results is not None:
        project.results = json.dumps(payload.results, ensure_ascii=False)

    db.commit()
    db.refresh(project)
    logger.info("更新项目 id=%d", project.id)
    return _to_response(project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    db.delete(project)
    db.commit()
    logger.info("删除项目 id=%d", project_id)
