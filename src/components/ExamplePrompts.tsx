
import React from "react";
import { Button } from "@/components/ui/button";

interface ExamplePromptsProps {
  onSelectPrompt: (prompt: string) => void;
}

const ExamplePrompts = ({ onSelectPrompt }: ExamplePromptsProps) => {
  const prompts = [
    "What is phishing and how can I avoid it?",
    "Is this link safe? http://paypa1-secure.com/login",
    "How can I create a secure password?",
    "Is this email asking for my account details legitimate?",
    "What should I do if I think my computer has malware?",
    "How can I protect my home WiFi network?"
  ];

  return (
    <div className="p-4 space-y-3">
      <h3 className="text-sm font-medium">Example questions to get started:</h3>
      <div className="grid grid-cols-1 gap-2">
        {prompts.map((prompt, index) => (
          <Button
            key={index}
            variant="outline"
            className="justify-start text-left h-auto py-2 px-3"
            onClick={() => onSelectPrompt(prompt)}
          >
            {prompt}
          </Button>
        ))}
      </div>
    </div>
  );
};

export default ExamplePrompts;
