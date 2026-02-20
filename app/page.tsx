"use client";

import { useState, useRef } from "react";

export default function Home() {
  const [url, setUrl] = useState("");
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [downloading, setDownloading] = useState(false);

  const controllerRef = useRef<AbortController | null>(null);

  async function downloadFile() {
    if (!url) return;

    setDownloading(true);
    setProgress(0);
    setSpeed(0);

    try {
      // 1️⃣ Get file info via serverless proxy
      const infoRes = await fetch(`/api/proxy?url=${encodeURIComponent(url)}`);
      const info = await infoRes.json();

      if (!info.fileSize || Number(info.fileSize) === 0) {
        alert("Cannot get file size. Download may fail.");
        setDownloading(false);
        return;
      }

      const fileSize = Number(info.fileSize);
      const threads = 4; // adjustable
      const chunkSize = Math.ceil(fileSize / threads);
      const chunks: ArrayBuffer[] = [];
      const startTime = Date.now();

      controllerRef.current = new AbortController();

      const downloadChunk = async (start: number, end: number, index: number) => {
        const res = await fetch(url, {
          headers: { Range: `bytes=${start}-${end}` },
          signal: controllerRef.current?.signal,
        });
        if (!res.ok) throw new Error("Failed to fetch chunk");

        const buffer = await res.arrayBuffer();
        chunks[index] = buffer; // store in order
        setProgress((prev) => prev + (buffer.byteLength / fileSize) * 100);
      };

      const promises = [];
      for (let i = 0; i < threads; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize - 1, fileSize - 1);
        promises.push(downloadChunk(start, end, i));
      }

      await Promise.all(promises);

      // 2️⃣ Merge chunks and download
      const blob = new Blob(chunks);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);

      const fileName = url.split("/").pop() || "downloaded-file";
      link.download = fileName;
      link.click();

      const timeTaken = (Date.now() - startTime) / 1000;
      setSpeed(fileSize / 1024 / 1024 / timeTaken);
      setDownloading(false);
    } catch (err: any) {
      if (err.name === "AbortError") alert("Download paused");
      else alert("Download failed: " + err.message);
      setDownloading(false);
    }
  }

  function pauseDownload() {
    controllerRef.current?.abort();
    setDownloading(false);
  }

  return (
    <main className="flex flex-col items-center gap-4 p-10">
      <h1 className="text-3xl font-bold mb-4">IDM Clone (Vercel)</h1>

      <input
        className="border p-2 w-96"
        placeholder="Paste file URL..."
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />

      <div className="flex gap-2 mt-2">
        <button
          onClick={downloadFile}
          className="bg-blue-500 text-white px-4 py-2 rounded disabled:bg-gray-400"
          disabled={downloading}
        >
          Download
        </button>

        <button
          onClick={pauseDownload}
          className="bg-red-500 text-white px-4 py-2 rounded"
          disabled={!downloading}
        >
          Pause
        </button>
      </div>

      <div className="w-96 bg-gray-200 h-4 rounded mt-4">
        <div
          className="bg-green-500 h-4 rounded"
          style={{ width: `${progress}%` }}
        />
      </div>

      <p>Progress: {progress.toFixed(2)}%</p>
      <p>Speed: {speed.toFixed(2)} MB/s</p>
    </main>
  );
}