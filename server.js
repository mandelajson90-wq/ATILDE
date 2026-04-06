const express = require("express");
const path = require("path");

const app = express();

// Sirve todos los archivos estáticos de la carpeta actual
app.use(express.static(path.join(__dirname)));

// Por si alguien entra a cualquier ruta, devuelve el index.html
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ JERENIC corriendo en puerto ${PORT}`);
});
