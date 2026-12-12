document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      if (!response.ok) {
        throw new Error(`Failed to load activities: ${response.status}`);
      }
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      const selectedActivity = activitySelect.value;
      activitySelect.length = 1;

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;
        const availabilityClass = spotsLeft <= 0
          ? "availability-full"
          : spotsLeft < 4 ? "availability-low" : "";

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p class="${availabilityClass}"><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;

        const participants = document.createElement("div");
        participants.className = "participants";
        const heading = document.createElement("h5");
        heading.textContent = `Participants (${details.participants.length})`;
        participants.appendChild(heading);

        if (details.participants.length === 0) {
          const emptyMessage = document.createElement("p");
          emptyMessage.className = "participants-empty";
          emptyMessage.textContent = "No participants yet. Be the first to sign up!";
          participants.appendChild(emptyMessage);
        } else {
          const list = document.createElement("ul");
          const errorMessage = document.createElement("p");
          errorMessage.className = "participants-error";
          errorMessage.setAttribute("role", "alert");

          details.participants.forEach((email) => {
            const item = document.createElement("li");
            const label = document.createElement("span");
            label.textContent = email;
            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.className = "remove-participant";
            removeButton.textContent = "×";
            removeButton.setAttribute("aria-label", `Remove ${email} from ${name}`);
            removeButton.addEventListener("click", async () => {
              removeButton.disabled = true;
              errorMessage.textContent = "";
              try {
                const response = await fetch(
                  `/activities/${encodeURIComponent(name)}/signup?email=${encodeURIComponent(email)}`,
                  { method: "DELETE" }
                );
                const result = await response.json();
                if (!response.ok) {
                  throw new Error(result.detail || "Failed to remove participant.");
                }
                await fetchActivities();
              } catch (error) {
                errorMessage.textContent = "Failed to remove participant. Please try again.";
                console.error("Error removing participant:", error);
              } finally {
                removeButton.disabled = false;
              }
            });
            item.appendChild(label);
            item.appendChild(removeButton);
            list.appendChild(item);
          });
          participants.appendChild(list);
          participants.appendChild(errorMessage);
        }

        activityCard.appendChild(participants);
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
      activitySelect.value = selectedActivity;
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
