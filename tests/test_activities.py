import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from src.app import app, activities


class ActivityTests(unittest.TestCase):
    def setUp(self):
        self.activities = {
            "Chess Club": {
                "description": "Practice chess",
                "schedule": "Fridays",
                "max_participants": 12,
                "participants": ["one@example.com"],
            },
            "Art Club": {
                "description": "Make art",
                "schedule": "Wednesdays",
                "max_participants": 18,
                "participants": [],
            },
        }
        self.activities_patch = patch.dict(activities, self.activities, clear=True)
        self.activities_patch.start()
        self.addCleanup(self.activities_patch.stop)
        self.client = TestClient(app)

    def test_lists_activities(self):
        # Arrange
        expected_activities = self.activities

        # Act
        response = self.client.get("/activities")

        # Assert
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), expected_activities)

    def test_signs_up_student_for_activity(self):
        # Arrange
        activity_name = "Chess Club"
        email = "new@example.com"

        # Act
        response = self.client.post(
            f"/activities/{activity_name.replace(' ', '%20')}/signup",
            params={"email": email},
        )

        # Assert
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {"message": "Signed up new@example.com for Chess Club"},
        )
        self.assertEqual(
            activities[activity_name]["participants"],
            ["one@example.com", email],
        )

    def test_signup_for_unknown_activity_returns_404(self):
        # Arrange
        activity_name = "Missing Club"
        email = "new@example.com"

        # Act
        response = self.client.post(
            f"/activities/{activity_name.replace(' ', '%20')}/signup",
            params={"email": email},
        )

        # Assert
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json(), {"detail": "Activity not found"})
        self.assertEqual(activities["Chess Club"]["participants"], ["one@example.com"])

    def test_duplicate_signup_returns_400_without_changing_participants(self):
        # Arrange
        activity_name = "Chess Club"
        email = "one@example.com"

        # Act
        response = self.client.post(
            f"/activities/{activity_name.replace(' ', '%20')}/signup",
            params={"email": email},
        )

        # Assert
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {"detail": "Student already signed up for this activity"},
        )
        self.assertEqual(activities[activity_name]["participants"], [email])


if __name__ == "__main__":
    unittest.main()
