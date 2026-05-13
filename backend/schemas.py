from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class AuthLoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=1, max_length=128)


class AuthUserResponse(BaseModel):
    id: int
    username: str
    display_name: str

    model_config = ConfigDict(from_attributes=True)


class AuthLoginResponse(BaseModel):
    token: str
    expires_at: datetime
    user: AuthUserResponse


class LoadPayload(BaseModel):
    type: Literal["concentrated", "distributed"]
    position: float | None = Field(default=None, ge=0, description="集中荷载位置，单位 m")
    magnitude: float | None = Field(default=None, description="集中荷载大小，单位 kN，向下为正")
    start: float | None = Field(default=None, ge=0, description="均布荷载起点，单位 m")
    end: float | None = Field(default=None, ge=0, description="均布荷载终点，单位 m")
    intensity: float | None = Field(default=None, description="均布荷载强度，单位 kN/m，向下为正")
    label: str | None = None

    @model_validator(mode="after")
    def validate_shape(self):
        if self.type == "concentrated":
            if self.position is None or self.magnitude is None:
                raise ValueError("集中荷载必须提供位置和大小")
        if self.type == "distributed":
            if self.start is None or self.end is None or self.intensity is None:
                raise ValueError("均布荷载必须提供起点、终点和强度")
            if self.end < self.start:
                raise ValueError("均布荷载终点不能小于起点")
        return self


class BeamStructureData(BaseModel):
    length: float = Field(..., gt=0, description="梁的总长度，单位 m")
    elasticity_modulus: float = Field(default=206000, gt=0, description="弹性模量，单位 MPa")
    moment_of_inertia: float = Field(default=8620, gt=0, description="截面惯性矩，单位 cm^4")
    support_type: Literal["simply_supported", "cantilever"] = Field(
        default="simply_supported",
        description="支撑类型",
    )
    spans: list[float] | None = Field(default=None, description="多跨梁各跨长度，单位 m")


class AnalysisRequest(BaseModel):
    structure_data: BeamStructureData
    loads: list[LoadPayload] = Field(default_factory=list, description="荷载列表")


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: str = Field(default="", max_length=500)
    structure_type: Literal["simply_supported", "cantilever"] = Field(default="simply_supported")
    structure_data: dict[str, Any] = Field(default_factory=dict)
    loads: list[LoadPayload] = Field(default_factory=list)


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=500)
    structure_type: Literal["simply_supported", "cantilever"] | None = None
    structure_data: dict[str, Any] | None = None
    loads: list[LoadPayload] | None = None
    results: dict[str, Any] | None = None


class ProjectResponse(BaseModel):
    id: int
    name: str
    description: str
    structure_type: str
    structure_data: dict[str, Any]
    loads: list[dict[str, Any]]
    results: dict[str, Any] | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DiagramPoint(BaseModel):
    x: float
    shear: float
    moment: float
    deflection: float


class AnalysisResult(BaseModel):
    support_reactions: list[dict[str, Any]]
    max_moment: float
    max_shear: float
    max_deflection: float
    diagram_points: list[DiagramPoint]
    warnings: list[str] = Field(default_factory=list)
