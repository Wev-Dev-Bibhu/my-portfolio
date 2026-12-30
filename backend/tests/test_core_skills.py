from app.config import settings


def _login(client):
    response = client.post(
        "/api/admin/login",
        json={"username": settings.ADMIN_USERNAME, "password": settings.ADMIN_PASSWORD},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def _auth(client):
    return {"Authorization": f"Bearer {_login(client)}"}


def test_public_core_skills_list(client):
    response = client.get("/api/core-skills")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_core_skills_admin_routes_require_auth(client):
    payload = {"name": "Communication"}
    assert client.get("/api/admin/core-skills").status_code == 401
    assert client.post("/api/admin/core-skills", json=payload).status_code == 401
    assert client.put("/api/admin/core-skills/1", json=payload).status_code == 401
    assert client.delete("/api/admin/core-skills/1").status_code == 401


def test_admin_can_crud_core_skill(client):
    headers = _auth(client)
    created = client.post(
        "/api/admin/core-skills",
        headers=headers,
        json={"name": "Problem Solving", "sort_order": 1},
    )
    assert created.status_code == 201
    skill = created.json()
    skill_id = skill["id"]
    assert skill["name"] == "Problem Solving"
    assert skill["sort_order"] == 1
    assert "level" not in skill

    public = client.get("/api/core-skills").json()
    assert any(item["id"] == skill_id and item["name"] == "Problem Solving" for item in public)

    updated = client.put(
        f"/api/admin/core-skills/{skill_id}",
        headers=headers,
        json={"name": "Problem Solving & Debugging", "sort_order": 0},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Problem Solving & Debugging"
    assert "level" not in updated.json()

    assert client.delete(f"/api/admin/core-skills/{skill_id}", headers=headers).status_code == 204
    assert all(item["id"] != skill_id for item in client.get("/api/core-skills").json())
    assert client.delete(f"/api/admin/core-skills/{skill_id}", headers=headers).status_code == 404


def test_core_skill_validation(client):
    headers = _auth(client)
    assert client.post("/api/admin/core-skills", headers=headers, json={"name": "  "}).status_code == 422
    assert client.post("/api/admin/core-skills", headers=headers, json={"name": "X", "sort_order": -5}).status_code == 422
