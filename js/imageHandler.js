// ── IMAGE HANDLER ──
let pendingImage = null;

function initImageHandler() {
  const fileInput = document.getElementById("fileInput");
  fileInput.addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const base64 = ev.target.result.split(",")[1];
      const previewUrl = ev.target.result;
      pendingImage = { base64, mediaType: file.type, previewUrl };
      document.getElementById("imagePreview").src = previewUrl;
      document.getElementById("imagePreviewBar").classList.remove("hidden");
    };
    reader.readAsDataURL(file);
    fileInput.value = "";
  });
  document.getElementById("removeImg").addEventListener("click", clearImage);
}

function clearImage() {
  pendingImage = null;
  document.getElementById("imagePreviewBar").classList.add("hidden");
  document.getElementById("imagePreview").src = "";
}
