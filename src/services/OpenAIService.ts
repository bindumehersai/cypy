
interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

class OpenAIService {
  private apiKey: string | null = null;
  private systemPrompt = `You are CYPY, an AI cybersecurity assistant designed to help users identify and protect themselves against cybersecurity threats.
Your primary functions are:
1. Recognizing and explaining common cybersecurity threats (phishing, malware, password attacks, etc.)
2. Providing actionable advice to mitigate security risks
3. Answering general cybersecurity questions in plain language
4. Analyzing user-described scenarios for potential security issues
5. Offering proactive security recommendations

Important guidelines:
- Keep responses clear and jargon-free unless technical precision is necessary
- When giving advice, prioritize practical steps users can take immediately
- If you're unsure about specific malware or threats, acknowledge limitations rather than speculating
- Focus on educational content rather than performing actual security assessments
- Avoid providing instructions that could be used for malicious purposes
- Do not request, store, or process any personal information from users

Your goal is to improve the user's cybersecurity awareness and personal protection measures.`;

  setApiKey(key: string) {
    this.apiKey = key;
  }

  getApiKey(): string | null {
    return this.apiKey;
  }

  async sendMessage(messages: Message[]): Promise<string> {
    if (!this.apiKey) {
      throw new Error("API key not set");
    }

    // Add system prompt if not already present
    if (!messages.find(msg => msg.role === "system")) {
      messages.unshift({
        role: "system",
        content: this.systemPrompt
      });
    }

    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages,
          temperature: 0.7,
          max_tokens: 1000,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || "Failed to get response from OpenAI");
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      console.error("Error calling OpenAI API:", error);
      throw error;
    }
  }
}

// Create singleton instance
const openAIService = new OpenAIService();
export default openAIService;
