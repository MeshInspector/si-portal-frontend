export const buildViewerWidgetSnippet = (accountKey: string) => `<script>
  const ACCOUNT_KEY = "${accountKey}"; // This is your SmileInspector account key.

  const viewer = new SIViewerWidget.SIViewerWidget({
    accountKey: ACCOUNT_KEY,
    caseCode: "1234567890", // Case code to be opened in the viewer.
    container: "#viewer-container", // Div element where the viewer will be rendered.
    width: "100%", // Optional. Width of the viewer. You can use numbers for pixels or percentages.
    height: "100%" // Optional. Height of the viewer. You can use numbers for pixels or percentages.
    autoAuth: false // Optional. Whether to automatically redirect to auth instead of showing a button that opens a login popup. Default is false.
    openButtonLabel: "Open", // Optional. Label for the open/sign-in button
    openButtonClass: "custom-button-class", // Optional. CSS class(es) to apply to the open/sign-in button
    openButtonId: "opn-btn" // Optional. id attribute for the open/sign-in button
  });

  // All handlers are optional.

  viewer.on("si-viewer:initialized", () => {
    console.log("[EVENT] Viewer is ready");
  });

  viewer.on("si-viewer:authentication-success", () => {
    console.log("[EVENT] Authorization has passed");
  });

  viewer.on("si-viewer:error", (error) => {
    console.log(\`[EVENT] Error: \${error.message}\`);
  });

  viewer.on("si-viewer:setup-status-changed", (data) => { // data: {"caseId":"1234567890","isMainSetup":false,"newStatus":"Rejected","oldStatus":"None","parentSetupName":"Setup 1","parentSetupUid":"11111111-1111-4111-8111-111111111111","revisionComment":"test comment","setupName":"Setup 1.1","setupUid":"22222222-2222-4222-8222-222222222222"}
    console.log(\`[EVENT] Approve or Reject has been clicked: \${JSON.stringify(data)}\`);
  });

  viewer.on("si-viewer:edit-mode-entered", () => {
    console.log("[EVENT] Edit has been clicked");
  });

  viewer.on("si-viewer:revision-saved", (data) => {
    console.log(\`[EVENT] New revision has been saved: \${JSON.stringify(data)}\`); // data: {"caseId":"1234567890","isMainSetup":false,"parentSetupName":"Setup 1","parentSetupUid":"11111111-1111-4111-8111-111111111111","setupName":"Setup 1.1","setupUid":"22222222-2222-4222-8222-222222222222"}
  });

  viewer.on("si-viewer:edit-mode-exited", () => {
    console.log("[EVENT] Exited edit mode");
  });

  document.getElementById("logout-btn").addEventListener("click", () => {
    console.log("[ACTION] Logging out...");
    viewer.logout(true);
  });
</script>`
