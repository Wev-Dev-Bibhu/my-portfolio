def test_profile(client):
    response = client.get("/api/profile")
    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "Bibhuti Ranjan Das"
    assert len(body["projects"]) == 4
    assert len(body["skills"]) == 10
    assert len(body["socials"]) == 5


def test_projects(client):
    response = client.get("/api/projects")
    assert response.status_code == 200
    projects = response.json()
    assert {p["title"] for p in projects} == {
        "Aryan Photography",
        "Giet Notes",
        "KrishnaTrix",
        "dHOBIGHAT",
    }


def test_skills(client):
    response = client.get("/api/skills")
    assert response.status_code == 200
    skills = {s["name"]: s["level"] for s in response.json()}
    assert skills["React JS"] == 70
    assert skills["Laravel"] == 30
