// Same as delete-all.js, but sends a CSRF token — use this if delete-all.js
// fails with a CSRF-related error. See README for how to obtain the token.
const csrf = 'PASTE_YOUR_CSRF_TOKEN_HERE';

(async () => {
  const res = await fetch('/nexus/v1/graphql', {
    method: 'POST',
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "anti-csrftoken-a2z": csrf
    },
    body: JSON.stringify({
      query: `{ endpoints { items { friendlyName legacyAppliance { applianceId } } } }`
    })
  });
  const devices = await res.json();
  if (devices.errors) {
    console.error("GraphQL errors:", JSON.stringify(devices.errors, null, 2));
    throw new Error("GraphQL query failed");
  }

  const items = devices.data.endpoints.items;
  console.log(`Found ${items.length} device(s) to delete.`);

  for (const device of items) {
    console.log("Deleting:", device.friendlyName, device.legacyAppliance.applianceId);
    const result = await fetch(`/api/phoenix/appliance/${encodeURIComponent(device.legacyAppliance.applianceId)}`, {
      method: "DELETE",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "anti-csrftoken-a2z": csrf
      }
    });
    console.log("Result:", result.status, result.statusText);
  }
  console.log("Done.");
})();
