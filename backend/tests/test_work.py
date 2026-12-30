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


def test_public_work_list(client):
    response = client.get("/api/work")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_work_admin_routes_require_auth(client):
    payload = {"kind": "Internship", "role": "Developer", "company": "Acme", "start_date": "Jun 2024"}
    assert client.get("/api/admin/work").status_code == 401
    assert client.post("/api/admin/work", json=payload).status_code == 401
    assert client.put("/api/admin/work/1", json=payload).status_code == 401
    assert client.delete("/api/admin/work/1").status_code == 401


def test_admin_can_crud_work(client):
    headers = _auth(client)

    created = client.post(
        "/api/admin/work",
        headers=headers,
        json={
            "kind": "Internship",
            "role": "Web Developer Intern",
            "company": "Acme Labs",
            "location": "Remote",
            "start_date": "Jun 2024",
            "end_date": "Aug 2024",
            "description": "Built internal dashboards.",
            "sort_order": 2,
        },
    )
    assert created.status_code == 201
    entry = created.json()
    work_id = entry["id"]
    assert entry["kind"] == "Internship"
    assert entry["role"] == "Web Developer Intern"

    # Visible on the public API.
    public = client.get("/api/work").json()
    assert any(item["id"] == work_id for item in public)

    # Update (employment, ongoing).
    updated = client.put(
        f"/api/admin/work/{work_id}",
        headers=headers,
        json={
            "kind": "Employment",
            "role": "Full Stack Developer",
            "company": "Acme Labs",
            "location": "Kolkata",
            "start_date": "Sep 2024",
            "end_date": "",
            "description": "Leading web projects.",
            "sort_order": 0,
        },
    )
    assert updated.status_code == 200
    assert updated.json()["kind"] == "Employment"
    assert updated.json()["end_date"] == ""

    # Delete.
    assert client.delete(f"/api/admin/work/{work_id}", headers=headers).status_code == 204
    assert all(item["id"] != work_id for item in client.get("/api/work").json())
    assert client.delete(f"/api/admin/work/{work_id}", headers=headers).status_code == 404


def test_work_validation(client):
    headers = _auth(client)
    base = {"kind": "Internship", "role": "Developer", "company": "Acme", "start_date": "Jun 2024"}
    assert client.post("/api/admin/work", headers=headers, json={**base, "kind": "Freelance"}).status_code == 422
    assert client.post("/api/admin/work", headers=headers, json={**base, "role": "   "}).status_code == 422
    assert client.post("/api/admin/work", headers=headers, json={**base, "company": ""}).status_code == 422
    assert client.post("/api/admin/work", headers=headers, json={**base, "start_date": ""}).status_code == 422
