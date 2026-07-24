// Deletes EVERY smart home endpoint on the account.
// Paste into the DevTools console on your Alexa region's JSON tab (see README).
(async () => {
  const res = await fetch('/nexus/v1/graphql', {
    method: 'POST',
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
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
      headers: { "Accept": "application/json", "Content-Type": "application/json" }
    });
    console.log("Result:", result.status, result.statusText);
  }
  console.log("Done.");
})();
