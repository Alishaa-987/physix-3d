"""
Parametric Open-Source CAD Definition: Searle's Apparatus (Brass Frame Pattern)
FSc Part 1 Physics — Determination of Young's Modulus of a Wire

Run with Build123d (open-source OpenCASCADE kernel):
    python cad/searle_apparatus.py

Exports real B-Rep STEP and STL parts into cad/out/ matching the exact dimensions
used in the interactive Three.js 3D laboratory web app (all units in millimeters).
"""

from pathlib import Path
import math

try:
    from build123d import (
        Align,
        Axis,
        Box,
        BuildPart,
        BuildSketch,
        Circle,
        Cylinder,
        Locations,
        Mode,
        Plane,
        Rectangle,
        SlotOverall,
        chamfer,
        export_step,
        export_stl,
        extrude,
        fillet,
    )
except ImportError as exc:
    raise SystemExit(
        "build123d is not installed in this Python environment.\n"
        "Ask your assistant to install the GemCAD open-source stack or run:\n"
        "  pip install build123d==0.12.0 cadquery-ocp==7.9.3.1.1"
    ) from exc


# ---------------------------------------------------------------------------
# Named Engineering Parameters (standard college lab brass Searle's pattern)
# ---------------------------------------------------------------------------
FRAME_HEIGHT_MM = 140.0
FRAME_WIDTH_MM = 38.0
FRAME_DEPTH_MM = 22.0
BAR_THICKNESS_MM = 8.0
PILLAR_RADIUS_MM = 3.2
FRAME_SPACING_MM = 68.0  # Center-to-center spacing between Ref (B) & Exp (A) wires

SPIRIT_VIAL_LEN_MM = 62.0
SPIRIT_VIAL_DIA_MM = 11.5

MICRO_PITCH_MM = 1.0
MICRO_HEAD_DIA_MM = 26.0
MICRO_HEAD_HEIGHT_MM = 11.0
MICRO_SHAFT_DIA_MM = 6.5

WEIGHT_DISC_DIA_MM = 62.0
WEIGHT_DISC_THICK_MM = 21.0  # ~0.5 kg machined brass at 8.5 g/cm^3
WEIGHT_SLOT_WIDTH_MM = 9.0
WEIGHT_SLOT_DEPTH_MM = 36.0


def build_brass_frame() -> object:
    """Single rectangular brass frame (identical core chassis for A & B)."""
    with BuildPart() as bp:
        # Top & bottom crossbars
        with Locations((0, 0, FRAME_HEIGHT_MM / 2 - BAR_THICKNESS_MM / 2)):
            Box(FRAME_WIDTH_MM, FRAME_DEPTH_MM, BAR_THICKNESS_MM)
        with Locations((0, 0, -FRAME_HEIGHT_MM / 2 + BAR_THICKNESS_MM / 2)):
            Box(FRAME_WIDTH_MM, FRAME_DEPTH_MM, BAR_THICKNESS_MM)

        # Twin turned side pillars
        pillar_h = FRAME_HEIGHT_MM - 2 * BAR_THICKNESS_MM + 0.2
        for sx in (-1, 1):
            with Locations((sx * (FRAME_WIDTH_MM / 2 - 5.5), 0, 0)):
                Cylinder(radius=PILLAR_RADIUS_MM, height=pillar_h)

        # Top wire chuck boss + bore
        with Locations((0, 0, FRAME_HEIGHT_MM / 2 + 6.0)):
            Cylinder(radius=5.2, height=12.0)
        with Locations((0, 0, FRAME_HEIGHT_MM / 2 + 12.0)):
            Cylinder(radius=1.0, height=18.0, mode=Mode.SUBTRACT)

        # Bottom hook stem
        with Locations((0, 0, -FRAME_HEIGHT_MM / 2 - 6.0)):
            Cylinder(radius=3.8, height=12.0)

        # Subtle edge chamfers for crisp specular highlights
        top_bot_edges = bp.edges().filter_by(Axis.Y)
        if top_bot_edges:
            chamfer(top_bot_edges, length=0.6)

    return bp.part


def build_slotted_weight_500g() -> object:
    """0.5 kg radially slotted brass disc with chamfered rim."""
    with BuildPart() as bp:
        with BuildSketch(Plane.XY):
            Circle(radius=WEIGHT_DISC_DIA_MM / 2)
        extrude(amount=WEIGHT_DISC_THICK_MM)

        # Radial hanger slot
        with BuildSketch(Plane.XY.offset(-1.0)):
            with Locations((WEIGHT_SLOT_DEPTH_MM / 2 - 4.0, 0)):
                Rectangle(WEIGHT_SLOT_DEPTH_MM + 8.0, WEIGHT_SLOT_WIDTH_MM)
            Circle(radius=WEIGHT_SLOT_WIDTH_MM / 2)
        extrude(amount=WEIGHT_DISC_THICK_MM + 2.0, mode=Mode.SUBTRACT)

        # Rim chamfer
        rim_edges = bp.edges().filter_by_position(Axis.Z, 0.0, WEIGHT_DISC_THICK_MM)
        if rim_edges:
            try:
                chamfer(bp.faces().sort_by(Axis.Z)[-1].outer_wire().edges(), length=1.0)
                chamfer(bp.faces().sort_by(Axis.Z)[0].outer_wire().edges(), length=1.0)
            except Exception:
                pass

    return bp.part


def build_micrometer_drum() -> object:
    """Knurled circular drum head (100 divisions, L.C. = 0.01 mm at 1 mm pitch)."""
    with BuildPart() as bp:
        Cylinder(radius=MICRO_HEAD_DIA_MM / 2, height=MICRO_HEAD_HEIGHT_MM)
        with Locations((0, 0, MICRO_HEAD_HEIGHT_MM / 2 + 12.0)):
            Cylinder(radius=MICRO_SHAFT_DIA_MM / 2, height=24.0)
        with Locations((0, 0, -MICRO_HEAD_HEIGHT_MM / 2 - 3.5)):
            Cylinder(radius=5.2, height=7.0)
    return bp.part


def build_spirit_level_cradle() -> object:
    """Hinged brass cradle holding the borosilicate spirit level vial."""
    cradle_len = FRAME_SPACING_MM - 8.0
    with BuildPart() as bp:
        Box(cradle_len, SPIRIT_VIAL_DIA_MM + 4.5, 6.0)
        with Locations((0, 0, 4.5)):
            Cylinder(
                radius=SPIRIT_VIAL_DIA_MM / 2,
                height=SPIRIT_VIAL_LEN_MM,
                rotation=(0, 90, 0),
                mode=Mode.SUBTRACT,
            )
    return bp.part


def main() -> None:
    out_dir = Path(__file__).parent / "out"
    out_dir.mkdir(parents=True, exist_ok=True)

    parts = {
        "brass_frame": build_brass_frame(),
        "slotted_weight_500g": build_slotted_weight_500g(),
        "micrometer_drum": build_micrometer_drum(),
        "spirit_level_cradle": build_spirit_level_cradle(),
    }

    for name, solid in parts.items():
        step_path = out_dir / f"{name}.step"
        stl_path = out_dir / f"{name}.stl"
        export_step(solid, str(step_path))
        export_stl(solid, str(stl_path), tolerance=0.05, angular_tolerance=0.1)
        print(f"Exported {step_path.name} and {stl_path.name}")


if __name__ == "__main__":
    main()
