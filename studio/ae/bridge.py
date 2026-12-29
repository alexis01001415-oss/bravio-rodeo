"""Puente MCP por stdio para los dos proyectos de Bravío en After Effects 27.
El proceso dura solamente lo que tarda el trabajo. No instala extensiones.
"""
from pathlib import Path
from typing import Literal
import asyncio
import os
import subprocess
import sys
import time

from mcp import Client, StdioServerParameters
from mcp.server import MCPServer

ROOT = Path(__file__).resolve().parent
TMP = ROOT.parents[1] / "tmp" / "ae"
BIN = Path(os.environ["ProgramFiles"]) / "Adobe" / "Adobe After Effects 2027" / "Support Files"
app = MCPServer("Bravío - Adobe After Effects")


@app.tool()
def ae_project(job: Literal["lottie", "rodeo"]) -> str:
    """Build one of the two Bravío projects in an isolated After Effects process."""
    (TMP / "finish").mkdir(exist_ok=True, parents=True)
    jsx = ROOT / f"{job}.jsx"
    result = ROOT / f"Bravio-{job}.aep"
    if not jsx.is_file():
        raise FileNotFoundError(jsx)
    before = result.stat().st_mtime_ns if result.exists() else 0
    location = ROOT.as_posix().replace("'", "\\'")
    code = (
        f"var here='{location}'; var jsx=new File(here+'/{job}.jsx');"
        "if(!app.project){app.newProject()}; if(!app.project.numItems){"
        "try { jsx.open('r'); var body = jsx.read(); jsx.close(); eval(body); } "
        "catch(e) { app.project.items.addFolder(e.line+' '+e.toString());"
        "app.project.save(new File(here+'/../../tmp/ae/error.aep'));}}"
    )
    with (TMP / "launch.log").open("w") as log:
        subprocess.run([BIN / "AfterFX.com", "-noui", "-m", "-s", code],
                       stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT,
                       creationflags=subprocess.CREATE_NO_WINDOW, check=True)
    if not result.is_file() or result.stat().st_mtime_ns == before:
        raise RuntimeError("See tmp/ae/launch.log and the project folder name in tmp/ae/error.aep")
    return f"After Effects: {result.name} ({result.stat().st_size} bytes)"


@app.tool()
def ae_render() -> str:
    """Render the Rodeo composition, using the local project only."""
    out = TMP / "finish"
    out.mkdir(exist_ok=True, parents=True)
    started = time.time_ns()
    with (TMP / "aerender.txt").open("w") as log:
        subprocess.run([BIN / "aerender.exe", "-project", ROOT / "Bravio-rodeo.aep",
                        "-rqindex", "1", "-v", "ERRORS_AND_PROGRESS",
                        "-output", out / "master-[####].tif"],
                       stdout=log, stderr=subprocess.STDOUT,
                       creationflags=subprocess.CREATE_NO_WINDOW, check=True)
    # Una toma anterior puede tener los mismos 144 nombres en el directorio.
    count = sum(f.stat().st_mtime_ns >= started for f in out.glob("master-*.tif"))
    if count != 144:
        raise RuntimeError(f"{count}/144 frames. See tmp/ae/aerender.txt")
    return f"After Effects: {count} frames"


async def main(job):
    server = StdioServerParameters(command=sys.executable, env=dict(os.environ),
                                   args=[str(ROOT / "bridge.py")])
    async with Client(server, read_timeout_seconds=600) as client:
        if job == "render":
            result = await client.call_tool("ae_render", {})
        else:
            result = await client.call_tool("ae_project", {"job":job})
        print(result.content)
        if result.is_error:
            raise RuntimeError("El proceso de After Effects no se completó.")


if __name__ == "__main__":
    if len(sys.argv) == 1:
        app.run()
    else:
        asyncio.run(main(sys.argv[1]))
