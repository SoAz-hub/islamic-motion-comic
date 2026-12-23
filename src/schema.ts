import {z} from "zod";

/** Titik dalam panel: 0 = kiri/atas, 1 = kanan/bawah. zoom 1 = seluruh panel kelihatan. */
export const poseSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  zoom: z.number().min(1).max(3),
});

export const movementSchema = z.enum([
  "static",
  "zoom-in",
  "zoom-out",
  "pan-left",
  "pan-right",
  "pan-up",
  "pan-down",
]);

export const transitionSchema = z.enum(["cut", "fade", "slide-left", "slide-up", "zoom-blur"]);

const id = z.string().regex(/^[a-z0-9][a-z0-9_-]*$/, "Guna huruf kecil, nombor, - atau _ sahaja");

export const characterSchema = z.object({
  id,
  name: z.string().min(1),
  /** Warna nama dalam subtitle */
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  voice: z.object({
    provider: z.enum(["elevenlabs", "fish", "vercel"]),
    voiceId: z.string().min(1),
    voiceName: z.string(),
    model: z.string().min(1),
  }),
});

export const dialogueSchema = z.object({
  id,
  character: id,
  /** Dialog seperti yang disebut */
  text: z.string().min(1),
  /** Teks di skrin, jika berlainan daripada dialog */
  subtitle: z.string().min(1).optional(),
  /** Ejaan khas untuk membantu sebutan AI, jika perlu */
  ttsText: z.string().min(1).optional(),
  /** Ke mana kamera bergerak semasa dialog ini */
  focus: poseSchema.optional(),
  /** Tiga medan ini diisi secara automatik oleh "npm run audio:sync" */
  audioFile: z.string().nullable().default(null),
  audioDuration: z.number().positive().nullable().default(null),
  /** Pelarasan kelantangan (dB) supaya semua watak kedengaran sama kuat */
  audioGainDb: z.number().default(0),
});

export const sceneSchema = z.object({
  id,
  /** Nama fail dalam folder panels/ */
  panel: z.string().min(1),
  /** Hanya jika panel perlu diambil daripada halaman komik penuh dalam source/ */
  crop: z
    .object({
      page: z.string(),
      left: z.number().int().min(0),
      top: z.number().int().min(0),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    })
    .optional(),
  camera: z.object({
    movement: movementSchema,
    /** Zoom paling dekat bagi gerakan asas panel */
    zoom: z.number().min(1).max(3).default(1.2),
  }),
  transition: transitionSchema.default("fade"),
  /** Tempoh minimum panel (saat). Tempoh sebenar mengikut audio. */
  minDuration: z.number().positive().default(3),
  dialogue: z.array(dialogueSchema),
});

export const episodeSchema = z.object({
  id,
  episode: z.string().min(1),
  title: z.string().min(1),
  music: z
    .object({file: z.string(), volume: z.number().min(0).max(1)})
    .nullable()
    .default(null),
  transitionSfx: z
    .object({file: z.string(), volume: z.number().min(0).max(1)})
    .nullable()
    .default(null),
  characters: z.array(characterSchema).min(1),
  scenes: z.array(sceneSchema).min(1),
});

export type Pose = z.infer<typeof poseSchema>;
export type Character = z.infer<typeof characterSchema>;
export type Dialogue = z.infer<typeof dialogueSchema>;
export type Scene = z.infer<typeof sceneSchema>;
export type Episode = z.infer<typeof episodeSchema>;
