
import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Shield, Send, X, Settings, AlertTriangle } from "lucide-react";
import Message from "@/components/Message";
import ApiKeyModal from "@/components/ApiKeyModal";
import TypingIndicator from "@/components/TypingIndicator";
import ExamplePrompts from "@/components/ExamplePrompts";
import openAIService from "@/services/OpenAIService";
import type { ChatMessage as ApiChatMessage } from "@/services/OpenAIService";
import type { LinkCheckResult } from "@/tools/checkLink";

interface ChatMessage extends ApiChatMessage {
  linkChecks?: LinkCheckResult[];
}

const Index = () => {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Check if API key is already set
  useEffect(() => {
    if (!openAIService.getApiKey()) {
      setShowApiKeyModal(true);
    }
  }, []);

  // Auto scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    
    if (!input.trim()) return;
    
    if (!openAIService.getApiKey()) {
      toast.error("Please set your OpenAI API key first");
      setShowApiKeyModal(true);
      return;
    }
    
    const userMessage: ChatMessage = { role: "user", content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const allMessages = [...messages, userMessage].map(({ role, content }) => ({ role, content }));
      const { content, linkChecks } = await openAIService.sendMessage(allMessages);
      const assistantMessage: ChatMessage = { role: "assistant", content, linkChecks };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Error getting response:", error);
      toast.error("Failed to get response from CYPY. Please check your API key and try again.");
    } finally {
      setIsLoading(false);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  };

  const handleSelectPrompt = (prompt: string) => {
    setInput(prompt);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-card">
        <div className="container flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-cypy-accent to-primary p-1.5 rounded-md">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-lg">CYPY</span>
            <span className="text-xs bg-secondary/20 text-secondary px-2 py-0.5 rounded-full">
              Cybersecurity Assistant
            </span>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => setShowApiKeyModal(true)}
            >
              <Settings className="h-3.5 w-3.5 mr-1" />
              API Key
            </Button>
            {messages.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={handleClearChat}
              >
                <X className="h-3.5 w-3.5 mr-1" />
                Clear Chat
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Chat Area */}
      <div className="container flex-1 overflow-y-auto px-0 max-w-5xl">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full flex-col px-4 py-12 space-y-8">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="bg-gradient-to-br from-cypy-accent to-primary p-6 rounded-full">
                <Shield className="h-12 w-12 text-white" />
              </div>
              <h1 className="text-3xl font-bold">Welcome to CYPY</h1>
              <p className="text-muted-foreground max-w-md">
                Your AI cybersecurity assistant. Ask questions about security threats, 
                best practices, or get help analyzing potential risks.
              </p>
            </div>
            
            <div className="w-full max-w-lg">
              <ExamplePrompts onSelectPrompt={handleSelectPrompt} />
            </div>

            {!openAIService.getApiKey() && (
              <div className="flex items-center gap-2 bg-amber-100 text-amber-800 p-3 rounded-md max-w-lg">
                <AlertTriangle size={16} />
                <span className="text-sm">
                  Please set your OpenAI API key to start chatting with CYPY.
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-2 bg-amber-200 border-amber-300"
                  onClick={() => setShowApiKeyModal(true)}
                >
                  Set API Key
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="pb-32">
            {messages.map((message, index) => (
              <Message
                key={index}
                role={message.role}
                content={message.content}
                linkChecks={message.linkChecks}
              />
            ))}
            {isLoading && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="sticky bottom-0 border-t bg-background p-4">
        <div className="container max-w-5xl">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask CYPY about cybersecurity..."
              className="flex-1"
              disabled={isLoading || !openAIService.getApiKey()}
            />
            <Button type="submit" disabled={isLoading || !input.trim() || !openAIService.getApiKey()}>
              {isLoading ? "Processing..." : <Send className="h-4 w-4" />}
            </Button>
          </form>
        </div>
      </div>

      {/* API Key Modal */}
      <ApiKeyModal
        isOpen={showApiKeyModal}
        onClose={() => setShowApiKeyModal(false)}
      />
    </div>
  );
};

export default Index;
