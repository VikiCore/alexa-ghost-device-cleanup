// Deletes scenes/scripts/automations (SCENE_TRIGGER / ACTIVITY_TRIGGER)
// exposed by a given manufacturer (e.g. Home Assistant scenes/scripts show
// up in Alexa as "scenes").
//
// The deletion loop at the bottom is commented out on purpose: run this once
// to preview the "scenesToProcess" list, confirm it looks right, then
// uncomment and re-run to actually delete.
const MANUFACTURER_FILTER = "Home Assistant"; // <-- adjust to your case

(async () => {
  const res = await fetch('/nexus/v1/graphql', {
    method: 'POST',
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({
      query: `{
        endpoints {
          items {
            friendlyName
            legacyAppliance { applianceId manufacturerName applianceTypes connectedVia }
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

  const scenesToProcess = devices.data.endpoints.items
    .filter(device => {
      const matchesManufacturer = device.legacyAppliance?.manufacturerName === MANUFACTURER_FILTER;
      const matchesType = device.legacyAppliance?.applianceTypes?.some(t =>
        t === "SCENE_TRIGGER" || t === "ACTIVITY_TRIGGER"
      );
      return matchesManufacturer && matchesType;
    })
    .sort((a, b) => a.friendlyName.localeCompare(b.friendlyName))
    .map(device => ({
      friendlyName: device.friendlyName,
      applianceId: device.legacyAppliance.applianceId,
      type: device.legacyAppliance.applianceTypes[0]
    }));

  console.log(`Found ${scenesToProcess.length} scene(s)/script(s) matching "${MANUFACTURER_FILTER}".`);
  scenesToProcess.forEach(d => console.log(` - [${d.type}] ${d.friendlyName}`));
  console.log("scenesToProcess:", scenesToProcess);

  // Uncomment to actually delete after reviewing the list above:
  /*
  for (const scene of scenesToProcess) {
    console.log("Deleting:", scene.friendlyName, `(${scene.type})`, scene.applianceId);
    const result = await fetch(`/api/phoenix/appliance/${encodeURIComponent(scene.applianceId)}`, {
      method: "DELETE",
      headers: { "Accept": "application/json", "Content-Type": "application/json" }
    });
    console.log("Result:", result.status, result.statusText);
  }
  console.log("Done.");
  */
})();
