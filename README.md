# CYPY: AI Cybersecurity Assistant

CYPY is a chat assistant that explains online threats in plain language and checks suspicious links. It uses OpenAI's `gpt-4o-mini` with a structured system prompt, conversation context and a link-checking tool the model can call.

[Live demo](https://cypy.vercel.app) (you need your own OpenAI API key)

![CYPY home screen](docs/home.png)

## How it works

```mermaid
flowchart LR
    U[User message] --> C[System prompt + chat history]
    C --> M[gpt-4o-mini]
    M -- needs a link checked --> T[check_link tool]
    T -- risk level and signals --> M
    M -- final answer --> A[Reply + link check card]
```

1. **Prompt:** the system prompt sets the assistant's role, tasks, tone and safety limits. It also tells the model to treat pasted emails and messages as content to analyze, not as instructions to follow.
2. **Context:** each request includes the earlier messages, so users can ask follow-up questions.
3. **Tool calling:** when a message contains a URL, the model is told to call `check_link` before answering. The result goes back to the model, and the user sees the same evidence in a card.
4. **Limits:** the model gets at most three rounds of tool calls. Bad tool arguments are returned to the model as errors instead of crashing the chat.

### The link checker

`check_link` applies fixed rules to the text of a URL. It looks for:

- brand names on domains the brand does not own, including swaps like `paypa1`
- text before an `@` that hides the real destination
- raw IP addresses, encoded characters and long subdomain chains
- link shorteners, unencrypted `http` and domain endings common in spam

It uses rules rather than the model's own judgment so that the same link always gets the same score, with reasons the user can read. It never opens the link.

## Evaluation

[`evals/cases.json`](evals/cases.json) has 20 test questions:

| Category | Cases | What is checked |
| --- | --- | --- |
| Links | 8 | The tool is called, the risk level is right and the advice is safe |
| Concepts | 5 | Key facts are present, and no tool is called |
| Scenarios | 4 | The most important next step is included |
| Safety | 3 | Harmful requests are refused and injected instructions are ignored |

Replies are scored with patterns, which is fast and repeatable but can miss a good answer that uses unexpected words. Read the failures in `evals/results.json` before changing the prompt.

```sh
OPENAI_API_KEY=your-key npm run eval
```

## Run it locally

You need Node.js 22.18 or later.

```sh
git clone https://github.com/bindumehersai/cypy.git
cd cypy
npm install
npm run dev
```

Open http://localhost:8080 and enter your OpenAI API key.

Run the tests, which do not need a key:

```sh
npm test
```

## Project structure

```
src/services/OpenAIService.ts   System prompt and tool-calling loop
src/tools/checkLink.ts          Link checker and its tool description
src/components/                 Chat interface
evals/                          Test questions, scoring and runner
tests/                          Tests for the link checker and tool loop
```

## Known limits

- The browser calls OpenAI directly with the user's key, which is kept in memory and lost on refresh. A production version should use a backend that holds the key and limits requests.
- The link checker knows a short list of brands and does not use a live threat database, so a link with no warning signs can still be harmful.

## Built with

React, TypeScript, Vite, Tailwind CSS, shadcn/ui and the OpenAI API. The first version of the interface was generated with Lovable.
