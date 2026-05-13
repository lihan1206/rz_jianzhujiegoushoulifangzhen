import json
import logging

from sqlalchemy.orm import Session

from models import Project, User
from security import hash_password

logger = logging.getLogger(__name__)

DEMO_PROJECTS = [
    {
        "name": "简支梁示例",
        "description": "6 米简支梁，跨中集中荷载 20 kN，用于演示弯矩与挠度响应。",
        "structure_type": "simply_supported",
        "structure_data": {
            "length": 6.0,
            "elasticity_modulus": 206000,
            "moment_of_inertia": 23100,
            "support_type": "simply_supported",
        },
        "loads": [
            {"type": "concentrated", "position": 3.0, "magnitude": 20.0, "label": "P=20kN"},
        ],
    },
    {
        "name": "悬臂梁示例",
        "description": "4 米悬臂梁，端部受均布荷载 5 kN/m，用于演示固定端反力。",
        "structure_type": "cantilever",
        "structure_data": {
            "length": 4.0,
            "elasticity_modulus": 206000,
            "moment_of_inertia": 8620,
            "support_type": "cantilever",
        },
        "loads": [
            {"type": "distributed", "start": 0.0, "end": 4.0, "intensity": 5.0, "label": "q=5kN/m"},
        ],
    },
    {
        "name": "简支梁组合荷载示例",
        "description": "8 米简支梁，叠加集中荷载与均布荷载，用于演示荷载叠加。",
        "structure_type": "simply_supported",
        "structure_data": {
            "length": 8.0,
            "elasticity_modulus": 206000,
            "moment_of_inertia": 48200,
            "support_type": "simply_supported",
        },
        "loads": [
            {"type": "concentrated", "position": 3.0, "magnitude": 30.0, "label": "P=30kN"},
            {"type": "concentrated", "position": 6.0, "magnitude": 15.0, "label": "P=15kN"},
            {"type": "distributed", "start": 0.0, "end": 8.0, "intensity": 8.0, "label": "q=8kN/m"},
        ],
    },
]

DEFAULT_USERS = [
    {
        "username": "admin",
        "display_name": "管理员",
        "password": "123456",
    }
]


def run_seed(db: Session) -> None:
    if db.query(User).count() == 0:
        for item in DEFAULT_USERS:
            salt, password_hash = hash_password(item["password"])
            db.add(
                User(
                    username=item["username"],
                    password_salt=salt,
                    password_hash=password_hash,
                    display_name=item["display_name"],
                )
            )
        db.commit()
        logger.info("默认账号初始化完成")

    count = db.query(Project).count()
    if count > 0:
        logger.info("数据库已有 %d 条项目记录，跳过初始化示例数据", count)
        return

    for demo in DEMO_PROJECTS:
        project = Project(
            name=demo["name"],
            description=demo["description"],
            structure_type=demo["structure_type"],
            structure_data=json.dumps(demo["structure_data"], ensure_ascii=False),
            loads=json.dumps(demo["loads"], ensure_ascii=False),
        )
        db.add(project)

    db.commit()
    logger.info("示例数据初始化完成，共写入 %d 个项目", len(DEMO_PROJECTS))
