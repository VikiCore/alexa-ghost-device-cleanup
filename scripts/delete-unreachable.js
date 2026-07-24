// Deletes only endpoints currently reporting UNREACHABLE reachability.
// Useful for clearing ghost devices left behind by a removed/broken skill
// integration while keeping devices that are still active.
(async () => {
  const res = await fetch('/nexus/v1/graphql', {
    method: 'POST',
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({
      query: `{ endpoints { items { friendlyName legacyAppliance { applianceId } features { name properties { ... on Reachability { reachabilityStatusValue } } } } } }`
    })
  });
  const devices = await res.json();
  if (devices.errors) {
    console.error("GraphQL errors:", JSON.stringify(devices.errors, null, 2));
    throw new Error("GraphQL query failed");
  }

  const unreachable = devices.data.endpoints.items.filter(device => {
    const reachability = device.features
      .flatMap(f => f.properties)
      .find(p => p?.reachabilityStatusValue !== undefined);
    return reachability?.reachabilityStatusValue === "UNREACHABLE";
  });

  console.log(`Found ${unreachable.length} unreachable device(s) out of ${devices.data.endpoints.items.length} total.`);
  [...unreachable].sort((a, b) => a.friendlyName.localeCompare(b.friendlyName))
    .forEach(d => console.log(" -", d.friendlyName));

  for (const device of unreachable) {
    console.log("Deleting:", device.friendlyName, device.legacyAppliance.applianceId);
    const result = await fetch(`/api/phoenix/appliance/${encodeURIComponent(device.legacyAppliance.applianceId)}`, {
      method: "DELETE",
      headers: { "Accept": "application/json", "Content-Type": "application/json" }
    });
    console.log("Result:", result.status, result.statusText);
  }
  console.log("Done.");
})();
