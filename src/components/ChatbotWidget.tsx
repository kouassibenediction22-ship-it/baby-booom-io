import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Bot, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLocation } from "react-router-dom";

const WHATSAPP_NUMBER = "2250777645389";

type Message = {
  id: number;
  text: string;
  sender: "bot" | "user";
};

const ChatbotWidget = () => {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { id: 0, text: "👋 Bonjour ! Je suis l'assistant Baby Booom. Comment puis-je vous aider ?", sender: "bot" },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(1);

  const { data: faqs } = useQuery({
    queryKey: ["chatbot-faq"],
    queryFn: async () => {
      const { data, error } = await supabase.from("faq").select("question, answer").eq("is_active", true);
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const findAnswer = (q: string): string => {
    if (!faqs || faqs.length === 0) return "";
    const lower = q.toLowerCase();
    const keywords = lower.split(/\s+/).filter((w) => w.length > 2);

    let bestMatch = { faq: null as typeof faqs[0] | null, score: 0 };
    for (const faq of faqs) {
      const faqLower = faq.question.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (faqLower.includes(kw)) score++;
      }
      if (score > bestMatch.score) bestMatch = { faq, score };
    }

    if (bestMatch.score >= 1 && bestMatch.faq) return bestMatch.faq.answer;
    return "";
  };

  const handleSend = () => {
    if (!input.trim()) return;
    const userMsg: Message = { id: idRef.current++, text: input.trim(), sender: "user" };
    setMessages((prev) => [...prev, userMsg]);
    const q = input.trim();
    setInput("");

    setTimeout(() => {
      const answer = findAnswer(q);
      const botMsg: Message = {
        id: idRef.current++,
        text: answer || "Je n'ai pas trouvé de réponse à votre question. Souhaitez-vous contacter notre équipe sur WhatsApp ?",
        sender: "bot",
      };
      setMessages((prev) => [...prev, botMsg]);

      if (!answer) {
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: idRef.current++,
              text: `[Contacter sur WhatsApp](https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Bonjour, j'ai une question : " + q)})`,
              sender: "bot",
            },
          ]);
        }, 500);
      }
    }, 600);
  };

  const quickQuestions = faqs?.slice(0, 3) || [];

  const allowedPaths = ["/", "/admin/chatbot"];
  const isVisible = allowedPaths.includes(location.pathname);

  if (!isVisible && !open) return null;

  return (
    <>
      {/* Toggle Button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-24 right-4 z-50 flex items-center gap-2 rounded-full px-5 py-3 shadow-lg animate-scale-in"
          style={{ backgroundColor: "#4a7fa5" }}
        >
          <MessageCircle size={22} className="text-white" />
          <span className="text-white font-bold text-sm">Aide</span>
        </button>
      )}

      {/* Chat Window */}
      {open && (
        <div
          className="fixed bottom-20 right-3 left-3 z-50 bg-card rounded-2xl shadow-xl border border-border flex flex-col max-h-[70vh] sm:left-auto sm:w-[360px] animate-in fade-in slide-in-from-bottom-4 duration-300"
        >
          {/* Header */}
          <div className="bg-primary-dark rounded-t-2xl px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot size={20} className="text-primary-foreground" />
              <div>
                <p className="text-sm font-bold text-primary-foreground">Assistant Baby Booom</p>
                <p className="text-[10px] text-primary-foreground/70">En ligne</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="text-primary-foreground/80">
              <X size={20} />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2 bg-secondary/50 min-h-[200px]">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm ${
                    msg.sender === "user"
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-card text-foreground rounded-bl-md shadow-sm"
                  }`}
                >
                  {msg.text.includes("[Contacter sur WhatsApp]") ? (
                    <a
                      href={msg.text.match(/\((https:\/\/[^)]+)\)/)?.[1] || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary font-bold underline"
                    >
                      Contacter sur WhatsApp
                    </a>
                  ) : (
                    msg.text
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Quick Questions */}
          {messages.length <= 1 && quickQuestions.length > 0 && (
            <div className="px-3 py-2 flex gap-2 overflow-x-auto">
              {quickQuestions.map((faq, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setInput(faq.question);
                    setTimeout(() => handleSend(), 50);
                  }}
                  className="shrink-0 px-3 py-1.5 bg-primary/10 text-primary rounded-full text-xs font-medium"
                >
                  {faq.question.length > 30 ? faq.question.slice(0, 30) + "..." : faq.question}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="p-3 border-t border-border flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Posez votre question..."
              className="flex-1 px-3 py-2 bg-secondary rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-40"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatbotWidget;
