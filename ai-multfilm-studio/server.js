import express from "express";
import dotenv from "dotenv";
import { InferenceClient } from "@huggingface/inference";
import ffmpegPath from "ffmpeg-static";
import { spawn } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";

dotenv.config();
const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(express.static("public"));

const PORT = process.env.PORT || 3000;
const HF_MODEL = process.env.HF_VIDEO_MODEL || "Wan-AI/Wan2.2-TI2V-5B";
const HF_PROVIDER = process.env.HF_PROVIDER || "fal-ai";

function splitText(text, count) {
  const sentences = (text.match(/[^.!?…]+[.!?…]*/g) || [text]).map(s => s.trim()).filter(Boolean);
  const chunks = Array.from({ length: count }, () => []);
  sentences.forEach((sentence, i) => chunks[Math.min(count - 1, Math.floor(i * count / sentences.length))].push(sentence));
  return chunks.map(c => c.join(" ")).filter(Boolean);
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath, args);
    let err = "";
    p.stderr.on("data", d => err += d.toString());
    p.on("error", reject);
    p.on("close", code => code === 0 ? resolve() : reject(new Error(err.slice(-1800) || `FFmpeg exit ${code}`)));
  });
}

async function makeSpeech(text, outFile, voice) {
  const r = await fetch("https://api.ovozai.uz/v1/audio/speech", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.OVOZAI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ input: text, voice, response_format: "mp3" })
  });
  if (!r.ok) {
    const body = await r.text();
    throw new Error(`OvozAI xatosi (${r.status}): ${body.slice(0, 700)}`);
  }
  await fs.writeFile(outFile, Buffer.from(await r.arrayBuffer()));
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    huggingFaceKey: Boolean(process.env.HF_TOKEN),
    ovozAiKey: Boolean(process.env.OVOZAI_API_KEY)
  });
});

app.post("/api/generate", async (req, res) => {
  const { idea, narration, style = "2D cartoon animation, clean flat vector cutout look", voice = "Charon", sceneCount = 3 } = req.body || {};
  if (!process.env.HF_TOKEN || !process.env.OVOZAI_API_KEY) {
    return res.status(500).json({ error: "Server API kalitlari sozlanmagan. Render Environment bo‘limini tekshiring." });
  }
  if (!idea?.trim() || !narration?.trim()) {
    return res.status(400).json({ error: "G‘oya va o‘qiladigan matnni kiriting." });
  }
  if (narration.trim().length < 20 || narration.trim().length > 20000) {
    return res.status(400).json({ error: "Ovoz matni 20 dan 20 000 belgigacha bo‘lishi kerak." });
  }
  const n = Math.max(1, Math.min(4, Number(sceneCount) || 3));
  const work = await fs.mkdtemp(path.join(os.tmpdir(), "multfilm-"));
  try {
    const client = new InferenceClient(process.env.HF_TOKEN);
    const narrationParts = splitText(narration.trim(), n);
    const sceneFiles = [];
    for (let i = 0; i < n; i++) {
      const beat = narrationParts[i] || narrationParts[narrationParts.length - 1] || narration;
      const prompt = [
        style,
        `Create a distinct animated film shot, scene ${i + 1} of ${n}.`,
        `Overall story idea: ${idea.trim()}.`,
        `This scene visually represents: ${beat}.`,
        "Show clear subject action, expressive characters, cinematic composition, coherent lighting, no written words, no captions, no logos.",
        "Keep the visual style consistent with the other scenes, but make this shot and its location/action distinct."
      ].join(" ");
      const result = await client.textToVideo(
        { inputs: prompt, model: HF_MODEL, parameters: { num_frames: 33, guidance_scale: 6 } },
        { provider: HF_PROVIDER }
      );
      const blob = result instanceof Blob ? result : result?.video;
      if (!blob) throw new Error("Hugging Face javobida video fayl topilmadi.");
      const file = path.join(work, `scene-${i + 1}.mp4`);
      await fs.writeFile(file, Buffer.from(await blob.arrayBuffer()));
      sceneFiles.push(file);
    }

    const audioFile = path.join(work, "voice.mp3");
    await makeSpeech(narration.trim(), audioFile, voice);

    const listFile = path.join(work, "concat.txt");
    await fs.writeFile(listFile, sceneFiles.map(f => `file '${f.replace(/'/g, "'\\''")}'`).join("\n"));
    const joined = path.join(work, "joined.mp4");
    await runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", joined]);

    const finalFile = path.join(work, "final.mp4");
    await runFfmpeg([
      "-y", "-i", joined, "-i", audioFile,
      "-map", "0:v:0", "-map", "1:a:0",
      "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", finalFile
    ]);

    const video = await fs.readFile(finalFile);
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Content-Disposition", `attachment; filename="ai-multfilm-${crypto.randomUUID().slice(0, 8)}.mp4"`);
    res.send(video);
  } catch (e) {
    console.error(e);
    res.status(502).json({
      error: e.message || "Video yaratishda xatolik.",
      hint: "Hugging Face video provayderi modelni qo‘llashi, token ruxsati va billing/kredit mavjudligi kerak. Birinchi sinovda 1 ta sahnani tanlang."
    });
  } finally {
    await fs.rm(work, { recursive: true, force: true }).catch(() => {});
  }
});

app.listen(PORT, () => console.log(`AI Multfilm Studio: http://localhost:${PORT}`));
