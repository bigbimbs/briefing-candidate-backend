from pathlib import Path

from jinja2 import Environment, FileSystemLoader, select_autoescape

_templates_dir = Path(__file__).resolve().parent
_env = Environment(
    loader=FileSystemLoader(str(_templates_dir)),
    autoescape=select_autoescape(["html", "xml"]),
)


def render_briefing_report(context: dict) -> str:
    template = _env.get_template("briefing_report.html")
    return template.render(**context)
