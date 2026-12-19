const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const FQBN_MAP = {
  uno: "arduino:avr:uno",
  nano: "arduino:avr:nano:cpu=atmega328",
  mega: "arduino:avr:mega"
};

app.post("/compile", (req, res) => {
  const { board = "uno", code } = req.body;
  if (!code) return res.status(400).json({ error: "No code provided" });

  const fqbn = FQBN_MAP[board] || FQBN_MAP.uno;
  const id = Date.now() + "_" + Math.random().toString(36).slice(2, 7);
  const sketchDir = path.join("/tmp", id);
  const buildDir = path.join("/tmp", id + "_build");

  try {
    fs.mkdirSync(sketchDir, { recursive: true });
    fs.mkdirSync(buildDir, { recursive: true });
    fs.writeFileSync(path.join(sketchDir, `${id}.ino`), code);

    execSync(`arduino-cli compile --fqbn ${fqbn} --output-dir ${buildDir} ${sketchDir}`, {
      timeout: 15000
    });

    const hexFile = path.join(buildDir, `${id}.ino.hex`);
    const hex = fs.readFileSync(hexFile, "utf8");
    res.json({ hex });
  } catch (err) {
    res.status(500).json({ error: err.stderr?.toString() || err.message });
  } finally {
    fs.rmSync(sketchDir, { recursive: true, force: true });
    fs.rmSync(buildDir, { recursive: true, force: true });
  }
});

app.get("/", (req, res) => res.send("Breadboard Basics Compiler Online"));
app.listen(process.env.PORT || 3000);
