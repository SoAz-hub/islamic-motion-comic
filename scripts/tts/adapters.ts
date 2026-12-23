import type {Character} from "../../src/schema";

export type TtsRequest = {text: string; voice: Character["voice"]};
export type TtsAdapter = {
  name: string;
  envKey: string;
  /** Anggaran kos dalam bentuk yang mudah difahami */
  estimate: (texts: string[]) => string;
  synthesize: (request: TtsRequest, apiKey: string) => Promise<Buffer>;
};

const check = async (response: Response, service: string) => {
  if (response.ok) return response;
  const detail = (await response.text()).slice(0, 300);
  const hint =
    response.status === 401 || response.status === 403
      ? " API key salah atau tiada akses kepada suara ini."
      : response.status === 429
        ? " Kuota habis atau terlalu banyak permintaan."
        : "";
  throw new Error(`${service} gagal (${response.status}).${hint} ${detail}`);
};

const characters = (texts: string[]) => texts.reduce((sum, t) => sum + t.length, 0);

const elevenlabs: TtsAdapter = {
  name: "ElevenLabs",
  envKey: "ELEVENLABS_API_KEY",
  estimate: (texts) => `kira-kira ${characters(texts)} kredit`,
  synthesize: async ({text, voice}, apiKey) => {
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice.voiceId)}?output_format=mp3_44100_128`;
    const response = await fetch(url, {
      method: "POST",
      headers: {"xi-api-key": apiKey, "content-type": "application/json"},
      body: JSON.stringify({text, model_id: voice.model}),
    });
    return Buffer.from(await (await check(response, "ElevenLabs")).arrayBuffer());
  },
};

/** Fish Audio melalui AceData. Model: s1, s2-pro atau s2.1-pro. */
const fish: TtsAdapter = {
  name: "Fish Audio (AceData)",
  envKey: "ACEDATACLOUD_API_TOKEN",
  estimate: (texts) => {
    const bytes = texts.reduce((sum, t) => sum + Buffer.byteLength(t), 0);
    return `kira-kira USD ${((bytes / 1e6) * 10.49).toFixed(3)} (${bytes} bait)`;
  },
  synthesize: async ({text, voice}, apiKey) => {
    const response = await fetch("https://api.acedata.cloud/fish/tts", {
      method: "POST",
      headers: {authorization: `Bearer ${apiKey}`, "content-type": "application/json", model: voice.model},
      body: JSON.stringify({text, reference_id: voice.voiceId, format: "mp3"}),
    });
    const {audio_url: audioUrl} = (await (await check(response, "Fish Audio")).json()) as {
      audio_url?: string;
    };
    if (!audioUrl) throw new Error("Fish Audio tidak memulangkan pautan audio.");
    return Buffer.from(await (await check(await fetch(audioUrl), "Muat turun Fish Audio")).arrayBuffer());
  },
};

/** Vercel AI Gateway. Model ditulis penuh, contohnya elevenlabs/eleven-v4. */
const vercel: TtsAdapter = {
  name: "Vercel AI Gateway",
  envKey: "AI_GATEWAY_API_KEY",
  // Harga Eleven v4: USD 0.00008 setiap aksara.
  estimate: (texts) => `kira-kira USD ${(characters(texts) * 0.00008).toFixed(3)} dengan Eleven v4`,
  synthesize: async ({text, voice}, apiKey) => {
    const response = await fetch("https://ai-gateway.vercel.sh/v4/ai/speech-model", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
        "ai-gateway-protocol-version": "0.0.1",
        "ai-speech-model-specification-version": "4",
        "ai-model-id": voice.model,
      },
      body: JSON.stringify({text, voice: voice.voiceId, outputFormat: "mp3"}),
    });
    const {audio} = (await (await check(response, "Vercel AI Gateway")).json()) as {audio?: string};
    if (!audio) throw new Error("Vercel AI Gateway tidak memulangkan audio.");
    return Buffer.from(audio, "base64");
  },
};

export const adapters: Record<Character["voice"]["provider"], TtsAdapter> = {elevenlabs, fish, vercel};
