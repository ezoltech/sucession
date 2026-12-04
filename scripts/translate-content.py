import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def translate(text):
    if not isinstance(text, str) or not text.strip():
        return ""

    params = urllib.parse.urlencode({
        "client": "gtx",
        "sl": "am",
        "tl": "en",
        "dt": "t",
        "q": text,
    })

    for attempt in range(5):
        try:
            request = urllib.request.Request(
                "https://translate.google.com/translate_a/single?" + params,
                headers={"User-Agent": "Mozilla/5.0"},
            )
            with urllib.request.urlopen(request, timeout=30) as response:
                payload = json.loads(response.read().decode("utf-8"))
            translated = "".join(
                segment[0] for segment in payload[0] if segment and segment[0]
            )
            time.sleep(0.12)
            return translated or text
        except Exception:
            if attempt == 4:
                return text
            time.sleep(2 * (attempt + 1))


def translate_array(values):
    if not isinstance(values, list):
        return []
    return [translate(value) for value in values]


def translate_details(details):
    if not isinstance(details, list):
        return []
    translated = []
    for detail in details:
        if not isinstance(detail, dict):
            continue
        translated.append({
            "label": translate(detail.get("label", "")),
            "value": translate(str(detail.get("value", ""))),
        })
    return translated


def translate_member(member):
    if not isinstance(member, dict):
        return

    original_title = member.get("name") or member.get("title")
    if original_title and "titleEnglish" not in member:
        member["titleEnglish"] = translate(original_title)

    descriptions = member.get("description")
    if descriptions and "descriptionEnglish" not in member:
        member["descriptionEnglish"] = translate_array(descriptions)

    details = member.get("details")
    if details and "detailsEnglish" not in member:
        member["detailsEnglish"] = translate_details(details)


def translate_files():
    layers_path = ROOT / "src" / "data" / "layers.json"
    layers = json.loads(layers_path.read_text(encoding="utf-8"))
    for ring in layers:
        if "nameEnglish" not in ring:
            ring["nameEnglish"] = translate(ring.get("name", ""))
        descriptions = ring.get("description")
        if descriptions and "descriptionEnglish" not in ring:
            ring["descriptionEnglish"] = translate_array(descriptions)
        for member in ring.get("members") or []:
            translate_member(member)
    layers_path.write_text(
        json.dumps(layers, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    cross_path = ROOT / "src" / "data" / "cross.json"
    cross = json.loads(cross_path.read_text(encoding="utf-8"))
    for arm in (cross.get("arms") or {}).values():
        center = arm.get("center")
        if isinstance(center, dict):
            translate_member(center)
        for ring in arm.get("layers") or []:
            if "nameEnglish" not in ring:
                ring["nameEnglish"] = translate(ring.get("name", "") or "")
            descriptions = ring.get("description")
            if descriptions and "descriptionEnglish" not in ring:
                ring["descriptionEnglish"] = translate_array(
                    descriptions if isinstance(descriptions, list) else [descriptions]
                )
            for member in ring.get("members") or []:
                translate_member(member)
    cross_path.write_text(
        json.dumps(cross, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    circles_path = ROOT / "src" / "data" / "circles.json"
    circles = json.loads(circles_path.read_text(encoding="utf-8"))
    center = circles.get("center") or {}
    if "descriptionEnglish" not in center:
        center["descriptionEnglish"] = translate_array(center.get("description", []))
    if center.get("details") and "detailsEnglish" not in center:
        center["detailsEnglish"] = translate_details(center["details"])
    for layer in circles.get("layers") or []:
        for member in layer:
            translate_member(member)
    circles_path.write_text(
        json.dumps(circles, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    site_path = ROOT / "src" / "data" / "site.json"
    site = json.loads(site_path.read_text(encoding="utf-8"))
    if "introEnglish" not in site:
        site["introEnglish"] = [
            translate_array(stanza) for stanza in site.get("intro", [])
        ]
    if "notesEnglish" not in site:
        site["notesEnglish"] = translate_array(site.get("notes", []))
    site_path.write_text(
        json.dumps(site, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    translate_files()
