document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function createParticipantItem(activity, participant) {
    const participantItem = document.createElement("li");

    const participantEmail = document.createElement("span");
    participantEmail.textContent = participant;
    participantItem.appendChild(participantEmail);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "participant-remove";
    removeButton.setAttribute("aria-label", `Remove ${participant} from ${activity}`);
    removeButton.title = "Unregister participant";
    removeButton.dataset.activity = activity;
    removeButton.dataset.participant = participant;

    const removeIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    removeIcon.setAttribute("viewBox", "0 0 24 24");
    removeIcon.setAttribute("aria-hidden", "true");
    const removeIconPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    removeIconPath.setAttribute(
      "d",
      "M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 10v7m4-7v7"
    );
    removeIcon.appendChild(removeIconPath);
    removeButton.appendChild(removeIcon);
    participantItem.appendChild(removeButton);

    return participantItem;
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p class="activity-availability">
            <strong>Availability:</strong> <span>${spotsLeft} spots left</span>
          </p>
        `;
        activityCard.dataset.spotsLeft = spotsLeft;
        activityCard.dataset.activity = name;

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";

        const participantsHeading = document.createElement("h5");
        participantsHeading.textContent = "Participants:";
        participantsSection.appendChild(participantsHeading);

        if (details.participants.length > 0) {
          const participantsList = document.createElement("ul");
          details.participants.forEach((participant) => {
            participantsList.appendChild(createParticipantItem(name, participant));
          });
          participantsSection.appendChild(participantsList);
        } else {
          const emptyMessage = document.createElement("p");
          emptyMessage.className = "participants-empty";
          emptyMessage.textContent = "No participants yet.";
          participantsSection.appendChild(emptyMessage);
        }

        activityCard.appendChild(participantsSection);
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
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
        const activityCard = Array.from(activitiesList.querySelectorAll(".activity-card"))
          .find((card) => card.dataset.activity === activity);
        if (activityCard) {
          const participantsSection = activityCard.querySelector(".participants-section");
          let participantsList = participantsSection.querySelector("ul");
          if (!participantsList) {
            participantsList = document.createElement("ul");
            participantsSection.querySelector(".participants-empty").replaceWith(participantsList);
          }
          participantsList.appendChild(createParticipantItem(activity, email));

          const spotsLeft = Number(activityCard.dataset.spotsLeft) - 1;
          activityCard.dataset.spotsLeft = spotsLeft;
          activityCard.querySelector(".activity-availability span").textContent =
            `${spotsLeft} spots left`;
        }

        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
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

  activitiesList.addEventListener("click", async (event) => {
    const removeButton = event.target.closest(".participant-remove");
    if (!removeButton || removeButton.disabled) {
      return;
    }

    const { activity, participant } = removeButton.dataset;
    removeButton.disabled = true;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(participant)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to unregister participant.");
      }

      const activityCard = removeButton.closest(".activity-card");
      const participantsList = removeButton.closest("ul");
      removeButton.closest("li").remove();

      const spotsLeft = Number(activityCard.dataset.spotsLeft) + 1;
      activityCard.dataset.spotsLeft = spotsLeft;
      activityCard.querySelector(".activity-availability span").textContent =
        `${spotsLeft} spots left`;

      if (participantsList.children.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "participants-empty";
        emptyMessage.textContent = "No participants yet.";
        participantsList.replaceWith(emptyMessage);
      }

      messageDiv.textContent = result.message;
      messageDiv.className = "success";
      messageDiv.classList.remove("hidden");
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = error.message || "Failed to unregister participant.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      removeButton.disabled = false;
      console.error("Error unregistering participant:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
