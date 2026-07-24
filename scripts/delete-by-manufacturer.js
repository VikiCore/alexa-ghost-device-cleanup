// Deletes endpoints matching a given manufacturerName (e.g. "Home Assistant"),
// optionally restricted to UNREACHABLE ones.
//
// The deletion loop at the bottom is commented out on purpose: run this once
// to preview the "toProcess" list, confirm it looks right, then uncomment
// and re-run to actually delete.
const MANUFACTURER_FILTER = "Home Assistant"; // <-- adjust to your case
const ONLY_UNREACHABLE = true; // set to false to delete regardless of reachability

(async () => {
  const res = await fetch('/nexus/v1/graphql', {
    method: 'POST',
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({
      query: `{
        endpoints {
          items {
            friendlyName
            legacyAppliance { applianceId manufacturerName connectedVia }
            features { name properties { ... on Reachability { reachabilityStatusValue } } }
          }
        }
      }`
    })
  });
  const devices = await res.json();
  if (devices.errors) {
    console.error("GraphQL errors:", JSON.stringify(devices.errors, null, 2));
    throw new Error("GraphQL query failed");
  }

  const toProcess = devices.data.endpoints.items
    .filter(device => {
      const matchesManufacturer = device.legacyAppliance?.manufacturerName === MANUFACTURER_FILTER;
      if (!ONLY_UNREACHABLE) return matchesManufacturer;

      const reachability = device.features
        .flatMap(f => f.properties)
        .find(p => p?.reachabilityStatusValue !== undefined);
      return matchesManufacturer && reachability?.reachabilityStatusValue === "UNREACHABLE";
    })
    .sort((a, b) => a.friendlyName.localeCompare(b.friendlyName))
    .map(device => ({
      friendlyName: device.friendlyName,
      applianceId: device.legacyAppliance.applianceId
    }));

  console.log(`Found ${toProcess.length} device(s) matching "${MANUFACTURER_FILTER}"${ONLY_UNREACHABLE ? " (unreachable only)" : ""}.`);
  toProcess.forEach(d => console.log(" -", d.friendlyName));
  console.log("toProcess:", toProcess);

  // Uncomment to actually delete after reviewing the list above:
  /*
  for (const device of toProcess) {
    console.log("Deleting:", device.friendlyName, device.applianceId);
    const result = await fetch(`/api/phoenix/appliance/${encodeURIComponent(device.applianceId)}`, {
      method: "DELETE",
      headers: { "Accept": "application/json", "Content-Type": "application/json" }
    });
    console.log("Result:", result.status, result.statusText);
  }
  console.log("Done.");
  */
})();
