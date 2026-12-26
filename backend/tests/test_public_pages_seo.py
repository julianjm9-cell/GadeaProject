from __future__ import annotations

import io
import json
import re
from html.parser import HTMLParser

import pytest
from PIL import Image

from app.models import AppSetting
from app.services.app_registry import REGISTRY_KEY
from test_access_control import client  # noqa: F401 - shared SQLite test fixture

SITE = "https://educame.tech"
# Ruta principal y las otras direcciones que sirven la misma página.
PAGES = {
    "/": ("/index.html", "/suite"),
    "/e25": ("/eso-adultos-info", "/eso-adultos.html"),
    "/diplomator": ("/diplomator.html",),
    "/cambridge-info": ("/cambridge.html",),
    "/profesor": (),
}


class Head(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.meta: dict[str, str] = {}
        self.canonical: list[str] = []
        self.h1 = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta" and (attrs.get("name") or attrs.get("property")):
            self.meta[attrs.get("name") or attrs["property"]] = attrs.get("content") or ""
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical.append(attrs["href"])
        self.h1 += tag == "h1"


@pytest.mark.parametrize("path", PAGES)
def test_public_page_has_complete_search_and_sharing_tags(client, path):
    web, _ = client
    html = web.get(path).text
    page = Head()
    page.feed(html)
    assert page.h1 == 1
    assert page.canonical == [SITE + path] and page.meta["og:url"] == SITE + path
    assert "noindex" not in page.meta.get("robots", "")
    for name in ("description", "og:title", "og:description", "og:site_name"):
        assert page.meta[name], name
    assert page.meta["twitter:card"] == "summary_large_image"

    data = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)[1])
    assert data["@type"] == ("WebSite" if path == "/" else "WebApplication") and data["url"] == SITE + path

    image = web.get(page.meta["og:image"].removeprefix(SITE))
    assert image.status_code == 200 and image.headers["content-type"].startswith("image/")
    size = Image.open(io.BytesIO(image.content)).size
    assert size[0] >= 1000
    if "og:image:width" in page.meta:
        assert size == (int(page.meta["og:image:width"]), int(page.meta["og:image:height"]))

    for alias in PAGES[path]:
        copy = Head()
        copy.feed(web.get(alias).text)
        assert copy.canonical == [SITE + path], alias
    assert f"<loc>{SITE}{path}</loc>" in web.get("/sitemap.xml").text


@pytest.mark.parametrize(("app_id", "path"), [("eso", "/e25"), ("diplomator", "/diplomator")])
def test_private_app_leaves_the_sitemap(client, app_id, path):
    web, sessions = client
    with sessions() as db:
        db.merge(AppSetting(key=REGISTRY_KEY, value=json.dumps({"revision": 1, "apps": [{"id": app_id, "state": "privada"}]})))
        db.commit()
    sitemap = web.get("/sitemap.xml").text
    assert path not in sitemap and f"<loc>{SITE}/profesor</loc>" in sitemap
