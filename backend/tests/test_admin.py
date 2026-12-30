from app.config import settings


def _login(client):
    response = client.post(
        "/api/admin/login",
        json={"username": settings.ADMIN_USERNAME, "password": settings.ADMIN_PASSWORD},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_admin_project_routes_require_auth(client):
    assert client.get("/api/admin/projects").status_code == 401
    assert client.post(
        "/api/admin/projects",
        json={"title": "X", "href": "https://example.com"},
    ).status_code == 401
    assert client.get(
        "/api/admin/projects", headers={"Authorization": "Bearer not-a-real-token"}
    ).status_code == 401


def test_admin_login_rejects_bad_credentials(client):
    response = client.post(
        "/api/admin/login", json={"username": settings.ADMIN_USERNAME, "password": "wrong-password"}
    )
    assert response.status_code == 401


def test_admin_login_returns_token(client):
    response = client.post(
        "/api/admin/login",
        json={"username": settings.ADMIN_USERNAME, "password": settings.ADMIN_PASSWORD},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["expires_in"] > 0


def test_admin_can_create_update_and_delete_project(client):
    headers = {"Authorization": f"Bearer {_login(client)}"}

    # Seeded defaults are listed.
    listed = client.get("/api/admin/projects", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 4

    # Create
    payload = {
        "title": "Admin Test Project",
        "description": "Added from the admin test",
        "href": "https://example.com/demo",
        "image": "/images/aryan.webp",
        "tag": "Demo",
        "sort_order": 9,
    }
    created = client.post("/api/admin/projects", headers=headers, json=payload)
    assert created.status_code == 201
    project = created.json()
    project_id = project["id"]
    assert project["title"] == "Admin Test Project"

    # Looks right on the public content API too.
    public = client.get("/api/projects").json()
    assert any(p["id"] == project_id and p["title"] == "Admin Test Project" for p in public)

    # Update
    updated = client.put(
        f"/api/admin/projects/{project_id}",
        headers=headers,
        json={**payload, "title": "Admin Test Project (edited)", "sort_order": 1},
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Admin Test Project (edited)"
    assert updated.json()["sort_order"] == 1

    # Delete
    deleted = client.delete(f"/api/admin/projects/{project_id}", headers=headers)
    assert deleted.status_code == 204
    assert all(p["id"] != project_id for p in client.get("/api/projects").json())

    # Deleting a missing project is a clean 404.
    assert client.delete(f"/api/admin/projects/{project_id}", headers=headers).status_code == 404


def test_admin_project_validation(client):
    headers = {"Authorization": f"Bearer {_login(client)}"}
    bad_href = {"title": "Bad", "href": "javascript:alert(1)"}
    assert client.post("/api/admin/projects", headers=headers, json=bad_href).status_code == 422
    blank_title = {"title": "   ", "href": "https://example.com"}
    assert client.post("/api/admin/projects", headers=headers, json=blank_title).status_code == 422


def _png_bytes() -> bytes:
    # Minimal valid PNG signature + IHDR stub — enough for magic-byte detection.
    return b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


def test_admin_profile_get_and_update(client):
    headers = {"Authorization": f"Bearer {_login(client)}"}

    current = client.get("/api/admin/profile", headers=headers)
    assert current.status_code == 200
    original = current.json()
    assert original["email"] == "iambibhutidas@gmail.com"
    assert original["photo"] == "/images/profile.jpg"

    updated = client.put(
        "/api/admin/profile",
        headers=headers,
        json={
            "email": "new-contact@example.com",
            "phone": "+91 90000 00000",
            "photo": "/api/uploads/profile-test.png",
        },
    )
    assert updated.status_code == 200
    body = updated.json()
    assert body["email"] == "new-contact@example.com"
    assert body["phone"] == "+91 90000 00000"
    assert body["photo"] == "/api/uploads/profile-test.png"
    assert body["whatsapp"].startswith("https://wa.me/+919000000000")

    # The public profile reflects the same values immediately.
    public = client.get("/api/profile").json()
    assert public["email"] == "new-contact@example.com"
    assert public["phone"] == "+91 90000 00000"
    assert public["photo"] == "/api/uploads/profile-test.png"
    assert public["whatsapp"].startswith("https://wa.me/+919000000000")

    # Restore the defaults so other tests see the original profile.
    restored = client.put("/api/admin/profile", headers=headers, json=original)
    assert restored.status_code == 200


def test_admin_profile_update_validation(client):
    headers = {"Authorization": f"Bearer {_login(client)}"}
    base = {"email": "ok@example.com", "phone": "+91 90000 00000", "photo": ""}
    assert client.put("/api/admin/profile", headers=headers, json={**base, "email": "bad"}).status_code == 422
    assert client.put("/api/admin/profile", headers=headers, json={**base, "phone": "12"}).status_code == 422
    assert client.put("/api/admin/profile", headers=headers, json={**base, "phone": "abc-def-ghij"}).status_code == 422
    assert client.put(
        "/api/admin/profile", headers=headers, json={**base, "photo": "javascript:alert(1)"}
    ).status_code == 422
    # Unauthenticated
    assert client.put("/api/admin/profile", json=base).status_code == 401


def test_admin_profile_photo_upload(client):
    token = _login(client)
    headers = {"Authorization": f"Bearer {token}"}

    uploaded = client.post(
        "/api/admin/uploads/photo",
        headers=headers,
        files={"file": ("photo.png", _png_bytes(), "image/png")},
    )
    assert uploaded.status_code == 201
    url = uploaded.json()["url"]
    assert url.startswith("/api/uploads/profile-") and url.endswith(".png")

    # The uploaded file is publicly served.
    fetched = client.get(url)
    assert fetched.status_code == 200
    assert fetched.content.startswith(b"\x89PNG")

    # Non-image content is refused regardless of the filename/content-type.
    fake = client.post(
        "/api/admin/uploads/photo",
        headers=headers,
        files={"file": ("evil.png", b"<script>alert(1)</script>", "image/png")},
    )
    assert fake.status_code == 422

    # Oversized files are refused.
    big = client.post(
        "/api/admin/uploads/photo",
        headers=headers,
        files={"file": ("big.png", _png_bytes() + b"\x00" * settings.MAX_UPLOAD_BYTES, "image/png")},
    )
    assert big.status_code == 413

    # Uploads require auth.
    assert client.post(
        "/api/admin/uploads/photo",
        files={"file": ("photo.png", _png_bytes(), "image/png")},
    ).status_code == 401

    # Unknown/traversal file names are 404.
    assert client.get("/api/uploads/..%2F..%2Fetc%2Fpasswd").status_code == 404


def test_cloudinary_upload_used_when_configured(client, monkeypatch):
    """When Cloudinary is configured, the upload goes there and returns its URL."""
    from app.services import media

    calls = {}

    def fake_configure():
        calls["configured"] = True

    def fake_upload(data, **kwargs):
        calls["bytes"] = len(data)
        calls["folder"] = kwargs.get("folder")
        return {"secure_url": "https://res.cloudinary.com/demo/image/upload/v1/portfolio/profile-test.png"}

    monkeypatch.setattr(media, "cloudinary_configured", lambda: True)
    monkeypatch.setattr(media, "_configure_cloudinary", fake_configure)
    monkeypatch.setattr(media.cloudinary.uploader, "upload", fake_upload)

    headers = {"Authorization": f"Bearer {_login(client)}"}
    response = client.post(
        "/api/admin/uploads/photo",
        headers=headers,
        files={"file": ("photo.png", _png_bytes(), "image/png")},
    )
    assert response.status_code == 201
    assert response.json()["url"].startswith("https://res.cloudinary.com/")
    assert calls["configured"] is True
    assert calls["folder"] == "portfolio/profile"
    assert calls["bytes"] > 0
