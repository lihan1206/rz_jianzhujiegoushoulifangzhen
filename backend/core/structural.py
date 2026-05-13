"""
structural.py — 建筑结构受力分析计算引擎

支持结构类型：
  - 简支梁 (simply_supported)
  - 悬臂梁 (cantilever)

荷载类型：
  - 集中荷载 (concentrated)
  - 均布荷载 (distributed)

所有公式基于材料力学基本方程。
"""

import logging
import math
from typing import List, Dict, Any

import numpy as np

logger = logging.getLogger(__name__)

NUM_POINTS = 200  # 图形离散点数


def analyze_beam(structure_data: dict, loads: List[dict]) -> dict:
    """
    梁受力分析主入口。

    Args:
        structure_data: 结构参数字典
        loads: 荷载列表

    Returns:
        包含支座反力、内力图数据、最大值的分析结果字典
    """
    support_type = structure_data.get("support_type", "simply_supported")
    length = float(structure_data.get("length", 6.0))
    E = float(structure_data.get("elasticity_modulus", 206000)) * 1e3  # MPa -> kN/m²
    I = float(structure_data.get("moment_of_inertia", 8620)) * 1e-8    # cm⁴ -> m⁴
    EI = E * I

    logger.info("开始计算 | 类型=%s, 长度=%.2fm, EI=%.4e kN·m²", support_type, length, EI)

    if support_type == "simply_supported":
        return _analyze_simply_supported(length, EI, loads)
    elif support_type == "cantilever":
        return _analyze_cantilever(length, EI, loads)
    else:
        raise ValueError(f"不支持的结构类型: {support_type}")


# ─────────────────────────────────────────────────────────────────────────────
# 简支梁
# ─────────────────────────────────────────────────────────────────────────────

def _analyze_simply_supported(L: float, EI: float, loads: List[dict]) -> dict:
    """简支梁受力分析"""
    xs = np.linspace(0, L, NUM_POINTS)

    # 支座反力初始化（A左端，B右端）
    RA_total = 0.0
    RB_total = 0.0

    # 内力函数累加
    shear_arr = np.zeros(NUM_POINTS)
    moment_arr = np.zeros(NUM_POINTS)
    deflection_arr = np.zeros(NUM_POINTS)

    for load in loads:
        load_type = load.get("type", "concentrated")

        if load_type == "concentrated":
            P = float(load.get("magnitude", 0))
            a = float(load.get("position", L / 2))
            a = min(max(a, 0), L)
            b = L - a

            if L == 0:
                continue

            RA = P * b / L
            RB = P * a / L
            RA_total += RA
            RB_total += RB

            # 剪力、弯矩
            for i, x in enumerate(xs):
                if x <= a:
                    shear_arr[i] += RA
                    moment_arr[i] += RA * x
                else:
                    shear_arr[i] += RA - P
                    moment_arr[i] += RA * x - P * (x - a)

            # 挠度（精确公式，按分段）
            for i, x in enumerate(xs):
                if x <= a:
                    deflection_arr[i] += (P * b * x) / (6 * EI * L) * (L**2 - b**2 - x**2) if EI > 0 else 0
                else:
                    deflection_arr[i] += (P * a * (L - x)) / (6 * EI * L) * (2 * L * x - x**2 - a**2) if EI > 0 else 0

        elif load_type == "distributed":
            q = float(load.get("intensity", 0))
            x_start = float(load.get("start", 0))
            x_end = float(load.get("end", L))
            x_start = min(max(x_start, 0), L)
            x_end = min(max(x_end, 0), L)

            if x_start >= x_end or q == 0:
                continue

            w = x_end - x_start
            F = q * w  # 合力
            x_F = x_start + w / 2  # 合力作用点

            # 支座反力（整体均布等效集中力）
            RA = F * (L - x_F) / L
            RB = F * x_F / L
            RA_total += RA
            RB_total += RB

            for i, x in enumerate(xs):
                # 已作用的分布荷载
                q_eff = 0.0
                if x > x_start:
                    q_eff = q * min(x - x_start, w)

                shear_arr[i] += RA - q_eff
                if x <= x_start:
                    moment_arr[i] += RA * x
                elif x <= x_end:
                    dx = x - x_start
                    moment_arr[i] += RA * x - q * dx**2 / 2
                else:
                    moment_arr[i] += RA * x - q * w * (x - x_F)

            # 全跨均布荷载挠度近似
            if abs(x_start) < 1e-6 and abs(x_end - L) < 1e-6:
                for i, x in enumerate(xs):
                    if EI > 0:
                        deflection_arr[i] += (q * x) / (24 * EI) * (L**3 - 2 * L * x**2 + x**3)

    # 挠度方向：向下为正（取反后乘以 1000 转 mm）
    deflection_mm = -deflection_arr * 1000

    warnings = _check_limits(max(abs(moment_arr)), max(abs(deflection_mm)) / 1000, L)

    result = _build_result(
        xs=xs,
        shear=shear_arr,
        moment=moment_arr,
        deflection=deflection_mm,
        reactions=[
            {"name": "A支座（左）", "value": round(RA_total, 4), "unit": "kN"},
            {"name": "B支座（右）", "value": round(RB_total, 4), "unit": "kN"},
        ],
        warnings=warnings,
    )
    logger.info("简支梁计算完成 | 最大弯矩=%.3f kN·m, 最大挠度=%.3f mm", result["max_moment"], result["max_deflection"])
    return result


# ─────────────────────────────────────────────────────────────────────────────
# 悬臂梁
# ─────────────────────────────────────────────────────────────────────────────

def _analyze_cantilever(L: float, EI: float, loads: List[dict]) -> dict:
    """悬臂梁受力分析（固定端在 x=0，自由端在 x=L）"""
    xs = np.linspace(0, L, NUM_POINTS)

    shear_arr = np.zeros(NUM_POINTS)
    moment_arr = np.zeros(NUM_POINTS)
    deflection_arr = np.zeros(NUM_POINTS)

    R_total = 0.0    # 固定端剪力
    M0_total = 0.0   # 固定端弯矩

    for load in loads:
        load_type = load.get("type", "concentrated")

        if load_type == "concentrated":
            P = float(load.get("magnitude", 0))
            a = float(load.get("position", L))  # 作用位置（从固定端）
            a = min(max(a, 0), L)

            R_total += P
            M0_total += P * a

            for i, x in enumerate(xs):
                # 固定端到 a 之间有剪力
                shear_arr[i] += P if x <= a else 0.0
                moment_arr[i] += P * (a - x) if x <= a else 0.0

                if EI > 0:
                    if x <= a:
                        deflection_arr[i] += P * x**2 / (6 * EI) * (3 * a - x)
                    else:
                        deflection_arr[i] += P * a**2 / (6 * EI) * (3 * x - a)

        elif load_type == "distributed":
            q = float(load.get("intensity", 0))
            x_start = float(load.get("start", 0))
            x_end = float(load.get("end", L))
            x_start = min(max(x_start, 0), L)
            x_end = min(max(x_end, 0), L)

            if x_start >= x_end or q == 0:
                continue

            w = x_end - x_start
            F = q * w
            x_F = x_start + w / 2  # 合力位置

            R_total += F
            M0_total += F * x_F

            for i, x in enumerate(xs):
                if x <= x_start:
                    shear_arr[i] += F
                    moment_arr[i] += F * (x_F - x)
                elif x <= x_end:
                    q_left = q * (x - x_start)
                    shear_arr[i] += F - q_left
                    # 剩余分布荷载力矩
                    F_right = q * (x_end - x)
                    moment_arr[i] += F_right * (x_end - x) / 2
                # x > x_end: 无荷载区域，剪力弯矩为0

            # 全跨均布挠度
            if abs(x_start) < 1e-6 and abs(x_end - L) < 1e-6 and EI > 0:
                for i, x in enumerate(xs):
                    deflection_arr[i] += (q * x**2) / (24 * EI) * (6 * L**2 - 4 * L * x + x**2)

    deflection_mm = deflection_arr * 1000  # m -> mm

    warnings = _check_limits(max(abs(moment_arr)), max(abs(deflection_arr)), L)

    result = _build_result(
        xs=xs,
        shear=shear_arr,
        moment=moment_arr,
        deflection=deflection_mm,
        reactions=[
            {"name": "固定端支反力", "value": round(R_total, 4), "unit": "kN"},
            {"name": "固定端弯矩", "value": round(M0_total, 4), "unit": "kN·m"},
        ],
        warnings=warnings,
    )
    logger.info("悬臂梁计算完成 | 最大弯矩=%.3f kN·m, 最大挠度=%.3f mm", result["max_moment"], result["max_deflection"])
    return result


# ─────────────────────────────────────────────────────────────────────────────
# 工具函数
# ─────────────────────────────────────────────────────────────────────────────

def _check_limits(max_moment: float, max_deflection_m: float, L: float) -> List[str]:
    """工程安全检查，返回警告信息"""
    warnings = []
    # 挠度限值：L/250（一般钢结构）
    limit = L / 250
    if max_deflection_m > limit:
        warnings.append(f"⚠️ 最大挠度 {max_deflection_m * 1000:.2f} mm 超过限值 L/250 = {limit * 1000:.2f} mm，请检查截面设计。")
    return warnings


def _build_result(xs, shear, moment, deflection, reactions, warnings) -> dict:
    """构建统一格式的计算结果字典"""
    points = []
    for i in range(len(xs)):
        points.append({
            "x": round(float(xs[i]), 4),
            "shear": round(float(shear[i]), 4),
            "moment": round(float(moment[i]), 4),
            "deflection": round(float(deflection[i]), 4),
        })

    return {
        "support_reactions": reactions,
        "max_moment": round(float(np.max(np.abs(moment))), 4),
        "max_shear": round(float(np.max(np.abs(shear))), 4),
        "max_deflection": round(float(np.max(np.abs(deflection))), 4),
        "diagram_points": points,
        "warnings": warnings,
    }
