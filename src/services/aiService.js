import config from "../../config.json" with { type: "json" };
import { Settings } from "../services/settings.js";
import { db } from "../utils/db.js";
import { truncateByChars, formatMentionsInContent } from "../utils/utils.js";

export class AIService {
  constructor(client) {
    this.client = client;
    this.maxToolCalls = 5;
    this.ttsCache = new Map();

    this.defaultEphemeralConfig = {
      url: config.ai.url,
      authorization: config.ai.token,
      model: config.ai.model,
      maxTokens: config.ai.maxTokens
    };

    this.ephemeralAiProvider = { ...this.defaultEphemeralConfig };

    this.tools = [{
      name: "webSearch",
      description: "Make a web search to get detailed information.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "The search query"
          }
        },
        required: ["query"],
        additionalProperties: false
      },
      async execute({ arguments: toolArguments, guildId }) {
        const { query } = toolArguments ?? {};
        if (!query) {
          throw new Error("Query argument is needed for web search.");
        }

        let webSearchToken = config.webSearch.token;
        if (guildId) {
          const configs = await this.getGuildConfigs(guildId);
          webSearchToken = configs?.webSearchConfig?.token ?? config.webSearch.token;
        }

        const res = await fetch("https://api.tavily.com/search", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            api_key: webSearchToken,
            query,
            search_depth: "advanced",
            max_results: 2,
            include_answer: true
          })
        });
        const data = await res.text();

        if (!res.ok) {
          throw new Error(`Web search failed with status ${res.status}: ${data}`);
        }

        return {
          success: true,
          data
        };
      }
    }, {
      name: "wispStatus",
      description: "Get Wispbyte hosting status including online/offline nodes, incidents, and degraded nodes.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
        additionalProperties: false
      },
      async execute() {
        const baseUrl = 'https://wispbyte.com/client/api';
        const getJson = async (url) => {
          const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', Accept: 'application/json' }, cache: 'no-store' });
          return res.ok ? res.json() : null;
        };
        const [status, incidentsData] = await Promise.all([ 
          getJson(`${baseUrl}/status`),
          getJson(`${baseUrl}/status/incidents`)
        ]);
        if (!status) throw new Error('Failed to fetch Wispbyte status');
        const nodes = status.nodes || [];
        const incidents = incidentsData?.incidents || [];
        
        return {
          timestamp: new Date().toISOString(),
          summary: status.summary || {},
          offlineNodes: nodes.filter(n => n.status === 'offline').map(n => ({ id: n.id, name: n.friendlyName, lastError: n.lastError })).slice(0, 5),
          degradedNodes: nodes.filter(n => n.status === 'degraded').map(n => ({ id: n.id, name: n.friendlyName, lastError: n.lastError })).slice(0, 5),
          activeIncidents: incidents
            .filter(i => i.kind === 'incident' && i.status !== 'resolved')
            .map(i => ({ id: i.id, title: i.title, impact: i.impact, status: i.status, startedAt: i.startedAt, resolvedAt: i.resolvedAt, components: i.components, updates: i.updates?.map(u => ({ message: u.message, createdAt: u.createdAt, status: u.status })) })),
          pastIncidents: incidents
            .filter(i => i.kind === 'incident' && i.status === 'resolved')
            .map(i => ({ id: i.id, title: i.title, impact: i.impact, status: i.status, startedAt: i.startedAt, resolvedAt: i.resolvedAt, components: i.components })),
          maintenanceIncidents: incidents
            .filter(i => i.kind === 'maintenance')
            .map(i => ({ id: i.id, title: i.title, impact: i.impact, status: i.status, startedAt: i.startedAt, resolvedAt: i.resolvedAt, scheduledStart: i.scheduledStart, scheduledEnd: i.scheduledEnd, components: i.components }))
        };
      }
    }];
  }

  setEphemeralAiProvider(url, authorization, model, maxTokens) {
    this.ephemeralAiProvider = {
      url,
      authorization: authorization?.trim?.() || null,
      model,
      maxTokens: maxTokens ?? 512,
      isCustom: true
    };
  }

  resetEphemeralAiProvider() {
    this.ephemeralAiProvider = { ...this.defaultEphemeralConfig };
  }

  async getGuildConfigs(guildId) {
    if (!guildId) return null;
    const [aiConfig, ttsConfig, webSearchConfig] = await Promise.all([
      db.getGuildAiConfig(guildId),
      db.getGuildTtsConfig(guildId),
      db.getGuildWebSearchConfig(guildId)
    ]);
    return { aiConfig, ttsConfig, webSearchConfig };
  }

  async fetchAiCompletion(messages, guildId = null) {
    let aiConfig = null;
    if (guildId && !this.ephemeralAiProvider.isCustom) {
      const configs = await this.getGuildConfigs(guildId);
      aiConfig = configs?.aiConfig;
    }

    const url = aiConfig?.url ?? this.ephemeralAiProvider.url;
    const authorization = aiConfig?.token ?? this.ephemeralAiProvider.authorization;
    const model = aiConfig?.model ?? this.ephemeralAiProvider.model;
    const maxTokens = aiConfig?.maxTokens ?? this.ephemeralAiProvider.maxTokens;

    const requestBody = {
      model,
      messages,
      max_tokens: maxTokens,
      temperature: 0.6,
      tools: this.tools.map(({ name, description, parameters }) => ({
        type: "function",
        function: {
          name,
          description,
          parameters
        }
      }))
    };
    const fetchOptions = {
      method: "POST",
      headers: {
        ...(authorization && { Authorization: `Bearer ${authorization}` }),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(60_000)
    };
    if (!this.ephemeralAiProvider.isCustom) {
      const response = await fetch(url, fetchOptions);
      if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(`Request failed: ${response.status} ${text}`.trim());
      }
      return response.json();
    }
    try {
      const response = await fetch(url, fetchOptions);
      if (response.ok) return response.json();
      console.warn("Failed to fetch from custom URL, resetting to default and retrying");
      this.resetEphemeralAiProvider();
      return this.fetchAiCompletion(messages, guildId);
    } catch (error) {
      if (error?.name === "TimeoutError") {
        console.warn("Custom URL timed out, resetting to default and retrying");
        this.resetEphemeralAiProvider();
        return this.fetchAiCompletion(messages, guildId);
      }
      throw error;
    }
  }

  async getAiResponse(systemPrompt, context, lastMessage, guildId = null) {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const currentTime = new Intl.DateTimeFormat("en-US", {
      dateStyle: "full",
      timeStyle: "long",
      timeZone
    }).format(new Date());
    const messages = [
      {
        role: "system",
        content:
          (systemPrompt || "") +
          `Current date and time: ${currentTime} (${timeZone}).\n` +
          `Use content as the current message content and reply.content as quoted context.\n\n` +
          `Reply naturally. Add exactly %tts% at the end of your message if you want to send a voice message.\n` +
          `Only send voice messages when asked. If asked to send one, always add %tts%.`
      },
      {
        role: "user",
        content:
          `Chat history:\n${context}\n\n` +
          `Latest message:\n${lastMessage}\n\n`
      }
    ];
    let executedToolCalls = 0;
    while (true) {
      const data = await this.fetchAiCompletion(messages, guildId);
      const choice = data.choices?.[0]?.message;
      const toolCalls = choice?.tool_calls ?? [];
      if (toolCalls.length && executedToolCalls < this.maxToolCalls) {
        messages.push(choice);
        for (const toolCall of toolCalls) {
          const result = await this.executeTool(toolCall, guildId);
          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(result)
          });
          executedToolCalls++;
        }
        continue;
      }
      if (!choice?.content?.trim) console.log(data);
      return choice?.content?.trim() || "I couldn't generate a response.";
    }
  }

  async executeTool(toolCall, guildId = null) {
    const toolName = toolCall?.function?.name;
    const tool = this.tools.find(item => item.name === toolName);
    if (!tool) {
      return {
        tool: toolName ?? null,
        success: false,
        error: `Unknown tool: ${toolName}`
      };
    }
    let toolArguments = {};
    try {
      toolArguments = JSON.parse(toolCall.function.arguments || "{}");
    } catch {}
    try {
      const result = await tool.execute({
        client: this.client,
        channel: null,
        guild: null,
        arguments: toolArguments,
        guildId
      });
      return {
        tool: toolName,
        success: true,
        result: result ?? null
      };
    } catch (error) {
      console.error(`Error executing tool "${toolName}":`, error);
      return {
        tool: toolName,
        success: false,
        error: error?.message || String(error)
      };
    }
  }

  getTts(id) {
    return this.ttsCache.get(id);
  }

  setTts(id, text) {
    if (!text) return;
    this.ttsCache.set(id, text);
    while (this.ttsCache.size > 30) {
      const firstKey = this.ttsCache.keys().next().value;
      this.ttsCache.delete(firstKey);
    }
  }

  async sendAiAnswer(answer, targetChannel, replyToMessage = null, guildId = null) {
    if (!answer) return null;

    let content = answer;
    let files;

    if (answer.includes("%tts%")) {
      const ttsText = answer.replace("%tts%", "").trim();
      if (!ttsText) return null;
      try {
        let ttsToken = config.tts.token;
        if (guildId) {
          const configs = await this.getGuildConfigs(guildId);
          ttsToken = configs?.ttsConfig?.token ?? config.tts.token;
        }
        const { ElevenLabsClient } = await import("@elevenlabs/elevenlabs-js");
        const ttsClient = new ElevenLabsClient({ apiKey: ttsToken });
        const audio = await ttsClient.textToSpeech.convertWithTimestamps("vJVaGoR08pdjX0q5ndke", {
          text: ttsText,
          languageCode: "en",
          modelId: "eleven_flash_v2_5",
          outputFormat: "opus_48000_192"
        });
        const buffer = Buffer.from(audio.audioBase64, "base64");
        files = [{ attachment: buffer, name: "tts.opus" }];
        content = ttsText.split("\n").map(line => `-# ${line}`).join("\n");
      } catch (error) {
        console.error("TTS error:", error);
        content = ttsText;
      }
    }

    const sendOptions = { content, allowedMentions: { parse: ["users"] }, files };
    const sentMessage = replyToMessage
      ? await replyToMessage.reply(sendOptions)
      : await targetChannel.send(sendOptions);

    if (files) this.setTts(sentMessage.id, content);
    return sentMessage;
  }

  async buildContext(guild, targetChannel, maxContextMessages, maxMessageLength, beforeMessage = null) {
    let fetched;
    if (beforeMessage) {
      fetched = await targetChannel.messages.fetch({ limit: maxContextMessages, before: beforeMessage.id });
    } else {
      fetched = await targetChannel.messages.fetch({ limit: maxContextMessages });
    }
    const messages = [...fetched.values()].sort((a, b) => a.createdTimestamp - b.createdTimestamp);
    const messagesById = new Map(messages.map(msg => [msg.id, msg]));
    const uniqueAuthorIds = [
      ...new Set(messages.map(msg => msg.author?.id).filter(Boolean))
    ];
    const knownAs = new Map();
    if (uniqueAuthorIds.length) {
      const aliases = await Promise.all(
        uniqueAuthorIds.map(id =>
          Settings.get(null, id, "knownAs").catch(() => "")
        )
      );
      uniqueAuthorIds.forEach((id, index) => {
        knownAs.set(id, aliases[index] ?? "");
      });
    }

    const timeFormatter = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });

    const getData = (msg, useAlias = true) => {
      const author = msg.author ?? {};
      const authorId = author.id ?? "";
      const isOwnMessage = msg.client?.user && authorId === msg.client.user.id;
      const alias = useAlias ? knownAs.get(authorId) : "";
      const displayName = isOwnMessage
        ? msg.client.user.username
        : alias && alias !== "none"
          ? alias
          : msg.member?.displayName || author.username || "";
      const content = truncateByChars(
        formatMentionsInContent(msg.content ?? "", msg),
        maxMessageLength
      );
      return {
        ...(author.username ? { username: author.username } : {}),
        ...(displayName ? { displayName } : {}),
        ...(msg.createdTimestamp ? {
          timestamp: timeFormatter.format(new Date(msg.createdTimestamp))
        } : {}),
        ...(content ? { content } : {})
      };
    };

    const parts = [];
    
    // whatever is this
    for (const msg of messages) {
      const data = getData(msg);
      const { displayName, username, timestamp, content } = data;
      parts.push(`${displayName} (${username}) at ${timestamp} with content: ${content}`);
    }

    return parts.join("\n");
  }

  async triggerAI(targetChannel, instructions, guild, systemPrompt, maxContextMessages, maxMessageLength, replyToMessage = null) {
    const guildId = guild?.id ?? null;
    targetChannel.sendTyping().catch(() => {});
    const interval = setInterval(() => targetChannel.sendTyping().catch(() => {}), 3500);

    try {
      const context = await this.buildContext(guild, targetChannel, maxContextMessages, maxMessageLength, replyToMessage);
      const lastContent = truncateByChars(formatMentionsInContent(instructions, { guild }), maxMessageLength);

      const answer = await this.getAiResponse(systemPrompt, context, lastContent, guildId);
      await this.sendAiAnswer(answer, targetChannel, replyToMessage, guildId);

      return true;
    } finally {
      clearInterval(interval);
    }
  }
}

export const aiService = null;