"""
Parametric Open-Source CAD Definition: Fig. 5.17 Bernoulli Flow Pipe
PCTB / PTB Class 11 Physics — Fluid Dynamics (Bernoulli's Equation)

Run with Build123d (open-source OpenCASCADE kernel):
    python cad/bernoulli_pipe.py
"""

from pathlib import Path

try:
    from build123d import (
        BuildPart,
        BuildSketch,
        Circle,
        Cylinder,
        Locations,
        Mode,
        Plane,
        loft,
    )
    from build123d import export_step, export_stl
except ImportError as exc:
    raise SystemExit(
        "build123d is not installed yet.\n"
        "Run: pip install build123d==0.12.0 cadquery-ocp==7.9.3.1.1"
    ) from exc

# Textbook proportional pipe dimensions (mm)
D1_OUTER_MM = 100.0
D2_OUTER_MM = 55.0
WALL_MM = 4.0
LENGTH_MM = 650.0
HEIGHT_RISE_MM = 135.0


def build_bernoulli_pipe():
    sections = [
        (0.0, 0.0, D1_OUTER_MM / 2),
        (160.0, 0.0, D1_OUTER_MM / 2),
        (325.0, HEIGHT_RISE_MM * 0.5, (D1_OUTER_MM + D2_OUTER_MM) / 4),
        (490.0, HEIGHT_RISE_MM, D2_OUTER_MM / 2),
        (LENGTH_MM, HEIGHT_RISE_MM, D2_OUTER_MM / 2),
    ]

    with BuildPart() as bp:
        # Outer shell loft
        outer_sketches = []
        for x, z, r in sections:
            with BuildSketch(Plane.YZ.offset(x)) as sk:
                with Locations((0, z)):
                    Circle(radius=r)
            outer_sketches.append(sk.sketch)
        loft(outer_sketches)

        # Inner hollow bore loft
        inner_sketches = []
        for x, z, r in sections:
            with BuildSketch(Plane.YZ.offset(x)) as sk:
                with Locations((0, z)):
                    Circle(radius=r - WALL_MM)
            inner_sketches.append(sk.sketch)
        loft(inner_sketches, mode=Mode.SUBTRACT)

        # End brass flange collars
        with Locations(Plane.YZ.offset(6.0)):
            with Locations((0, 0)):
                Cylinder(radius=D1_OUTER_MM / 2 + 16, height=12.0)
            with Locations((0, 0)):
                Cylinder(radius=D1_OUTER_MM / 2 - WALL_MM, height=14.0, mode=Mode.SUBTRACT)

        with Locations(Plane.YZ.offset(LENGTH_MM - 6.0)):
            with Locations((0, HEIGHT_RISE_MM)):
                Cylinder(radius=D2_OUTER_MM / 2 + 16, height=12.0)
            with Locations((0, HEIGHT_RISE_MM)):
                Cylinder(radius=D2_OUTER_MM / 2 - WALL_MM, height=14.0, mode=Mode.SUBTRACT)

    return bp.part


def main():
    out_dir = Path(__file__).parent / "out"
    out_dir.mkdir(parents=True, exist_ok=True)
    pipe = build_bernoulli_pipe()
    export_step(pipe, str(out_dir / "bernoulli_pipe_fig5_17.step"))
    export_stl(pipe, str(out_dir / "bernoulli_pipe_fig5_17.stl"), tolerance=0.08)
    print("Exported bernoulli_pipe_fig5_17.step and .stl")


if __name__ == "__main__":
    main()
