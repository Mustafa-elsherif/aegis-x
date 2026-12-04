import { useState, useRef, useEffect } from "react";
import { sendChatMessage, type ChatMessage } from "./api";

interface AssistantChatProps {
  runId: string;
  lang: string;
  t: any;
}

export function AssistantChat({ runId, lang, t }: AssistantChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: t.chatWelcome, lang }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMessage: ChatMessage = { role: "user", content: input, lang };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await sendChatMessage(runId, [...messages, userMessage], lang);
      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: response.response,
        lang,
        sources: response.sources,
        what_if_triggered: response.what_if_triggered,
      };
      setMessages((prev) => [...prev, assistantMessage]);
      if (response.what_if_triggered) {
        // The parent component will handle launching what-if view
        window.dispatchEvent(new CustomEvent("what-if-triggered", { detail: { runId } }));
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `${t.chatError}: ${err instanceof Error ? err.message : String(err)}`, lang },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      setMediaRecorder(recorder);
      setAudioChunks([]);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          setAudioChunks((prev) => [...prev, e.data]);
        }
      };
      recorder.onstop = async () => {
        new Blob(audioChunks, { type: "audio/webm" });
        // In a real implementation, this would be sent to a speech-to-text service
        // For now, we'll just show a placeholder
        setMessages((prev) => [
          ...prev,
          { role: "user", content: t.voiceInputPlaceholder, lang },
        ]);
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.start();
      setRecording(true);
    } catch (err) {
      console.error("Voice recording failed:", err);
    }
  };

  const stopRecording = () => {
    mediaRecorder?.stop();
    setRecording(false);
  };

  return (
    <section className="assistant-chat">
      <h2>{t.chatTitle}</h2>
      <div className="chat-messages" role="log" aria-live="polite">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-message chat-message--${msg.role}`}>
            <div className="chat-bubble">
              <p>{msg.content}</p>
              {msg.sources && msg.sources.length > 0 && (
                <details className="chat-sources">
                  <summary>{t.chatSources}</summary>
                  <ul>
                    {msg.sources.map((s, j) => (
                      <li key={j}>{s}</li>
                    ))}
                  </ul>
                </details>
              )}
              {msg.what_if_triggered && (
                <span className="chat-whatif-badge">{t.chatWhatIfTriggered}</span>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t.chatPlaceholder}
          rows={3}
          disabled={loading}
          aria-label={t.chatInputLabel}
        />
        <div className="chat-actions">
          <button
            type="button"
            className={`chat-voice ${recording ? "recording" : ""}`}
            onClick={recording ? stopRecording : startRecording}
            disabled={loading}
            aria-label={recording ? t.voiceStop : t.voiceStart}
          >
            {recording ? t.voiceStop : t.voiceStart}
          </button>
          <button
            type="button"
            className="chat-send"
            onClick={handleSend}
            disabled={loading || !input.trim()}
            aria-label={t.chatSend}
          >
            {loading ? t.chatSending : t.chatSend}
          </button>
        </div>
      </div>
    </section>
  );
}