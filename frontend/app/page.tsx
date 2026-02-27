"use client";
import { useState, useEffect } from "react";
import axios from "axios";

type UploadHistoryItem = {
  name: string;
  sizeMB: number;
  timestamp: string;
};

export default function Home() {
  const [view, setView] = useState<"upload" | "chat">("upload");
  const [files, setFiles] = useState<FileList | null>(null);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [uploadHistory, setUploadHistory] = useState<UploadHistoryItem[]>([]);
  const [uploadStatus, setUploadStatus] = useState<{
    type: "success" | "error" | "info" | null;
    message: string;
  } | null>(null);

  // Load history
  useEffect(() => {
    try {
      const saved = localStorage.getItem("cheatmate_upload_history");
      if (saved) setUploadHistory(JSON.parse(saved));
    } catch (err) {
      console.warn("Failed to load upload history", err);
    }
  }, []);

  // Save history
  useEffect(() => {
    if (uploadHistory.length > 0) {
      localStorage.setItem("cheatmate_upload_history", JSON.stringify(uploadHistory));
    }
  }, [uploadHistory]);

  const addToHistory = (fileList: FileList) => {
    const now = new Date();
    const newItems: UploadHistoryItem[] = Array.from(fileList).map((file) => ({
      name: file.name,
      sizeMB: file.size / (1024 * 1024),
      timestamp: now.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
    }));

    setUploadHistory((prev) => {
      const existing = new Set(prev.map((i) => i.name));
      const filtered = newItems.filter((i) => !existing.has(i.name));
      return [...filtered, ...prev].slice(0, 20);
    });
  };

  const uploadFiles = async () => {
    if (!files || files.length === 0) {
      setUploadStatus({ type: "info", message: "Please select at least one file." });
      return;
    }

    setIsUploading(true);
    setUploadStatus(null);

    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append("files", file));

    try {
      await axios.post("http://localhost:8002/upload", formData);

      setUploadStatus({
        type: "success",
        message: `Successfully processed ${files.length} file${files.length === 1 ? "" : "s"}! Ready to chat.`,
      });
      addToHistory(files);
      setFiles(null);

      // Auto-hide after 8 seconds
      setTimeout(() => setUploadStatus(null), 8000);
    } catch (err: any) {
      console.error("Upload failed:", err);
      const msg = err.response?.data?.detail || err.message || "Upload failed";
      setUploadStatus({ type: "error", message: msg });
    } finally {
      setIsUploading(false);
    }
  };

  const sendMessage = async () => {
    if (!question.trim()) return;
    setIsSending(true);

    const newMessages = [...messages, { role: "user" as const, content: question }];
    setMessages(newMessages);
    setQuestion("");

    try {
      const res = await axios.post("http://localhost:8002/chat", { question });
      setMessages([...newMessages, { role: "assistant" as const, content: res.data.answer }]);
    } catch (err) {
      console.error("Chat error:", err);
      setMessages([
        ...newMessages,
        { role: "assistant", content: "Sorry, could not get response from server." },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const clearHistory = () => {
    setUploadHistory([]);
    localStorage.removeItem("cheatmate_upload_history");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-72 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col z-10">
        <div className="p-6 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl flex items-center justify-center text-white font-bold text-xl">
              C
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">CheatMate</h1>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setView("upload")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors ${
              view === "upload"
                ? "bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
          >
            <span className="text-xl">↑</span> Upload & Process
          </button>
          <button
            onClick={() => setView("chat")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors ${
              view === "chat"
                ? "bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
          >
            <span className="text-xl">💬</span> Study Chat
          </button>
        </nav>

        <div className="p-6 text-xs text-gray-500 dark:text-gray-600 text-center border-t border-gray-200 dark:border-gray-800 mt-auto">
          © 2026 CheatMate — AI-Powered Learning Assistant
          <br />
          Created by Hatheem Rafeek
        </div>
      </aside>

      {/* Main */}
      <main className="ml-72 min-h-screen flex flex-col">
        {view === "upload" ? (
          <div className="flex-1 p-8 pb-16 max-w-5xl mx-auto w-full">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Prepare Your Study Session
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-10">
              Upload lecture notes, slides, or textbooks — CheatMate will process them for you.
            </p>

            {/* Drop zone */}
            <div className="bg-white dark:bg-gray-800/80 rounded-2xl shadow-lg border-2 border-dashed border-gray-400 dark:border-gray-600 p-12 text-center flex flex-col items-center justify-center gap-6 hover:border-orange-400 transition-colors min-h-[340px]">
              <div className="w-20 h-20 rounded-full bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center text-5xl text-orange-600 dark:text-orange-400">
                ↑
              </div>
              <div>
                <h3 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-3">
                  Drop your files here
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  PDF, DOCX, TXT • max 25 MB per file
                </p>
              </div>
              <label className="cursor-pointer">
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt"
                  onChange={(e) => setFiles(e.target.files)}
                  disabled={isUploading}
                  className="hidden"
                />
                <span
                  className={`inline-flex px-8 py-4 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-xl shadow transition ${
                    isUploading ? "opacity-60 cursor-not-allowed" : ""
                  }`}
                >
                  {isUploading ? "Waiting..." : "Select Files"}
                </span>
              </label>
            </div>

            {/* Queued files + status */}
            {(files?.length || uploadStatus) && (
              <div className="mt-10 bg-white dark:bg-gray-800 rounded-2xl shadow p-6">
                {files && files.length > 0 && (
                  <>
                    <div className="flex justify-between items-center mb-5">
                      <h4 className="font-semibold text-lg text-gray-900 dark:text-white">
                        Queued Files ({files.length})
                      </h4>
                      <button
                        onClick={() => setFiles(null)}
                        className="text-sm text-orange-600 dark:text-orange-400 hover:underline"
                      >
                        Clear all
                      </button>
                    </div>

                    <div className="space-y-3 mb-6 max-h-72 overflow-y-auto pr-2">
                      {Array.from(files).map((file, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl"
                        >
                          <div className="flex items-center gap-4 truncate">
                            <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center text-xl flex-shrink-0">
                              📄
                            </div>
                            <div className="truncate">
                              <p className="font-medium text-gray-900 dark:text-white">{file.name}</p>
                              <p className="text-sm text-gray-500 dark:text-gray-400">
                                {(file.size / 1024 / 1024).toFixed(1)} MB
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              const dt = new DataTransfer();
                              Array.from(files)
                                .filter((_, idx) => idx !== i)
                                .forEach((f) => dt.items.add(f));
                              setFiles(dt.files.length ? dt.files : null);
                            }}
                            className="text-gray-400 hover:text-red-500 text-2xl px-2"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <div className="flex flex-col gap-4">
                  {files && files.length > 0 && (
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        Estimated time: ~{Math.ceil(files.length * 15)} seconds
                      </div>

                      <button
                        onClick={uploadFiles}
                        disabled={isUploading}
                        className={`
                          px-8 py-3 rounded-xl font-medium text-white shadow transition-all flex items-center gap-2
                          ${
                            isUploading
                              ? "bg-gray-500 cursor-not-allowed"
                              : "bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700"
                          }
                        `}
                      >
                        {isUploading ? (
                          <>
                            <svg
                              className="animate-spin h-5 w-5 text-white"
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              />
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8v8h8a8 8 0 01-16 0z"
                              />
                            </svg>
                            Processing...
                          </>
                        ) : (
                          "Start Processing"
                        )}
                      </button>
                    </div>
                  )}

                  {uploadStatus && (
                    <div
                      className={`
                        p-4 rounded-xl border-l-4 flex items-center gap-3 text-base font-medium
                        ${
                          uploadStatus.type === "success"
                            ? "bg-green-50 border-green-500 text-green-800 dark:bg-green-950/40 dark:text-green-200"
                            : uploadStatus.type === "error"
                            ? "bg-red-50 border-red-500 text-red-800 dark:bg-red-950/40 dark:text-red-200"
                            : "bg-blue-50 border-blue-500 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200"
                        }
                      `}
                    >
                      <span className="text-xl">
                        {uploadStatus.type === "success"
                          ? "✓"
                          : uploadStatus.type === "error"
                          ? "!"
                          : "i"}
                      </span>
                      <span>{uploadStatus.message}</span>
                      <button
                        onClick={() => setUploadStatus(null)}
                        className="ml-auto text-sm opacity-70 hover:opacity-100"
                      >
                        dismiss
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* History */}
            <div className="mt-12">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Recent Uploads</h3>
                {uploadHistory.length > 0 && (
                  <button
                    onClick={clearHistory}
                    className="text-sm text-orange-600 dark:text-orange-400 hover:underline"
                  >
                    Clear history
                  </button>
                )}
              </div>

              {uploadHistory.length === 0 ? (
                <div className="bg-white dark:bg-gray-800 rounded-xl p-8 text-center text-gray-500 dark:text-gray-400">
                  No files processed yet.
                </div>
              ) : (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow divide-y divide-gray-100 dark:divide-gray-700 max-h-80 overflow-y-auto">
                  {uploadHistory.map((item, i) => (
                    <div
                      key={i}
                      className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors flex items-center gap-4"
                    >
                      <div className="w-10 h-10 bg-orange-100 dark:bg-orange-950/40 rounded-lg flex items-center justify-center text-xl text-orange-600 dark:text-orange-400 flex-shrink-0">
                        📄
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white truncate">{item.name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {item.sizeMB.toFixed(1)} MB • {item.timestamp}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          // ────────────────────────────────────────────────
          //                  CHAT VIEW (unchanged)
          // ────────────────────────────────────────────────
          <div className="flex flex-col flex-1">
            <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-5xl mx-auto w-full">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 dark:text-gray-400">
                  <div className="w-20 h-20 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-5xl mb-6">
                    💬
                  </div>
                  <p className="text-xl font-medium mb-3">Ready to study?</p>
                  <p>Ask anything about your uploaded materials…</p>
                </div>
              ) : (
                messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-6 py-4 shadow-sm ${
                        msg.role === "user"
                          ? "bg-orange-600 text-white"
                          : "bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700"
                      }`}
                    >
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    </div>
                  </div>
                ))
              )}

              {isSending && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl px-6 py-4">
                    <p className="text-gray-500 dark:text-gray-400">Thinking...</p>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-gray-200 dark:border-gray-800 p-6 bg-white dark:bg-gray-900 sticky bottom-0 z-10">
              <div className="flex gap-4 max-w-4xl mx-auto">
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !isSending && sendMessage()}
                  placeholder="Ask CheatMate anything about your documents..."
                  disabled={isSending}
                  className="flex-1 px-6 py-4 border border-gray-300 dark:border-gray-700 rounded-full focus:outline-none focus:ring-2 focus:ring-orange-500 dark:bg-gray-800 dark:text-white disabled:opacity-60"
                />
                <button
                  onClick={sendMessage}
                  disabled={isSending || !question.trim()}
                  className="px-10 py-4 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-full transition shadow-md disabled:opacity-50"
                >
                  {isSending ? "Sending..." : "Send"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}