
import React from "react";
import { Shield } from "lucide-react";

const TypingIndicator = () => {
  return (
    <div className="flex w-full gap-4 p-4 items-start bg-muted">
      <div className="rounded-full p-2 flex items-center justify-center w-8 h-8 bg-gradient-to-br from-cypy-accent to-primary text-white">
        <Shield size={16} />
      </div>
      <div className="flex-1">
        <div className="font-medium">CYPY</div>
        <div className="typing-indicator mt-2">
          <span>•</span>
          <span>•</span>
          <span>•</span>
        </div>
      </div>
    </div>
  );
};

export default TypingIndicator;
