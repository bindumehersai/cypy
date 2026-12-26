
import React from "react";
import { cn } from "@/lib/utils";
import { Shield, User } from "lucide-react";
import LinkCheckCard from "@/components/LinkCheckCard";
import type { LinkCheckResult } from "@/tools/checkLink";

interface MessageProps {
  role: "user" | "assistant" | "system";
  content: string;
  linkChecks?: LinkCheckResult[];
}

const Message = ({ role, content, linkChecks = [] }: MessageProps) => {
  // Don't render system messages
  if (role === "system") return null;

  return (
    <div
      className={cn(
        "flex w-full gap-4 p-4 items-start",
        role === "assistant" ? "bg-muted" : "bg-background"
      )}
    >
      <div
        className={cn(
          "rounded-full p-2 flex items-center justify-center w-8 h-8",
          role === "assistant"
            ? "bg-gradient-to-br from-cypy-accent to-primary text-white"
            : "bg-cypy-light text-white"
        )}
      >
        {role === "assistant" ? (
          <Shield size={16} />
        ) : (
          <User size={16} />
        )}
      </div>
      <div className="flex-1 space-y-2">
        <div className="font-medium">
          {role === "assistant" ? "CYPY" : "You"}
        </div>
        {linkChecks.map((result, i) => (
          <LinkCheckCard key={i} result={result} />
        ))}
        <div className="prose prose-sm max-w-none">
          {content.split("\n").map((paragraph, i) => (
            <p key={i} className={i > 0 ? "mt-3" : ""}>
              {paragraph}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Message;
